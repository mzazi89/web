// MZAZI API — POST /api/wallet/deposit/intasend  (Server Three)
//
// Starts an IntaSend deposit: writes the intent, creates a hosted checkout and
// hands back the URL to redirect to. Nothing is credited here — the customer
// pays on IntaSend's page, and the credit only happens when their webhook (or a
// status query) says COMPLETE.
//
// The row is written BEFORE the checkout is created, for the same reason the
// Daraja route does it: if IntaSend succeeds and our response is lost, the
// webhook can still find the reference and credit it. The reverse order would
// take money nobody has a row for.
import { NextResponse } from 'next/server';
import { optionalUser } from '@/lib/api/session';
import {
  sql, ensureWalletSchema, generateReference, getDepositOffer, markTransactionFailed,
} from '@/lib/wallet';
import { createCheckout, isIntaSendConfigured, INTASEND_MIN_KES, INTASEND_MAX_KES } from '@/lib/intasend';
import { findServer } from '@/lib/paymentServers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const server = findServer('intasend');
  return NextResponse.json({
    available: await isIntaSendConfigured(),
    label: server?.label || 'Server Three — IntaSend',
  });
}

export async function POST(request) {
  const viewer = await optionalUser();
  if (!viewer) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  if (!(await isIntaSendConfigured())) {
    return NextResponse.json({ error: 'IntaSend is not available right now.' }, { status: 503 });
  }

  const body = await request.json().catch(() => ({}));
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < INTASEND_MIN_KES) {
    return NextResponse.json({ error: `Minimum deposit is KES ${INTASEND_MIN_KES}.` }, { status: 400 });
  }
  if (amount > INTASEND_MAX_KES) {
    return NextResponse.json(
      { error: `Maximum deposit is KES ${INTASEND_MAX_KES.toLocaleString()}.` },
      { status: 400 }
    );
  }

  await ensureWalletSchema();

  // One open checkout per customer: a second tap would create a second invoice
  // and a confusing double charge.
  const open = await sql`
    SELECT reference FROM wallet_transactions
    WHERE user_id = ${viewer.id} AND provider = 'intasend'
      AND status IN ('pending', 'processing') AND created_at > NOW() - INTERVAL '30 minutes'
    LIMIT 1
  `;
  if (open.length) {
    return NextResponse.json(
      { error: 'You already have a checkout open. Finish it, or wait for it to expire.', pending: true },
      { status: 409 }
    );
  }

  const rows = await sql`SELECT email, firstname, lastname, phone FROM users WHERE id = ${viewer.id}`;
  const user = rows[0] || {};
  const email = String(body.email || user.email || '').trim();
  if (!email) {
    return NextResponse.json(
      { error: 'Add an email address to your account first — IntaSend needs one for the receipt.' },
      { status: 400 }
    );
  }

  let multiplier = 1;
  try {
    const offer = await getDepositOffer();
    if (offer?.enabled && Number(offer.multiplier) > 1) multiplier = Number(offer.multiplier);
  } catch { /* offer is optional */ }

  const reference = generateReference(viewer.id);

  await sql`
    INSERT INTO wallet_transactions
      (user_id, type, amount, reference, description, status, payment_method, provider, bonus_multiplier, created_at, updated_at)
    VALUES
      (${viewer.id}, 'deposit', ${amount}, ${reference}, ${'Card / mobile money deposit'}, 'pending',
       'intasend', 'intasend', ${multiplier}, NOW(), NOW())
  `;

  try {
    const origin = new URL(request.url).origin;
    const checkout = await createCheckout({
      amount,
      email,
      firstName: user.firstname || undefined,
      lastName: user.lastname || undefined,
      phone: user.phone || undefined,
      reference,
      redirectUrl: `${origin}/dashboard/wallet?success=${encodeURIComponent(reference)}`,
    });

    // The checkout id is what the status endpoint needs later.
    await sql`
      UPDATE wallet_transactions
      SET provider_ref = ${checkout.id}, updated_at = NOW()
      WHERE reference = ${reference}
    `;

    return NextResponse.json({ ok: true, reference, url: checkout.url, server: 'intasend' });
  } catch (e) {
    await markTransactionFailed(reference, 'Could not start the IntaSend checkout');
    return NextResponse.json(
      { error: 'Could not start the checkout. Please try again.' },
      { status: 502 }
    );
  }
}
