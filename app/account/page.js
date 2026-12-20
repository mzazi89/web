'use client';

// MZAZI TECH — Account.
//
// Everything here is read from real endpoints and shown honestly. The photo is
// editable here (POST /api/account/avatar); the name and email are not, because
// they go through dashboard settings and support respectively — the page says so
// plainly instead of offering a form that cannot save.
//
// Endpoints used (all pre-existing):
//   GET  /api/auth/me          → { user }
//   GET  /api/auth/security    → { question }
//   POST /api/auth/security    → { question, answer }
//   GET  /api/wallet/balance   → { balance, transactions[] }
//   GET  /api/pair/devices     → { plan, maxDevices, endDate, devices[] }
//   POST /api/auth/logout

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppBackground, PageHeader, Button, Card, CardHeader, Badge, Field, Select, Input,
  ThemeToggle, Alert, ErrorState, SkeletonText, humaniseError, planLabel, planTone,
  Icons,
} from '@/components/ui';
import { fmtKes } from '@/lib/currency';
import SignInGate from '@/components/SignInGate';
import AvatarUploader from '@/components/dashboard/AvatarUploader';
import { authHref } from '@/lib/nextPath';
import Link from 'next/link';
import { startRegistration } from '@simplewebauthn/browser';

const QUESTIONS = [
  "What is your mother's maiden name?",
  'What was the name of your first pet?',
  'What city were you born in?',
  'What was the name of your primary school?',
  'What is your favourite food?',
];

