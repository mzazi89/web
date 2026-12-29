'use client';

// MZAZI TECH — plan picker for a hosted bot.
// Wallet purchase is instant; M-PESA sends an STK prompt and the page polls
// until the payment lands and the plan switches on.
import { useCallback, useEffect, useRef, useState } from 'react';
import MpesaCheckout from './MpesaCheckout';

const money = (n) => `KES ${Number(n || 0).toLocaleString('en-KE')}`;

export default function BotPlans({ bot = 'lucifer', botName = 'LUCIFER X CRASHER' }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [checkout, setCheckout] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pending, setPending] = useState(null);
  const pollRef = useRef(null);

  const load = useCallback(
    async (order) => {
      const res = await fetch(`/api/bots/plans?bot=${bot}${order ? `&order=${order}` : ''}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (order && json.settled) {
          setPending(null);
          setNotice({ kind: 'ok', text: `Payment received — ${json.settled} plan is now active.` });
        }
      }
      return json;
    },
    [bot]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!pending) return undefined;
    pollRef.current = setInterval(async () => {
      const json = await load(pending.reference);
      if (json?.settled) clearInterval(pollRef.current);
    }, 4000);
    return () => clearInterval(pollRef.current);
  }, [pending, load]);

  async function buy(plan, method) {
    setBusy(`${plan.id}:${method}`);
    setNotice(null);
    try {
      const res = await fetch('/api/bots/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, method, bot }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ kind: 'error', text: json.error || 'Could not start that purchase.' });
        return;
      }
      if (method === 'wallet') {
        setNotice({ kind: 'ok', text: `${plan.name} activated. You can pair your number now.` });
        await load();
      } else {
        setPending({ reference: json.reference, plan: plan.name });
        setNotice({ kind: 'info', text: json.message });
        await load(json.reference);
      }
    } catch (e) {
      setNotice({ kind: 'error', text: String(e?.message || e) });
    } finally {
      setBusy('');
    }
  }

  const ent = data?.entitlement;

  return (
    <section style={styles.wrap}>
      <header style={styles.head}>
        <div>
          <p style={styles.kicker}>PLANS</p>
          <h2 style={styles.title}>{botName} access</h2>
        </div>
        {ent?.active ? (
          <div style={styles.statusOn}>
            <span>{ent.plan?.name || ent.planId}</span>
            <small>
              {ent.devicesLimit === null ? 'Unlimited devices' : `${ent.devicesUsed}/${ent.devicesLimit} devices`}
              {ent.expiresAt ? ` · until ${new Date(ent.expiresAt).toLocaleDateString()}` : ' · permanent'}
            </small>
          </div>
        ) : (
          <div style={styles.statusOff}>No active plan</div>
        )}
      </header>

      {data ? null : <p style={styles.dim}>Loading plans…</p>}

      <div style={styles.grid}>
        {(data?.plans || []).map((plan) => (
          <article key={plan.id} style={{ ...styles.card, ...(plan.popular ? styles.cardPopular : {}) }}>
            {plan.popular ? <span style={styles.badge}>Most popular</span> : null}
            <h3 style={styles.cardTitle}>{plan.name}</h3>
            <p style={styles.price}>{plan.priceLabel}</p>
            <ul style={styles.list}>
              <li>{plan.devicesLabel}</li>
              <li>{plan.durationLabel}</li>
            </ul>
            <button
              type="button"
              style={styles.primary}
              disabled={Boolean(busy)}
              onClick={() => buy(plan, 'wallet')}
            >
              {busy === `${plan.id}:wallet` ? 'Paying…' : 'Pay with wallet'}
            </button>
            <button
              type="button"
              style={styles.secondary}
              disabled={Boolean(busy)}
              onClick={() => setCheckout(plan)}
            >
              Pay with M-PESA
            </button>
          </article>
        ))}
      </div>

      {data ? (
        <p style={styles.dim}>
          Wallet balance {money(data.balance)} · {data.plans.length} plans
        </p>
      ) : null}

      {notice ? (
        <p style={{ ...styles.notice, ...(notice.kind === 'error' ? styles.noticeError : notice.kind === 'ok' ? styles.noticeOk : {}) }}>
          {notice.text}
        </p>
      ) : null}

      <MpesaCheckout
        open={Boolean(checkout)}
        plan={checkout}
        bot={bot}
        botName={botName}
        onClose={() => setCheckout(null)}
        onSettled={() => {
          load();
          setNotice({ kind: 'ok', text: 'Payment received — your plan is active.' });
        }}
      />

      {pending ? (
        <p style={styles.dim}>Waiting for M-PESA confirmation for {pending.plan}… this page updates itself.</p>
      ) : null}
    </section>
  );
}

const styles = {
  // A self-contained dark panel. The cards previously leaned on the page for their
  // contrast, so in the light theme white text sat on a pale surface and the
  // prices vanished. Owning the background keeps it legible in every theme.
  wrap: { marginTop: 28, padding: 22, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 18, background: '#0e120e', color: '#fff' },
  head: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  kicker: { margin: 0, fontSize: 11, letterSpacing: '0.18em', color: '#9ef01a' },
  title: { margin: '6px 0 0', fontSize: 22, color: '#fff' },
  statusOn: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, fontSize: 13, color: '#9ef01a' },
  statusOff: { fontSize: 13, color: '#ff9d9d' },
  grid: { marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 },
  card: { position: 'relative', padding: 16, borderRadius: 14, border: '1px solid rgba(255,255,255,0.14)', background: '#161c16', display: 'flex', flexDirection: 'column', gap: 8 },
  cardPopular: { borderColor: '#9ef01a', boxShadow: '0 0 0 1px rgba(158,240,26,0.35)' },
  badge: { position: 'absolute', top: -9, right: 12, padding: '2px 8px', borderRadius: 999, background: '#9ef01a', color: '#10130b', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em' },
  cardTitle: { margin: 0, fontSize: 14, color: '#fff' },
  price: { margin: 0, fontSize: 22, fontWeight: 700, color: '#fff' },
  list: { margin: 0, paddingLeft: 16, color: 'rgba(255,255,255,0.78)', fontSize: 12, lineHeight: 1.6 },
  primary: { marginTop: 4, padding: '10px 12px', borderRadius: 10, border: 0, background: '#9ef01a', color: '#10130b', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' },
  secondary: { padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: 13.5, cursor: 'pointer' },
  field: { display: 'flex', flexDirection: 'column', gap: 6, marginTop: 18, fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  input: { padding: '11px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.18)', background: '#0a0d0a', color: '#fff', fontSize: 14 },
  dim: { marginTop: 14, fontSize: 12, color: 'rgba(255,255,255,0.66)' },
  notice: { marginTop: 14, padding: '10px 12px', borderRadius: 10, fontSize: 13, background: 'rgba(255,255,255,0.08)', color: '#fff' },
  noticeError: { background: 'rgba(255,80,80,0.16)', color: '#ffc9c9' },
  noticeOk: { background: 'rgba(158,240,26,0.14)', color: '#d4ff96' },
};
