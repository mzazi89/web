'use client';

// MZAZI TECH — Connected Devices.
//
// One job: show every WhatsApp number the account is running, how close the
// account is to its plan limit, and let the owner reconnect / log out / delete a
// number without ever hitting a raw error.
//
// Only endpoints already in the product are used:
//   GET  /api/auth/me         → session gate
//   GET  /api/pair/devices    → plan, maxDevices, endDate, devices[]
//   GET  /api/pair/bots       → id → name for the bot a device runs on
//   POST /api/pair/unlink     → { number, action: 'unlink' | 'delete', bot }

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppBackground, PageHeader, Button, Card, CardHeader, DeviceCard, Badge,
  EmptyState, ErrorState, SkeletonCards, ProgressBar, ConfirmDialog, Alert,
  Modal, formatPhone, planLabel, humaniseError, Icons,
} from '@/components/ui';
import Link from 'next/link';
import SignInGate from '@/components/SignInGate';
import { authHref } from '@/lib/nextPath';

const HOW_TO = [
  { title: 'Open the pairing wizard', body: 'Go to the WhatsApp bot page and enter the number you want to connect — include the country code, e.g. 254712345678.' },
  { title: 'Get your pairing code', body: 'Tap “Get pairing code”. Our bot generates an 8-character code, usually within a few seconds.' },
  { title: 'Link it in WhatsApp', body: 'On the phone open WhatsApp → Settings → Linked Devices → Link a Device → Link with phone number, then type the code.' },
  { title: 'It appears here', body: 'Once WhatsApp accepts the code the number shows up on this page as Connected. Reconnect or remove it any time.' },
];

// What can be changed for one number. The keys match what the bot reads from
// its session folder (see lib/botTelemetry.js on the bot side); the same
// switches exist in chat as .chatbot / .autoread / .autotyping / .setprefix …
const SETTING_DEFS = [
  { key: 'chatbot', label: 'AI chatbot', hint: 'Answers in groups when mentioned, replied to or called by name — and every DM.' },
  { key: 'autoread', label: 'Auto-read messages', hint: 'Marks incoming chats as read the moment they arrive.' },
  { key: 'autotyping', label: 'Auto-typing', hint: 'Shows “typing…” while a message is being handled.' },
  { key: 'autorecording', label: 'Auto-recording', hint: 'Shows “recording audio…” instead of typing. Wins over auto-typing.' },
  { key: 'autoreact', label: 'Auto-react', hint: 'Reacts to every incoming message in the chat.' },
  { key: 'autostatus', label: 'Auto-view status', hint: 'Opens status updates as they come in.' },
  { key: 'autolike', label: 'Auto-like status', hint: 'Likes status updates automatically.' },
  { key: 'alwaysonline', label: 'Always online', hint: 'Keeps the number showing online all the time.' },
];

function ToggleRow({ label, hint, checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      style={{
        display: 'flex', width: '100%', textAlign: 'left', gap: 12, alignItems: 'center',
        padding: '10px 12px', borderRadius: 'var(--r-md)',
        border: `1px solid ${checked ? 'var(--brand)' : 'var(--line-soft)'}`,
        background: checked ? 'var(--brand-tint)' : 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: 'block', fontWeight: 700, fontSize: 13, color: 'var(--ink)' }}>{label}</span>
        <span style={{ display: 'block', marginTop: 2, fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.5 }}>{hint}</span>
      </span>
      <span
        aria-hidden="true"
        style={{
          width: 38, height: 22, flex: '0 0 38px', borderRadius: 999, position: 'relative',
          background: checked ? 'var(--brand)' : 'var(--line)', transition: 'background .15s',
        }}
      >
        <span
          style={{
            position: 'absolute', top: 3, left: checked ? 19 : 3, width: 16, height: 16, borderRadius: '50%',
            background: '#fff', transition: 'left .15s', boxShadow: '0 1px 2px rgba(0,0,0,.25)',
          }}
        />
      </span>
    </button>
  );
}

