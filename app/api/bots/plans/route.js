// MZAZI API — GET /api/bots/plans
//
// Returns the plan catalogue plus this account's entitlement on a bot, and
// finalises a pending M-PESA order when the poll sees the money has landed.
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import {
  PLANS,
  getEntitlement,
  activatePlan,
  ensureBotBillingSchema,
  formatKes,
} from '@/lib/bots/plans';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET;

async function auth() {
  const store = await cookies();
  const token = store.get('token');
  if (!token) return null;
  try {
    return jwt.verify(token.value, JWT_SECRET);
  } catch {
    return null;
  }
}

export async function GET(request) {
  const user = await auth();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  // The session cookie carries `userId`; falling back to `id` keeps this working
  // if the payload shape ever changes.
  const accountId = user.userId ?? user.id;

  const url = new URL(request.url);
  const botId = (url.searchParams.get('bot') || 'lucifer').toLowerCase();
  const orderRef = url.searchParams.get('order');

  const sql = await ensureBotBillingSchema();

  // A direct M-PESA payment credits the wallet through the existing callback.
  // Once that transaction is settled we debit it and switch the plan on, so the
  // customer never has to top up and buy as two separate steps.
  let settled = null;
  if (orderRef) {
    const [order] = await sql`
      SELECT id, account_id, plan_id, amount, status FROM bot_orders WHERE reference = ${orderRef} LIMIT 1
    `;
    if (order && order.account_id === accountId && order.status === 'pending') {
      const [paid] = await sql`
        SELECT id FROM wallet_transactions
        WHERE reference = ${orderRef} AND status IN ('completed', 'success', 'paid')
        LIMIT 1
      `;
      if (paid) {
        const [debited] = await sql`
          UPDATE wallet SET balance = balance - ${order.amount}
          WHERE user_id = ${accountId} AND balance >= ${order.amount}
          RETURNING balance
        `;
        if (debited) {
          await sql`
            INSERT INTO wallet_transactions (user_id, type, amount, reference, description, status, payment_method, provider, paid_at)
            VALUES (${accountId}, 'bot_plan', ${-order.amount}, ${orderRef}, ${`Bot plan ${order.plan_id}`}, 'completed', 'mpesa', 'mpesa', NOW())
          `;
          await activatePlan({ accountId, botId, planId: order.plan_id, reference: orderRef });
          await sql`UPDATE bot_orders SET status = 'paid', paid_at = NOW() WHERE id = ${order.id}`;
          settled = order.plan_id;
        }
      }
    }
  }

  const entitlement = await getEntitlement(accountId, botId);
  const [walletRow] = await sql`SELECT balance FROM wallet WHERE user_id = ${accountId}`;

  return NextResponse.json({
    bot: botId,
    plans: PLANS.map((p) => ({
      ...p,
      priceLabel: formatKes(p.price),
      devicesLabel: p.devices === null ? 'Unlimited devices' : `${p.devices} device${p.devices > 1 ? 's' : ''}`,
      durationLabel: p.days === null ? 'Permanent' : p.days === 1 ? '1 day' : `${p.days} days`,
    })),
    entitlement,
    balance: Number(walletRow?.balance || 0),
    settled,
  });
}
