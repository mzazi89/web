// MZAZI API — POST /api/webhooks/intasend
//
// IntaSend calls this whenever a collection changes state. Two rules from their
// documentation decide the shape of this handler:
//
//   1. Every webhook carries the `challenge` string you set in the dashboard.
//      Anything else is rejected — the endpoint is public, so the challenge is
//      the only thing standing between a stranger and a free wallet top-up.
//   2. A webhook is a notification, not proof. Before crediting, the invoice is
//      looked up with their API and its value compared with the row we created.
//      A replayed or edited payload therefore cannot mint money.
//
// Idempotency is free: creditWalletOnce only moves a row out of
// pending/processing, so a second delivery for the same invoice changes nothing.
import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { creditWalletOnce, getTransactionByReference, markTransactionFailed } from '@/lib/wallet';
import { invoiceStatus } from '@/lib/intasend';
import { setting } from '@/lib/appSettings';

export const dynamic = 'force-dynamic';

const challengeMatches = (received, expected) => {
  const a = Buffer.from(String(received || ''));
  const b = Buffer.from(String(expected || ''));
  if (!a.length || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

export async function POST(request) {
  // Admin panel first: the challenge is something you paste once, and it should
  // not require a redeploy to rotate.
  const expected = (await setting('intasend_webhook_challenge', 'INTASEND_WEBHOOK_CHALLENGE')).trim();
  if (!expected) {
    // Fail closed. Without a configured challenge this endpoint must not be
    // able to credit anything, and it must say so in the dashboard's event log.
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
  }

  const event = await request.json().catch(() => null);
  if (!event || typeof event !== 'object') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  if (!challengeMatches(event.challenge, expected)) {
    return NextResponse.json({ error: 'Bad challenge' }, { status: 401 });
  }

  if (String(event.topic || '') !== 'collection_event') {
    // Other topics (payouts, refunds, subscriptions) are not used by the wallet.
    return NextResponse.json({ ok: true, ignored: true });
  }

  const reference = String(event.api_ref || '').trim();
  const invoiceId = String(event.invoice_id || '').trim();
  const state = String(event.state || '').toUpperCase();

  if (!reference || !invoiceId) {
    return NextResponse.json({ ok: true, ignored: 'missing reference' });
  }

  const tx = await getTransactionByReference(reference);
  if (!tx) return NextResponse.json({ ok: true, ignored: 'unknown reference' });
  if (tx.provider !== 'intasend') return NextResponse.json({ ok: true, ignored: 'wrong provider' });

  try {
    if (state === 'COMPLETE') {
      // Confirm with the API before moving money.
      const invoice = await invoiceStatus(invoiceId);
      if (String(invoice?.state || '').toUpperCase() !== 'COMPLETE') {
        return NextResponse.json({ ok: true, ignored: 'not complete at source' });
      }
      const paid = Number(invoice?.value ?? event.value ?? 0);
      if (Number.isFinite(paid) && Math.abs(paid - Number(tx.amount)) > 0.99) {
        await markTransactionFailed(reference, 'Amount did not match the checkout');
        return NextResponse.json({ ok: true, ignored: 'amount mismatch' });
      }
      await creditWalletOnce({ reference, paidAt: new Date() });
      return NextResponse.json({ ok: true, credited: true });
    }

    if (state === 'FAILED' || state === 'CANCELED') {
      await markTransactionFailed(reference, String(event.failed_reason || 'Payment was not completed'));
      return NextResponse.json({ ok: true, failed: true });
    }

    return NextResponse.json({ ok: true, state });
  } catch (e) {
    // 500 makes IntaSend retry the delivery, which is what we want when the
    // failure was ours rather than theirs.
    console.error('IntaSend webhook error:', e?.message);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
