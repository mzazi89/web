'use client';

// MZAZI TECH — M-PESA checkout for a bot plan.
//
// Four states, one sheet: phone → sending → waiting for the PIN → result. The
// wait state polls the order the server already created, so a payment confirmed
// after the tab was closed still lands in the wallet and switches the plan on.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const money = (n) => `KES ${Number(n || 0).toLocaleString('en-KE')}`;

// Keeps what the visitor types to the 9 digits that follow +254, so 0712…,
// 712…, and 254712… all end up in the same place.
function nationalDigits(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('254')) d = d.slice(3);
  d = d.replace(/^0/, '');
  return d.slice(0, 9);
}

function pretty(d) {
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

function valid(d) {
  return /^[71]\d{8}$/.test(d);
}

export default function MpesaCheckout({ open, plan, bot, botName, onClose, onSettled }) {
  const [step, setStep] = useState('phone');
  const [digits, setDigits] = useState('');
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [left, setLeft] = useState(90);
  const [againAt, setAgainAt] = useState(0);
  const pollRef = useRef(null);
  const tickRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const stop = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    pollRef.current = null;
    tickRef.current = null;
  }, []);

  // Reset whenever a new plan opens, so a failed attempt cannot leak into the next.
  useEffect(() => {
    if (!open) return;
    setStep('phone');
    setDigits('');
    setTouched(false);
    setError('');
    setOrder(null);
    setLeft(90);
    setAgainAt(0);
    stop();
  }, [open, plan?.id, stop]);

  useEffect(() => () => stop(), [stop]);

  // Keep the page behind the sheet still while it is open.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const check = useCallback(async () => {
    if (!order?.reference) return null;
    const res = await fetch(`/api/bots/plans?bot=${bot}&order=${order.reference}`, { cache: 'no-store' });
    const json = await res.json().catch(() => ({}));
    if (json?.settled) {
      stop();
      setStep('done');
      onSettled?.(json);
    }
    return json;
  }, [bot, order, onSettled, stop]);

  // Poll fast for the first half-minute, then slower: most people approve within
  // twenty seconds and a 2s tick keeps the success feel immediate.
  useEffect(() => {
    if (step !== 'waiting' || !order?.reference) return undefined;
    let elapsed = 0;
    pollRef.current = setInterval(() => {
      elapsed += 2;
      check();
    }, elapsed < 30 ? 2000 : 4000);
    tickRef.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          stop();
          setStep('timeout');
          return 0;
        }
        return s - 1;
      });
      setAgainAt((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => stop();
  }, [step, order, check, stop]);

  async function send() {
    setTouched(true);
    if (!valid(digits)) {
      setError('Enter the M-PESA number that will pay, e.g. 712 345 678.');
      return;
    }
    setError('');
    setStep('sending');
    try {
      const res = await fetch('/api/bots/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, method: 'mpesa', bot, phone: `254${digits}` }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStep('phone');
        setError(
          json.code === 'mpesa_unavailable'
            ? 'M-PESA is unavailable right now. Pay from your wallet instead.'
            : json.error || 'Could not start the M-PESA payment.'
        );
        return;
      }

      setOrder({ reference: json.reference, amount: json.amount, phone: `254${digits}` });
      setLeft(90);
      setAgainAt(20);
      setStep('waiting');
    } catch {
      setStep('phone');
      setError('Could not reach the server. Check your connection and try again.');
    }
  }

  async function resend() {
    if (againAt > 0) return;
    setAgainAt(20);
    setStep('sending');
    try {
      const res = await fetch('/api/bots/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, method: 'mpesa', bot, phone: `254${digits}` }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStep('waiting');
        setError(json.error || 'Could not send the prompt again.');
        return;
      }
      setOrder({ reference: json.reference, amount: json.amount, phone: `254${digits}` });
      setLeft(90);
      setStep('waiting');
    } catch {
      setStep('waiting');
      setError('Could not reach the server.');
    }
  }

  if (!open || !plan || !mounted) return null;

  const pct = Math.max(0, Math.min(100, (left / 90) * 100));
  const busy = step === 'sending';

  return createPortal(
    <div style={S.backdrop} role="dialog" aria-modal="true" aria-label="Pay with M-PESA" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div style={S.sheet}>
        <div style={S.grab} />

        <div style={S.head}>
          <div>
            <p style={S.eyebrow}>M-PESA · {botName}</p>
            <h2 style={S.title}>{plan.name}</h2>
          </div>
          <button type="button" style={S.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div style={S.summary}>
          <div>
            <span style={S.sumLabel}>Amount</span>
            <strong style={S.sumValue}>{money(plan.price)}</strong>
          </div>
          <div style={S.sumRight}>
            <span style={S.sumLabel}>{plan.devices ? `${plan.devices} device${plan.devices > 1 ? 's' : ''}` : 'Unlimited devices'}</span>
            <span style={S.sumMeta}>{plan.durationLabel || ''}</span>
          </div>
        </div>

        {(step === 'phone' || busy) && (
          <>
            <label style={S.label} htmlFor="mpesa-phone">
              M-PESA number
            </label>
            <div style={{ ...S.phoneRow, borderColor: touched && !valid(digits) ? '#f87171' : 'rgba(255,255,255,0.16)' }}>
              <span style={S.prefix}>+254</span>
              <input
                id="mpesa-phone"
                style={S.phoneInput}
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="712 345 678"
                value={pretty(digits)}
                onChange={(e) => setDigits(nationalDigits(e.target.value))}
                onBlur={() => setTouched(true)}
                disabled={busy}
              />
            </div>
            <p style={S.help}>
              Safaricom will show a prompt on this phone. Enter your M-PESA PIN to approve — you are not charged until you do.
            </p>

            {error ? <p style={S.error}>{error}</p> : null}

            <button type="button" style={{ ...S.primary, opacity: busy ? 0.7 : 1 }} onClick={send} disabled={busy}>
              {busy ? 'Sending the request…' : `Send request · ${money(plan.price)}`}
            </button>
          </>
        )}

        {step === 'waiting' && (
          <div style={S.wait}>
            <div style={S.pulse}>
              <span style={S.pulseDot} />
            </div>
            <h3 style={S.waitTitle}>Check your phone</h3>
            <p style={S.waitText}>
              Enter your M-PESA PIN to pay <strong>{money(order?.amount || plan.price)}</strong> to MZAZI TECH.
            </p>

            <div style={S.bar}>
              <div style={{ ...S.barFill, width: `${pct}%` }} />
            </div>
            <p style={S.waitMeta}>
              Waiting for confirmation… {left}s
              {order?.reference ? ` · ${order.reference}` : ''}
            </p>

            {error ? <p style={S.error}>{error}</p> : null}

            <div style={S.waitRow}>
              <button type="button" style={S.ghost} onClick={() => check()}>
                I have paid
              </button>
              <button
                type="button"
                style={{ ...S.ghost, opacity: againAt > 0 ? 0.45 : 1 }}
                onClick={resend}
                disabled={againAt > 0}
              >
                {againAt > 0 ? `Send again in ${againAt}s` : 'Send again'}
              </button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div style={S.wait}>
            <div style={S.tick}>✓</div>
            <h3 style={S.waitTitle}>Paid — plan active</h3>
            <p style={S.waitText}>
              {plan.name} is on. {order?.reference ? `Reference ${order.reference}.` : ''}
            </p>
            <button type="button" style={S.primary} onClick={onClose}>
              Continue
            </button>
          </div>
        )}

        {step === 'timeout' && (
          <div style={S.wait}>
            <h3 style={S.waitTitle}>No confirmation yet</h3>
            <p style={S.waitText}>
              The prompt may have expired. Nothing has been charged — send it again, or pay from your wallet.
            </p>
            <button type="button" style={S.primary} onClick={resend}>
              Send the prompt again
            </button>
            <button type="button" style={S.ghost} onClick={() => setStep('phone')}>
              Use a different number
            </button>
          </div>
        )}

        <button type="button" style={S.cancel} onClick={onClose}>
          {step === 'waiting' ? 'Close and finish later' : 'Cancel'}
        </button>
      </div>
    </div>,
    document.body
  );
}