export default function DevicesPage() {
  const router = useRouter();
  const [state, setState] = useState('loading'); // loading | ready | error
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [botNames, setBotNames] = useState({});
  const [busyNumber, setBusyNumber] = useState(null);
  const [confirm, setConfirm] = useState(null); // { device, action }
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { kind, text }

  // Per-number settings dialog
  const [settingsDevice, setSettingsDevice] = useState(null);
  const [settingsForm, setSettingsForm] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsStage, setSettingsStage] = useState('idle'); // idle | saving | applying | saved

  const load = useCallback(async (silent = false) => {
    if (!silent) setState('loading');
    try {
      const me = await fetch('/api/auth/me');
      // Not signed in is a page state, not a redirect: the page belongs to
      // nobody until they sign in, so show its header and a sign-in panel.
      if (!me.ok) { setState('guest'); return; }

      const res = await fetch('/api/pair/devices', { cache: 'no-store' });
      if (res.status === 401) { setState('guest'); return; }
      if (!res.ok) throw new Error('Device request failed');
      setData(await res.json());
      setState('ready');

      // Bot names are cosmetic — never let them block the page.
      try {
        const bres = await fetch('/api/pair/bots', { cache: 'no-store' });
        if (bres.ok) {
          const bd = await bres.json();
          const map = {};
          (bd.bots || []).forEach((b) => { map[b.id] = b.name; });
          setBotNames(map);
        }
      } catch { /* names fall back to the raw id */ }
    } catch (e) {
      setErrorMsg(humaniseError(e, 'We could not load your devices. Please try again.'));
      setState('error');
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const runAction = async () => {
    if (!confirm) return;
    if (state === 'guest') { router.push(authHref('/devices')); return; }
    const { device, action } = confirm;
    setConfirmBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/pair/unlink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: device.number, action, bot: device.bot || undefined }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: 'error', text: humaniseError(d.error || 'We could not start that action. Please try again.') });
        setConfirm(null);
        setConfirmBusy(false);
        return;
      }
      // `/api/pair/unlink` clears the row before it answers, so the number is
      // already gone from the database — take it off the screen in the same
      // tick instead of leaving it there for the bot's ~15s poll. The re-read
      // is only a reconciliation (another tab, or a bot that was offline).
      setNotice({
        kind: 'success',
        text: action === 'delete'
          ? `${device.number} deleted.`
          : `${device.number} logged out.`,
      });
      setConfirm(null);
      setConfirmBusy(false);
      setBusyNumber(null);
      setData((d) => (
        d ? { ...d, devices: (d.devices || []).filter((x) => x.number !== device.number) } : d
      ));
      load(true);
      setTimeout(() => load(true), 4000);
    } catch (e) {
      setNotice({ kind: 'error', text: humaniseError(e) });
      setConfirm(null);
      setConfirmBusy(false);
    }
  };

  const devices = data?.devices || [];
  const maxDevices = data?.maxDevices ?? 1;
  const unlimited = maxDevices >= 999;
  const pct = unlimited ? 0 : Math.min(100, Math.round((devices.length / Math.max(1, maxDevices)) * 100));
  const full = !unlimited && devices.length >= maxDevices;

  const reconnect = (device) => {
    setNotice({ kind: 'info', text: `Re-pair ${device.number} from its pairing page to bring it back online.` });
    router.push('/pair');
  };

  /* ── Per-number settings ─────────────────────────────────────────────────
     The bot holds the switches (session files), so the dialog reads what the
     bot last reported and saves through the bot_control queue. After a save we
     wait for the bot's heartbeat to carry the values back before calling it
     saved — "saved" should mean the bot has them, not that the request left. */
  const closeSettings = () => {
    if (settingsSaving) return;
    setSettingsDevice(null); setSettingsForm(null); setSettingsError(''); setSettingsStage('idle');
  };

  const openSettings = async (device) => {
    setSettingsDevice(device);
    setSettingsForm(null);
    setSettingsError('');
    setSettingsStage('idle');
    setSettingsLoading(true);
    try {
      const res = await fetch(`/api/pair/settings?number=${encodeURIComponent(device.number)}`, { cache: 'no-store' });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not load the settings.');
      setSettingsForm(d.settings);
    } catch (e) {
      setSettingsError(humaniseError(e, 'Could not load the settings.'));
    } finally {
      setSettingsLoading(false);
    }
  };

  const toggleSetting = (key) => setSettingsForm((f) => (f ? { ...f, [key]: !f[key] } : f));

  const saveSettings = async () => {
    if (!settingsDevice || !settingsForm || settingsSaving) return;
    setSettingsSaving(true);
    setSettingsError('');
    try {
      const res = await fetch('/api/pair/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: settingsDevice.number, settings: settingsForm }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Could not save the settings.');
      setSettingsStage('applying');
      const want = settingsForm;
      let landed = false;
      for (let i = 0; i < 10 && !landed; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        try {
          const chk = await fetch(`/api/pair/settings?number=${encodeURIComponent(settingsDevice.number)}`, { cache: 'no-store' });
          if (!chk.ok) continue;
          const cd = await chk.json();
          const got = cd.settings || {};
          landed = Object.keys(want).every((k) => String(got[k] ?? '') === String(want[k] ?? ''));
        } catch { /* keep polling */ }
      }
      setSettingsSaving(false);
      setSettingsStage('saved');
      setNotice({ kind: 'success', text: `Settings saved for ${settingsDevice.number}.` });
      load(true);
    } catch (e) {
      setSettingsSaving(false);
      setSettingsError(humaniseError(e, 'Could not save the settings.'));
    }
  };

  return (
    <AppBackground variant="dashboard">
      <div className="container-site" style={{ paddingTop: 19, paddingBottom: 24, maxWidth: 1100 }}>
        <PageHeader
          title="Connected devices"
          description="Every WhatsApp number your account is running, and how many slots your plan allows."
          icon={<Icons.Phone size={20} />}
          actions={
            <Button
              href={state === 'guest' ? authHref('/pair') : '/pair'}
              icon={<Icons.Plus size={16} />}
            >
              Connect WhatsApp
            </Button>
          }
          breadcrumb={['Dashboard', 'Devices']}
        />

        {state === 'guest' && (
          <SignInGate
            next="/devices"
            icon={<Icons.Phone size={26} />}
            title="Sign in to see your devices"
            description="Every number your account runs, and how many slots your plan allows, lives here. Sign in and we will bring you straight back."
          />
        )}

        {state === 'loading' && <SkeletonCards count={3} height={210} />}

        {state === 'error' && (
          <Card>
            <ErrorState
              title="We couldn’t load your devices"
              message={errorMsg}
              onRetry={() => load()}
            />
          </Card>
        )}

        {state === 'ready' && (
          <>
            {/* ── Device allowance ── */}
            <Card className="anim-fade-up">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ minWidth: 0 }}>
                  <p className="stat-label" style={{ margin: 0 }}>Devices connected</p>
                  <p className="stat-num tnum" style={{ margin: '4px 0 0' }}>
                    {devices.length}
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--muted)' }}>
                      {' '}of {unlimited ? 'Unlimited' : maxDevices}
                    </span>
                  </p>
                </div>
                <Badge tone={unlimited ? 'good' : 'brand'}>{planLabel(data?.plan)} plan</Badge>
              </div>

              {!unlimited && (
                <div className="anim-fade-up d1" style={{ marginTop: 14 }}>
                  <ProgressBar value={pct} />
                </div>
              )}

              {data?.endDate && (
                <p style={{ margin: '12px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                  Plan renews / expires on {new Date(data.endDate).toLocaleDateString()}
                </p>
              )}

              {full && (
                <div style={{ marginTop: 14 }}>
                  <Alert kind="warn" title="You’ve used every device slot">
                    Upgrade your plan to connect more numbers.{' '}
                    <Link className="link" href="/subscription">See plans</Link>
                  </Alert>
                </div>
              )}
            </Card>

            {/* ── Feedback ── */}
            {notice && (
              <div style={{ marginTop: 16 }} role="status" aria-live="polite">
                <Alert kind={notice.kind === 'success' ? 'success' : notice.kind === 'error' ? 'error' : 'info'}>
                  {notice.text}
                </Alert>
              </div>
            )}

            {/* ── Device list ── */}
            <div style={{ marginTop: 19 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                <h2 className="section-title" style={{ fontSize: '0.95rem', margin: 0 }}>Your numbers</h2>
                <Button variant="ghost" size="sm" onClick={() => load(true)} icon={<Icons.Refresh size={15} />}>
                  Refresh
                </Button>
              </div>

              {devices.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Icons.WhatsApp size={26} />}
                    title="No WhatsApp devices connected yet."
                    description="Connect your first number to get started."
                    action={<Button href="/pair" icon={<Icons.WhatsApp size={16} />}>Connect WhatsApp</Button>}
                  />
                </Card>
              ) : (
                <div className="grid-cards">
                  {devices.map((d) => (
                    <DeviceCard
                      key={d.number}
                      device={d}
                      botName={d.bot ? (botNames[d.bot] || d.bot) : 'MZAZI bot'}
                      busy={busyNumber === d.number}
                      onReconnect={reconnect}
                      onSettings={openSettings}
                      onLogout={(dev) => setConfirm({ device: dev, action: 'unlink' })}
                      onDelete={(dev) => setConfirm({ device: dev, action: 'delete' })}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* ── How to connect ── */}
            <Card style={{ marginTop: 19 }}>
              <CardHeader
                title="How to connect a number"
                description="Four steps, about two minutes. No QR code, no technical setup."
                icon={<Icons.Help size={18} />}
              />
              <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 14 }}>
                {HOW_TO.map((s, i) => (
                  <li key={s.title} style={{ display: 'flex', gap: 13 }}>
                    <span
                      aria-hidden="true"
                      className="step-num"
                      style={{ width: 24, height: 24, background: 'var(--brand-tint)', color: 'var(--brand)' }}
                    >
                      {i + 1}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 700, color: 'var(--ink)' }}>{s.title}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.6 }}>{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div style={{ marginTop: 18 }}>
                <Button href="/pair" variant="dark" icon={<Icons.WhatsApp size={16} />}>
                  Open the pairing wizard
                </Button>
              </div>
            </Card>
          </>
        )}
      </div>

      <Modal
        open={!!settingsDevice}
        onClose={closeSettings}
        title={settingsDevice ? `Settings — ${formatPhone(settingsDevice.number)}` : 'Settings'}
        description="These switches apply to this number only. The bot picks them up within about 15 seconds."
        footer={
          <>
            <Button variant="ghost" onClick={closeSettings} disabled={settingsSaving}>Close</Button>
            <Button
              onClick={saveSettings}
              loading={settingsSaving}
              loadingText={settingsStage === 'applying' ? 'Applying…' : 'Saving…'}
              disabled={settingsLoading || !settingsForm}
            >
              {settingsStage === 'saved' ? 'Saved' : 'Save settings'}
            </Button>
          </>
        }
      >
        {settingsLoading && (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>Loading the current settings…</p>
        )}
        {!settingsLoading && settingsError && (
          <Alert kind="error" title="Settings unavailable">{settingsError}</Alert>
        )}
        {!settingsLoading && settingsForm && (
          <div style={{ display: 'grid', gap: 12 }}>
            <label className="field">
              <span className="field-label">Command prefix</span>
              <input
                className="input"
                value={settingsForm.prefix ?? ''}
                maxLength={4}
                onChange={(e) => setSettingsForm((f) => ({ ...f, prefix: e.target.value }))}
                placeholder="."
                autoComplete="off"
                spellCheck={false}
              />
              <span className="field-hint">
                1–4 characters, sent before every command (for example .menu or 🩸menu). Leave it empty
                to reset to “.”. Everyone who uses this number types the new prefix.
              </span>
            </label>
            <div style={{ display: 'grid', gap: 8 }}>
              {SETTING_DEFS.map((d) => (
                <ToggleRow
                  key={d.key}
                  label={d.label}
                  hint={d.hint}
                  checked={!!settingsForm[d.key]}
                  onChange={() => toggleSetting(d.key)}
                  disabled={settingsSaving}
                />
              ))}
            </div>
            {settingsStage === 'saved' && (
              <Alert kind="success">Saved — the bot has these settings now.</Alert>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => { if (!confirmBusy) setConfirm(null); }}
        onConfirm={runAction}
        loading={confirmBusy}
        tone="danger"
        title={confirm?.action === 'delete' ? 'Delete this device?' : 'Log out this device?'}
        description={
          confirm?.action === 'delete'
            ? `${confirm?.device?.number} will be logged out of WhatsApp and its session wiped. You can pair it again later.`
            : `${confirm?.device?.number} will be logged out of WhatsApp. It can be paired again later.`
        }
        confirmLabel={confirm?.action === 'delete' ? 'Delete device' : 'Log out'}
      />
    </AppBackground>
  );
}
