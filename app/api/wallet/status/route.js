import { dbTime } from '@/lib/dbTime';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { CHARGE_TTL_MS } from '@/lib/paystack';
import { reconcileMpesa } from '@/lib/mpesaSettle';
import { invoiceStatus } from '@/lib/intasend';
import { creditWalletOnce } from '@/lib/wallet';
import {
  getTransactionByReference,
  verifyAndCreditWalletDeposit,
  markTransactionAbandoned,
} from '@/lib/wallet';

export const dynamic = 'force-dynamic';
const JWT_SECRET = process.env.JWT_SECRET;

// Polled by the deposit "processing" screen. Never credits the wallet on its
// own — success only ever comes from verifyAndCreditWalletDeposit, which
// requires Paystack's own confirmation.
export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    const decoded = jwt.verify(token.value, JWT_SECRET);
    const { searchParams } = new URL(request.url);
    const reference = searchParams.get('reference');
    if (!reference) return NextResponse.json({ error: 'Missing reference' }, { status: 400 });

    const tx = await getTransactionByReference(reference);
    if (!tx) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    if (Number(tx.user_id) !== Number(decoded.userId)) {
      return NextResponse.json({ error: 'This transaction does not belong to your account' }, { status: 403 });
    }

    const base = {
      amount: Number(tx.amount),
      bonus: Number(tx.bonus_amount || 0),
      bonusMultiplier: tx.bonus_multiplier ? Number(tx.bonus_multiplier) : null,
      paymentMethod: tx.payment_method || 'card',
    };

    // Terminal DB states — no Paystack call needed
    if (tx.status === 'success') return NextResponse.json({ status: 'success', ...base });
    if (tx.status === 'failed') {
      return NextResponse.json({ status: 'failed', failureReason: tx.failure_reason || null, ...base });
    }
    if (tx.status === 'abandoned') {
      return NextResponse.json({ status: 'abandoned', failureReason: tx.failure_reason || null, ...base });
    }

    // Direct Daraja deposits never touch Paystack — settle them on their own rail.
    if (tx.provider === 'mpesa') {
      const result = await reconcileMpesa(tx);
      if (result.status === 'success') return NextResponse.json({ status: 'success', ...base });
      if (result.status === 'failed') {
        return NextResponse.json({ status: 'failed', failureReason: result.message || null, ...base });
      }
      return NextResponse.json({ status: 'pending', ...base });
    }

    // IntaSend settles on its own rail too. The checkout id is stored in
    // provider_ref; asking IntaSend is the only authority on whether the money
    // arrived — a redirect back to the site proves nothing.
    if (tx.provider === 'intasend') {
      if (!tx.provider_ref) {
        return NextResponse.json({ status: 'pending', ...base });
      }
      let invoice = null;
      try {
        invoice = await invoiceStatus(tx.provider_ref);
      } catch (e) {
        // A status outage is not a failure — report pending and let the webhook
        // (or the next poll) settle it.
        return NextResponse.json({ status: 'pending', ...base });
      }
      const state = String(invoice?.state || '').toUpperCase();
      if (state === 'COMPLETE') {
        const paid = Number(invoice?.value ?? 0);
        // Never credit a payment for the wrong amount: IntaSend echoes the value
        // it collected, and a mismatch means someone edited the checkout.
        if (Number.isFinite(paid) && Math.abs(paid - Number(tx.amount)) > 0.99) {
          await markTransactionFailed(reference, 'Amount did not match the checkout');
          return NextResponse.json({ status: 'failed', failureReason: 'Amount mismatch', ...base });
        }
        const credited = await creditWalletOnce({ reference, paidAt: new Date() });
        if (credited?.credited || credited?.reason === 'already_success') {
          return NextResponse.json({ status: 'success', ...base });
        }
        return NextResponse.json({ status: 'pending', ...base });
      }
      if (state === 'FAILED' || state === 'CANCELED') {
        await markTransactionFailed(reference, invoice?.failed_reason || 'Payment was not completed');
        return NextResponse.json({
          status: 'failed',
          failureReason: invoice?.failed_reason || 'Payment was not completed',
          ...base,
        });
      }
      return NextResponse.json({ status: 'pending', ...base });
    }

    // Mobile-money prompts expire after 180 seconds (network-provider limit).
    const ageMs = Date.now() - dbTime(tx.created_at);

    const result = await verifyAndCreditWalletDeposit(reference, { expectedUserId: decoded.userId });

    if (result.success) {
      return NextResponse.json({ status: 'success', ...base });
    }

    if (result.code === 'not_success' && (result.paystackStatus === 'failed' || result.paystackStatus === 'abandoned')) {
      return NextResponse.json({ status: 'failed', failureReason: 'Payment was not completed', ...base });
    }

    if (result.code === 'not_success' && ageMs > CHARGE_TTL_MS) {
      await markTransactionAbandoned(reference, 'Payment prompt expired (180s) without authorization');
      return NextResponse.json({ status: 'abandoned', failureReason: 'Payment request expired', ...base });
    }

    return NextResponse.json({ status: tx.status, ...base });
  } catch (error) {
    console.error('Wallet status error:', error);
    return NextResponse.json({ error: 'Failed to fetch payment status' }, { status: 500 });
  }
}