const S = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    background: 'rgba(4,6,4,0.72)',
    backdropFilter: 'blur(6px)',
    padding: '0',
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '92dvh',
    overflowY: 'auto',
    background: '#0e120e',
    color: '#fff',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    border: '1px solid rgba(255,255,255,0.1)',
    padding: '10px 20px calc(22px + env(safe-area-inset-bottom))',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    boxShadow: '0 -20px 60px rgba(0,0,0,0.55)',
  },
  grab: { width: 42, height: 4, borderRadius: 999, background: 'rgba(255,255,255,0.22)', margin: '0 auto 6px' },
  head: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  eyebrow: { margin: 0, fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#9ef01a' },
  title: { margin: '4px 0 0', fontSize: 21, fontWeight: 700 },
  close: { border: 0, background: 'rgba(255,255,255,0.08)', color: '#fff', width: 32, height: 32, borderRadius: 999, cursor: 'pointer', fontSize: 13 },
  summary: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 14px',
    borderRadius: 14,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.07)',
  },
  sumLabel: { display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.04em' },
  sumValue: { fontSize: 20 },
  sumRight: { textAlign: 'right' },
  sumMeta: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  label: { fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  phoneRow: {
    display: 'flex',
    alignItems: 'center',
    border: '1px solid rgba(255,255,255,0.16)',
    borderRadius: 12,
    background: 'rgba(0,0,0,0.4)',
    overflow: 'hidden',
  },
  prefix: { padding: '13px 12px', fontSize: 15, color: 'rgba(255,255,255,0.6)', borderRight: '1px solid rgba(255,255,255,0.1)' },
  phoneInput: { flex: 1, padding: '13px 14px', border: 0, background: 'transparent', color: '#fff', fontSize: 17, letterSpacing: '0.04em', outline: 'none' },
  help: { margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'rgba(255,255,255,0.55)' },
  error: { margin: 0, padding: '10px 12px', borderRadius: 10, background: 'rgba(248,113,113,0.14)', color: '#fca5a5', fontSize: 13, lineHeight: 1.45 },
  primary: { marginTop: 4, padding: '14px 16px', borderRadius: 12, border: 0, background: '#9ef01a', color: '#10130b', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  ghost: { flex: 1, padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', fontSize: 13.5, cursor: 'pointer' },
  cancel: { marginTop: 2, padding: 10, border: 0, background: 'transparent', color: 'rgba(255,255,255,0.5)', fontSize: 13, cursor: 'pointer' },
  wait: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', padding: '10px 0 4px' },
  pulse: { width: 54, height: 54, borderRadius: 999, background: 'rgba(158,240,26,0.16)', display: 'grid', placeItems: 'center' },
  pulseDot: { width: 18, height: 18, borderRadius: 999, background: '#9ef01a', boxShadow: '0 0 0 6px rgba(158,240,26,0.18)' },
  waitTitle: { margin: 0, fontSize: 18, fontWeight: 700 },
  waitText: { margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'rgba(255,255,255,0.7)', maxWidth: 320 },
  bar: { width: '100%', height: 4, borderRadius: 999, background: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginTop: 6 },
  barFill: { height: '100%', background: '#9ef01a', transition: 'width 1s linear' },
  waitMeta: { margin: 0, fontSize: 11.5, color: 'rgba(255,255,255,0.45)' },
  waitRow: { display: 'flex', gap: 10, width: '100%', marginTop: 6 },
  tick: { width: 54, height: 54, borderRadius: 999, background: 'rgba(158,240,26,0.18)', color: '#9ef01a', display: 'grid', placeItems: 'center', fontSize: 24 },
};