export default function AccountPage() {
  const router = useRouter();
  const [state, setState] = useState('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(null);
  const [plan, setPlan] = useState(null);

  const [secQuestion, setSecQuestion] = useState(null); // null unknown, '' not set
  const [secForm, setSecForm] = useState({ question: '', answer: '' });
  const [secSaving, setSecSaving] = useState(false);
  const [secNotice, setSecNotice] = useState(null); // { kind, text }
  const [signingOut, setSigningOut] = useState(false);
  const [passkeys, setPasskeys] = useState([]);
  const [pkBusy, setPkBusy] = useState(false);
  const [pkNotice, setPkNotice] = useState(null); // { kind, text }

  const load = useCallback(async () => {
    setState('loading');
    try {
      const me = await fetch('/api/auth/me');
      if (!me.ok) { setState('guest'); return; }
      const md = await me.json();
      setUser(md.user);

      const [bres, dres] = await Promise.all([
        fetch('/api/wallet/balance'),
        fetch('/api/pair/devices', { cache: 'no-store' }),
      ]);
      if (bres.ok) setBalance((await bres.json()).balance || 0);
      if (dres.ok) setPlan(await dres.json());
      setState('ready');

      try {
        const sres = await fetch('/api/auth/security', { cache: 'no-store' });
        if (sres.ok) {
          const sd = await sres.json();
          setSecQuestion(sd.question || '');
        }
      } catch { /* question is optional */ }

      try {
        const pres = await fetch('/api/auth/passkey', { cache: 'no-store' });
        if (pres.ok) setPasskeys((await pres.json()).passkeys || []);
      } catch { /* passkeys are optional */ }
    } catch (e) {
      setErrorMsg(humaniseError(e, 'We could not load your account. Please try again.'));
      setState('error');
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const saveSecurity = async () => {
    if (!secForm.question || secForm.answer.trim().length < 2) {
      setSecNotice({ kind: 'error', text: 'Choose a question and enter an answer (at least 2 characters).' });
      return;
    }
    setSecSaving(true);
    setSecNotice(null);
    try {
      const res = await fetch('/api/auth/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(secForm),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSecNotice({ kind: 'error', text: humaniseError(d.error || 'We could not save that. Please try again.') });
        return;
      }
      setSecQuestion(secForm.question);
      setSecForm({ question: '', answer: '' });
      setSecNotice({ kind: 'success', text: 'Security question saved. You can use it to reset your password.' });
    } catch (e) {
      setSecNotice({ kind: 'error', text: humaniseError(e) });
    } finally {
      setSecSaving(false);
    }
  };

  const reloadPasskeys = async () => {
    try {
      const r = await fetch('/api/auth/passkey', { cache: 'no-store' });
      if (r.ok) setPasskeys((await r.json()).passkeys || []);
    } catch { /* keep the list we had */ }
  };

  const addPasskey = async () => {
    if (pkBusy) return;
    setPkBusy(true);
    setPkNotice(null);
    try {
      const ores = await fetch('/api/auth/passkey/register/options', { method: 'POST' });
      const od = await ores.json().catch(() => ({}));
      if (!ores.ok) {
        setPkNotice({ kind: 'error', text: od.error || 'Passkeys are not available right now.' });
        return;
      }
      let attestation;
      try {
        attestation = await startRegistration({ optionsJSON: od.options });
      } catch (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
          setPkNotice({ kind: 'info', text: 'Passkey creation was cancelled.' });
          return;
        }
        throw err;
      }
      let name = 'My passkey';
      try {
        const guess = /Android/i.test(navigator.userAgent) ? 'Android phone' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'This device';
        const typed = window.prompt('Name this passkey (e.g. "My phone")', guess);
        if (typed === null) {
          setPkNotice({ kind: 'info', text: 'Passkey creation cancelled.' });
          return;
        }
        if (typed.trim()) name = typed.trim().slice(0, 60);
      } catch { /* prompt unavailable — keep the default */ }
      const vres = await fetch('/api/auth/passkey/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: attestation, name }),
      });
      const vd = await vres.json().catch(() => ({}));
      if (!vres.ok) {
        setPkNotice({ kind: 'error', text: vd.error || 'The passkey could not be saved.' });
        return;
      }
      await reloadPasskeys();
      setPkNotice({ kind: 'success', text: 'Passkey added. You can now sign in with it on the login page.' });
    } catch {
      setPkNotice({ kind: 'error', text: 'Passkey setup failed. Please try again.' });
    } finally {
      setPkBusy(false);
    }
  };

  const removePasskey = async (id) => {
    if (pkBusy) return;
    try {
      if (!window.confirm('Remove this passkey? You will not be able to sign in with it anymore.')) return;
    } catch { /* no confirm — carry on */ }
    setPkBusy(true);
    setPkNotice(null);
    try {
      const res = await fetch('/api/auth/passkey?id=' + encodeURIComponent(id), { method: 'DELETE' });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPkNotice({ kind: 'error', text: d.error || 'The passkey could not be removed.' });
        return;
      }
      await reloadPasskeys();
      setPkNotice({ kind: 'success', text: 'Passkey removed.' });
    } catch {
      setPkNotice({ kind: 'error', text: 'Could not reach the server. Please try again.' });
    } finally {
      setPkBusy(false);
    }
  };

  const signOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch { /* signing out locally regardless */ }
    router.push('/');
  };

  const displayName = user?.fullname
    || [user?.firstname, user?.lastname].filter(Boolean).join(' ')
    || user?.email
    || 'Member';
  const memberSince = user?.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : null;

  return (
    <AppBackground variant="dashboard">
      <div className="container-site" style={{ paddingTop: 19, paddingBottom: 24, maxWidth: 1000 }}>
        <PageHeader
          title="Account"
          description="Your profile, security and appearance settings."
          icon={<Icons.User size={20} />}
          breadcrumb={['Dashboard', 'Account']}
        />

        {state === 'guest' && (
          <SignInGate
            next="/account"
            icon={<Icons.User size={26} />}
            title="Sign in to open your account"
            description="Profile, security question and sign-in details live here. Sign in and we will bring you straight back."
          />
        )}

        {state === 'loading' && (
          <Card><SkeletonText lines={5} /></Card>
        )}

        {state === 'error' && (
          <Card>
            <ErrorState title="We couldn’t load your account" message={errorMsg} onRetry={() => load()} />
          </Card>
        )}

        {state === 'ready' && (
          <div className="grid-2-responsive">
            <div style={{ display: 'grid', gap: 16 }}>
              {/* ── Profile ── */}
              <Card className="anim-fade-up">
                <CardHeader title="Profile" description="Shown on your account and receipts." icon={<Icons.User size={18} />} />
                <AvatarUploader src={user?.avatar || null} name={displayName} />
                <dl style={{ margin: 0, display: 'grid', gap: 14 }}>
                  <div>
                    <dt className="stat-label" style={{ marginBottom: 3 }}>Name</dt>
                    <dd style={{ margin: 0, fontSize: 14.5, fontWeight: 600, color: 'var(--ink)' }}>{displayName}</dd>
                  </div>
                  <div>
                    <dt className="stat-label" style={{ marginBottom: 3 }}>Email</dt>
                    <dd style={{ margin: 0, fontSize: 14, color: 'var(--ink-2)', wordBreak: 'break-word' }}>{user?.email || '—'}</dd>
                  </div>
                  <div>
                    <dt className="stat-label" style={{ marginBottom: 3 }}>Member since</dt>
                    <dd style={{ margin: 0, fontSize: 14, color: 'var(--ink-2)' }}>{memberSince || '—'}</dd>
                  </div>
                </dl>
                <p style={{ margin: '16px 0 0', fontSize: 12, color: 'var(--dim)', lineHeight: 1.6 }}>
                  Your photo changes instantly. Your name is edited in{' '}
                  <Link className="link" href="/dashboard/settings">dashboard settings</Link>, and your email
                  goes through support from the <Link className="link" href="/help">Help page</Link> — that
                  stops a borrowed session from moving the account to another address.
                </p>
              </Card>

              {/* ── Security ── */}
              <Card className="anim-fade-up d1">
                <CardHeader
                  title="Security question"
                  description="Answer it correctly to reset your password if you ever forget it."
                  icon={<Icons.Shield size={18} />}
                />

                {secQuestion ? (
                  <div style={{ marginBottom: 14 }}>
                    <Alert kind="brand" title="Currently set">“{secQuestion}”</Alert>
                  </div>
                ) : secQuestion === '' ? (
                  <div style={{ marginBottom: 14 }}>
                    <Alert kind="info">Not set yet — add one below so you can recover your password.</Alert>
                  </div>
                ) : null}

                <Field label="Question" id="acct-q">
                  <Select
                    id="acct-q"
                    value={secForm.question}
                    onChange={(e) => setSecForm((f) => ({ ...f, question: e.target.value }))}
                  >
                    <option value="">Choose a question…</option>
                    {QUESTIONS.map((q) => <option key={q} value={q}>{q}</option>)}
                  </Select>
                </Field>

                <Field label="Answer" id="acct-a" hint="Stored securely — we never show it again.">
                  <Input
                    id="acct-a"
                    type="text"
                    value={secForm.answer}
                    onChange={(e) => setSecForm((f) => ({ ...f, answer: e.target.value }))}
                    placeholder="Your answer"
                    autoComplete="off"
                  />
                </Field>

                {secNotice && (
                  <div style={{ marginBottom: 14 }} role="status" aria-live="polite">
                    <Alert kind={secNotice.kind}>{secNotice.text}</Alert>
                  </div>
                )}

                <Button onClick={saveSecurity} loading={secSaving} loadingText="Saving…" variant="dark">
                  {secQuestion ? 'Update security question' : 'Set security question'}
                </Button>
              </Card>

              {/* ── Passkeys ── */}
              <Card className="anim-fade-up d1">
                <CardHeader
                  title="Passkeys"
                  description="Sign in with your fingerprint, face or screen lock instead of a password."
                  icon={<Icons.Shield size={18} />}
                />

                {passkeys.length === 0 ? (
                  <div style={{ marginBottom: 14 }}>
                    <Alert kind="info">No passkey yet — add one and you can sign in without typing a password.</Alert>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
                    {passkeys.map((p) => (
                      <div
                        key={p.id}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 12px', border: '1px solid var(--line, rgba(127,127,127,.22))', borderRadius: 10 }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>{p.name || 'Passkey'}</div>
                          <div style={{ fontSize: 12, color: 'var(--dim)' }}>
                            Added {p.created_at ? new Date(p.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                            {p.last_used_at ? ` · last used ${new Date(p.last_used_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}` : ' · never used yet'}
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => removePasskey(p.id)} disabled={pkBusy}>Remove</Button>
                      </div>
                    ))}
                  </div>
                )}

                {pkNotice && (
                  <div style={{ marginBottom: 14 }} role="status" aria-live="polite">
                    <Alert kind={pkNotice.kind}>{pkNotice.text}</Alert>
                  </div>
                )}

                <Button onClick={addPasskey} loading={pkBusy} loadingText="Waiting for your device…" variant="dark">
                  Add a passkey
                </Button>
              </Card>
            </div>

            <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
              {/* ── Appearance ── */}
              <Card className="anim-fade-up d1">
                <CardHeader title="Appearance" description="Choose how the site looks to you." icon={<Icons.Sun size={18} />} />
                <ThemeToggle variant="segmented" />
                <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--dim)' }}>
                  “System” follows your device’s light/dark setting.
                </p>
              </Card>

              {/* ── Wallet summary ── */}
              <Card className="anim-fade-up d2">
                <CardHeader title="Wallet" description="Used to pay for plans." icon={<Icons.Wallet size={18} />} />
                <p className="stat-num tnum" style={{ margin: 0, color: 'var(--brand)' }}>
                  {balance === null ? '—' : fmtKes(balance)}
                </p>
                <p className="stat-label" style={{ marginTop: 4 }}>Available balance</p>
                <div style={{ marginTop: 14 }}>
                  <Button href="/wallet" variant="ghost" block icon={<Icons.Wallet size={16} />}>Open wallet</Button>
                </div>
              </Card>

              {/* ── Plan summary ── */}
              <Card className="anim-fade-up d3">
                <CardHeader title="Plan" description="Your WhatsApp bot subscription." icon={<Icons.Sparkles size={18} />} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Badge tone={planTone(plan?.plan)}>{planLabel(plan?.plan)}</Badge>
                  <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    {plan?.maxDevices >= 999 ? 'Unlimited devices' : `${plan?.maxDevices ?? 1} device${(plan?.maxDevices ?? 1) === 1 ? '' : 's'}`}
                  </span>
                </div>
                <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                  {plan?.endDate ? `Expires ${new Date(plan.endDate).toLocaleDateString()}` : 'Never expires'}
                </p>
                <div style={{ marginTop: 14 }}>
                  <Button href="/subscription" variant="ghost" block icon={<Icons.Sparkles size={16} />}>Manage plan</Button>
                </div>
              </Card>

              {/* ── Sign out ── */}
              <Card className="anim-fade-up d3">
                <CardHeader title="Sign out" description="End this session on this device." icon={<Icons.LogOut size={18} />} />
                <Button variant="danger" onClick={signOut} loading={signingOut} loadingText="Signing out…" icon={<Icons.LogOut size={16} />}>
                  Sign out
                </Button>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppBackground>
  );
}
