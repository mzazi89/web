// MZAZI API — POST /api/bots/subscribe
//
// body: { planId, method: 'wallet' | 'mpesa', phone? }
//
// wallet → debits the balance and switches the plan on immediately.
// mpesa  → records the order, sends the STK prompt for the exact price; the
//          existing callback credits the wallet, and the next poll of
//          /api/bots/plans?order=… debits it and activates the plan.
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import {
  planById,
  activatePlan,
  ensureBotBillingSchema,
  formatKes,
} from '@/lib/bots/plans';
import { stkPush, normalizeMpesaPhone, isConfigured } from '@/lib/mpesa';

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

export async function POST(request) {
  const user = await auth();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  // The session cookie carries `userId`; falling back to `id` keeps this working
  // if the payload shape ever changes.
  const accountId = user.userId ?? user.id;

  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const plan = planById(body.planId);
  if (!plan) return NextResponse.json({ error: 'Unknown plan' }, { status: 400 });

  const botId = String(body.bot || 'lucifer').toLowerCase();
  const method = body.method === 'mpesa' ? 'mpesa' : 'wallet';
  const sql = await ensureBotBillingSchema();

  if (method === 'wallet') {
    const [debited] = await sql`
      UPDATE wallet SET balance = balance - ${plan.price}
      WHERE user_id = ${accountId} AND balance >= ${plan.price}
      RETURNING balance
    `;
    if (!debited) {
      const [row] = await sql`SELECT balance FROM wallet WHERE user_id = ${accountId}`;
      const balance = Number(row?.balance || 0);
      return NextResponse.json(
        {
          error: `Not enough wallet balance. ${plan.name} costs ${formatKes(plan.price)}, your balance is ${formatKes(balance)}.`,
          code: 'insufficient_funds',
          balance,
          needed: plan.price,
        },
        { status: 402 }
      );
    }

    await sql`
      INSERT INTO wallet_transactions (user_id, type, amount, reference, description, status, payment_method, paid_at)
      VALUES (${accountId}, 'bot_plan', ${-plan.price}, ${`bot_${Date.now()}`}, ${`${plan.name} — ${botId}`}, 'completed', 'wallet', NOW())
    `;
    const activated = await activatePlan({ accountId, botId, planId: plan.id, reference: 'wallet' });
    return NextResponse.json({
      ok: true,
      method,
      plan: plan.id,
      balance: Number(debited.balance),
      expiresAt: activated.expiresAt,
    });
  }

  // ── direct M-PESA ─────────────────────────────────────────────────────────
  if (!(await isConfigured())) {
    return NextResponse.json(
      { error: 'M-PESA is not configured right now. Pay from your wallet instead.', code: 'mpesa_unavailable' },
      { status: 503 }
    );
  }
  const phone = normalizeMpesaPhone(body.phone);
  if (!phone) {
    return NextResponse.json(
      { error: 'Enter the M-PESA number that will pay, e.g. 254712345678.' },
      { status: 400 }
    );
  }

  const reference = `BP${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;
  await sql`
    INSERT INTO bot_orders (account_id, bot_id, plan_id, amount, reference, status)
    VALUES (${accountId}, ${botId}, ${plan.id}, ${plan.price}, ${reference}, 'pending')
  `;

  try {
    const res = await stkPush({
      phone,
      amount: plan.price,
      accountRef: reference,
      description: `${plan.name} bot plan`,
    });
    return NextResponse.json({
      ok: true,
      method,
      reference,
      amount: plan.price,
      message: `Check your phone and enter your M-PESA PIN to pay ${formatKes(plan.price)}.`,
      checkoutRequestId: res?.CheckoutRequestID || null,
    });
  } catch (e) {
    await sql`UPDATE bot_orders SET status = 'failed' WHERE reference = ${reference}`;
    return NextResponse.json(
      { error: `M-PESA could not start the payment: ${String(e?.message || e).slice(0, 160)}` },
      { status: 502 }
    );
  }
}
