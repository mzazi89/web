'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Icons, Button, Card, Badge, AppBackground } from '@/components/ui';

// Two public ways in, both belonging to the CEO himself.
//
// This page previously kept a single email on purpose — fewer channels, no
// number on the open internet. That call has been reversed by the owner's
// decision: the WhatsApp line is published so a customer can reach the person
// who runs the company without hunting for a handle. The email stays for
// billing and anything that needs a paper trail.
const channels = [
  {
    icon: <Icons.WhatsApp size={24} />,
    color: '#25D366', title: 'WhatsApp',
    desc: 'The fastest route to Dominic Mokua Kerubo, founder and CEO. Support, partnerships, pricing.',
    action: '+254 743 177 847', href: 'https://wa.me/254743177847',
  },
  {
    icon: <Icons.Phone size={24} />,
    color: 'var(--cyan, #34d3e8)', title: 'Calls & SMS',
    desc: 'Prefer to ring or send a text? The line reaches Dominic directly during opening hours.',
    action: '+254 741 388 986', href: 'tel:+254741388986',
  },
  {
    icon: <Icons.Mail size={24} />,
    color: 'var(--brand)', title: 'Email',
    desc: 'Billing, partnerships, account recovery and anything the chat cannot solve.',
    action: 'mzazitechinc@gmail.com', href: 'mailto:mzazitechinc@gmail.com',
  },
];

const STATUS_COLOR = { open: 'var(--brand)', replied: 'var(--good)', closed: 'var(--muted)' };

function PenGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}

function LockGlyph() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--brand)', marginBottom: 20 }}>
      <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export default function ContactPage() {
  const [user, setUser]               = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [threads, setThreads]         = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages]       = useState([]);
  const [msgLoading, setMsgLoading]   = useState(false);
  const [newMsg, setNewMsg]           = useState('');
  const [sending, setSending]         = useState(false);
  const [newSubject, setNewSubject]   = useState('');
  const [composing, setComposing]     = useState(false);
  const [alert, setAlert]             = useState(null);
  // Mobile: 'list' | 'chat' | 'compose'
  const [mobileView, setMobileView]   = useState('list');
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.user) { setUser(d.user); loadThreads(); } })
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadThreads = async () => {
    const r = await fetch('/api/inquiries');
    if (r.ok) {
      const d = await r.json();
      setThreads(Array.isArray(d.inquiries) ? d.inquiries : []);
    } else {
      setThreads([]);
    }
  };

  const openThread = async (thread) => {
    setActiveThread(thread);
    setComposing(false);
    setMobileView('chat');
    setMsgLoading(true);
    try {
      const r = await fetch(`/api/inquiries/${thread.id}`);
      if (r.ok) {
        const d = await r.json();
        if (d.messages && d.messages.length > 0) {
          setMessages(d.messages);
        } else if (!d.messages) {
          setMessages([]);
        } else {
          const legacy = [{ id: 'lu', sender: 'user', message: thread.message, created_at: thread.created_at }];
          if (thread.admin_reply) legacy.push({ id: 'la', sender: 'admin', message: thread.admin_reply, created_at: thread.replied_at || thread.created_at });
          setMessages(legacy);
        }
      }
    } finally {
      setMsgLoading(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  };

  const backToList = () => {
    setMobileView('list');
    setActiveThread(null);
    setComposing(false);
    setMessages([]);
  };

  const openCompose = () => {
    setComposing(true);
    setActiveThread(null);
    setMessages([]);
    setMobileView('compose');
    setAlert(null);
    setNewMsg('');
    setNewSubject('');
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !activeThread) return;
    setSending(true);
    try {
      const res = await fetch(`/api/inquiries/${activeThread.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: newMsg.trim() }),
      });
      if (res.ok) {
        setMessages(m => [...m, { id: Date.now(), sender: 'user', message: newMsg.trim(), created_at: new Date().toISOString() }]);
        setNewMsg('');
        loadThreads();
      }
    } finally { setSending(false); }
  };

  const startNewInquiry = async (e) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMsg.trim()) return;
    setSending(true);
    setAlert(null);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: newSubject.trim(), message: newMsg.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setAlert({ type: 'success', text: 'Inquiry sent! Our team will reply within 2 hours.' });
        setNewSubject(''); setNewMsg('');
        await loadThreads();
        const r2 = await fetch('/api/inquiries');
        if (r2.ok) {
          const d2 = await r2.json();
          const latest = (d2.inquiries || [])[0];
          if (latest) openThread(latest);
        }
      } else {
        setAlert({ type: 'error', text: data.error || 'Failed to send inquiry.' });
      }
    } finally { setSending(false); }
  };

  const fmtTime = (ts) => ts ? new Date(ts).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }) : '';
  const fmtDate = (ts) => {
    if (!ts) return '';
    const d = new Date(ts), today = new Date(), yest = new Date(today);
    yest.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yest.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <AppBackground
      orbs
    >
      {/* ── Hero ── */}
      <section className="relative overflow-hidden" style={{ paddingTop: 24, paddingBottom: 24 }}>
        <div className="container-site relative anim-fade-up">
          <div className="max-w-3xl">
            <Badge tone="brand" icon={<Icons.Clock size={12} />} style={{ marginBottom: 16 }}>Nairobi, Kenya · EAT</Badge>
            <h1 className="headline" style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 900, lineHeight: 1.1 }}>
              Talk to a <span className="gradient-text">Human</span>.
            </h1>
            <p className="lede mt-4 max-w-xl" style={{ fontSize: '1rem', color: 'var(--muted)' }}>
              Got a question? We reply within two hours during opening hours: Monday to Friday, 8:00 am to 5:30 pm, and Saturday, 8:00 am to 1:00 pm (EAT). Send a message below, WhatsApp or call the CEO, or email us directly.
            </p>
          </div>

          {/* Quick channels */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 anim-fade-up d2">
            {channels.map(c => (
              <Card key={c.title} hover accent style={{ padding: 0 }}>
                <a
                  href={c.href}
                  {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  style={{ textDecoration: 'none', padding: '23px', display: 'flex', flexDirection: 'column', height: '100%' }}
                >
                  <div className="w-12 h-12 flex items-center justify-center flex-shrink-0"
                    style={{ background: `${c.color}14`, color: c.color, border: `1px solid ${c.color}35`, borderRadius: 'var(--r-md)', marginBottom: 20 }}>
                    {c.icon}
                  </div>
                  <div className="flex-1">
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--ink)', marginBottom: 8 }}>{c.title}</h3>
                    <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 20 }}>{c.desc}</p>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 12.5, color: c.color, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {c.action} <Icons.ArrowRight size={14} />
                  </div>
                </a>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Chat Section ── */}
      <section className="section" style={{ paddingTop: 20, paddingBottom: 24 }}>
        <div className="container-site max-w-6xl anim-fade-up d3">
          {authLoading ? (
            <div className="flex items-center justify-center py-6">
              <div className="spinner" />
            </div>
          ) : !user ? (
            <Card accent style={{ padding: '24px 24px', textAlign: 'center' }}>
              <LockGlyph />
              <h2 style={{ fontSize: '1.45rem', fontWeight: 900, marginBottom: 12 }}>Login to Message Us</h2>
              <p className="lede mb-4 mx-auto" style={{ maxWidth: 450 }}>
                Log in to chat with our support team directly. We track all your inquiries here for easy follow-up.
              </p>
              <div className="flex justify-center gap-4">
                <Link href="/login" className="btn btn-primary btn-lg px-6">Log in</Link>
                <Link href="/signup" className="btn btn-ghost btn-lg px-6">Create Account</Link>
              </div>
            </Card>
          ) : (
            <div className="card overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>

              {/* ─────────── MOBILE layout ─────────── */}
              <div className="block md:hidden" style={{ height: 'calc(100dvh - 280px)', minHeight: '480px', display: 'flex', flexDirection: 'column' }}>

                {mobileView === 'list' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    {/* Mobile list header */}
                    <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--line)', background: 'var(--bg-2)', flexShrink: 0 }}>
                      <p className="display font-bold text-sm" style={{ color: 'var(--ink)' }}>Support chat</p>
                      <button onClick={openCompose}
                        className="mono flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.1em]"
                        style={{ background: 'var(--brand-a10)', color: 'var(--brand)', border: '1px solid var(--brand-a35)', borderRadius: 2, cursor: 'pointer' }}>
                        <PenGlyph /> New
                      </button>
                    </div>
                    {/* Thread list */}
                    <div style={{ flex: 1, overflowY: 'auto' }}>
                      {threads.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
                          <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>No conversations yet</p>
                          <p className="text-xs" style={{ color: 'var(--dim)' }}>Start a new conversation to contact support.</p>
                          <button onClick={openCompose}
                            className="btn btn-primary mt-2" style={{ padding: '11px 18px', fontSize: 12, cursor: 'pointer' }}>
                            Start chat
                          </button>
                        </div>
                      ) : threads.map(t => (
                        <ThreadRow key={t.id} t={t} active={false} onClick={() => openThread(t)} fmtDate={fmtDate} />
                      ))}
                    </div>
                  </div>
                )}

                {mobileView === 'compose' && (
                  <ComposeForm
                    newSubject={newSubject} setNewSubject={setNewSubject}
                    newMsg={newMsg} setNewMsg={setNewMsg}
                    sending={sending} alert={alert}
                    onBack={backToList} onSubmit={startNewInquiry}
                  />
                )}

                {mobileView === 'chat' && activeThread && (
                  <ChatWindow
                    thread={activeThread} messages={messages} msgLoading={msgLoading}
                    newMsg={newMsg} setNewMsg={setNewMsg}
                    sending={sending} onSend={sendMessage}
                    bottomRef={bottomRef} inputRef={inputRef}
                    fmtTime={fmtTime} fmtDate={fmtDate}
                    onBack={backToList}
                    showBack={true}
                  />
                )}
              </div>

              {/* ─────────── DESKTOP layout ─────────── */}
              <div className="hidden md:flex" style={{ height: '620px' }}>
                {/* Left: thread list */}
                <div style={{ width: '300px', minWidth: '240px', borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
                  <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--line)', background: 'var(--bg-2)', flexShrink: 0 }}>
                    <p className="display font-bold text-sm" style={{ color: 'var(--ink)' }}>Support chat</p>
                    <button onClick={openCompose}
                      className="flex items-center justify-center w-8 h-8"
                      style={{ background: 'var(--brand-a10)', color: 'var(--brand)', border: '1px solid var(--brand-a35)', borderRadius: 2, cursor: 'pointer' }}
                      title="New Inquiry">
                      <PenGlyph />
                    </button>
                  </div>
                  <div style={{ flex: 1, overflowY: 'auto' }}>
                    {threads.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full gap-3 px-4 text-center">
                        <p className="text-xs" style={{ color: 'var(--dim)' }}>No conversations yet. Start one!</p>
                      </div>
                    ) : threads.map(t => (
                      <ThreadRow key={t.id} t={t} active={activeThread?.id === t.id && !composing} onClick={() => openThread(t)} fmtDate={fmtDate} />
                    ))}
                  </div>
                </div>

                {/* Right: chat or compose */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  {composing ? (
                    <ComposeForm
                      newSubject={newSubject} setNewSubject={setNewSubject}
                      newMsg={newMsg} setNewMsg={setNewMsg}
                      sending={sending} alert={alert}
                      onBack={() => { setComposing(false); setAlert(null); }}
                      onSubmit={startNewInquiry}
                      desktop
                    />
                  ) : activeThread ? (
                    <ChatWindow
                      thread={activeThread} messages={messages} msgLoading={msgLoading}
                      newMsg={newMsg} setNewMsg={setNewMsg}
                      sending={sending} onSend={sendMessage}
                      bottomRef={bottomRef} inputRef={inputRef}
                      fmtTime={fmtTime} fmtDate={fmtDate}
                      showBack={false}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full gap-4">
                      <div className="text-center">
                        <p className="display font-bold text-lg mb-1" style={{ color: 'var(--ink)' }}>Your support chats</p>
                        <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>Select a conversation or start a new one.</p>
                        <button onClick={openCompose}
                          className="btn btn-primary" style={{ cursor: 'pointer' }}>
                          <PenGlyph /> New inquiry
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      </section>
    </AppBackground>
  );
}

/* ── Shared sub-components ─────────────────────────────────────────────────── */

function ThreadRow({ t, active, onClick, fmtDate }) {
  const color = STATUS_COLOR[t.status] || 'var(--brand)';
  return (
    <button onClick={onClick} className="w-full text-left px-4 py-3 transition-all"
      style={{
        background: active ? 'var(--brand-a06)' : 'transparent',
        borderBottom: '1px solid rgba(38,44,51,0.6)',
        borderLeft: active ? '3px solid var(--brand)' : '3px solid transparent',
        cursor: 'pointer',
      }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate" style={{ color: 'var(--ink)' }}>{t.subject}</p>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--dim)' }}>
            {t.last_sender === 'admin' ? 'Admin: ' : 'You: '}
            {(t.last_message || t.message || '').slice(0, 38)}{(t.last_message || t.message || '').length > 38 ? '…' : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <p className="mono text-[10px]" style={{ color: 'var(--dim)' }}>{fmtDate(t.updated_at || t.created_at)}</p>
          <span className="tag" style={{ color, borderColor: `${color}50`, background: `${color}12` }}>
            {t.status}
          </span>
        </div>
      </div>
    </button>
  );
}

function ComposeForm({ newSubject, setNewSubject, newMsg, setNewMsg, sending, alert, onBack, onSubmit, desktop }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 sm:px-5 py-3"
        style={{ borderBottom: '1px solid var(--line)', background: 'var(--bg-2)', flexShrink: 0 }}>
        <button onClick={onBack}
          className="mono text-[11px] uppercase tracking-[0.1em]"
          style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
          ← Back
        </button>
        <p className="display font-bold text-sm" style={{ color: 'var(--ink)' }}>New inquiry</p>
      </div>
      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '16px', gap: '12px', overflowY: 'auto' }}>
        {alert && (
          <div className="px-4 py-3 text-sm"
            style={{
              background: alert.type === 'success' ? 'var(--good-a08)' : 'var(--bad-a08)',
              border: `1px solid ${alert.type === 'success' ? 'var(--good-a35)' : 'var(--bad-a35)'}`,
              color: alert.type === 'success' ? 'var(--good)' : 'var(--bad)',
            }}>{alert.text}</div>
        )}
        <div>
          <label className="label">Subject</label>
          <input type="text" value={newSubject} onChange={e => setNewSubject(e.target.value)}
            placeholder="e.g. Panel not starting, Billing issue…"
            required className="input" />
        </div>
        <div style={{ flex: 1 }}>
          <label className="label">Message</label>
          <textarea value={newMsg} onChange={e => setNewMsg(e.target.value)}
            placeholder="Describe your issue in detail…"
            required rows={5} className="input resize-none" style={{ height: '100%', minHeight: 120 }} />
        </div>
        <button type="submit" disabled={sending}
          className="btn btn-primary w-full" style={{ cursor: sending ? 'not-allowed' : 'pointer' }}>
          {sending ? 'Sending…' : 'Send inquiry'}
        </button>
      </form>
    </div>
  );
}

function ChatWindow({ thread, messages, msgLoading, newMsg, setNewMsg, sending, onSend, bottomRef, inputRef, fmtTime, fmtDate, onBack, showBack }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3"
        style={{ borderBottom: '1px solid var(--line)', background: 'var(--bg-2)', flexShrink: 0 }}>
        {showBack && (
          <button onClick={onBack}
            className="flex items-center justify-center w-8 h-8 flex-shrink-0"
            style={{ color: 'var(--brand)', background: 'var(--brand-a08)', border: '1px solid var(--brand-a35)', borderRadius: 2, cursor: 'pointer' }}>
            ←
          </button>
        )}
        <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0"
          style={{ background: 'var(--brand-a12)', border: '1px solid var(--brand-a45)', color: 'var(--brand)' }}>A</div>
        <div className="min-w-0 flex-1">
          <p className="display font-bold text-sm truncate" style={{ color: 'var(--ink)' }}>{thread.subject}</p>
          <p className="mono text-[10px] uppercase tracking-[0.12em] flex items-center gap-1.5"
            style={{ color: thread.status === 'replied' ? 'var(--good)' : thread.status === 'open' ? 'var(--brand)' : 'var(--muted)' }}>
            <span className="dot" style={{ color: thread.status === 'replied' ? 'var(--good)' : thread.status === 'open' ? 'var(--brand)' : 'var(--muted)' }} />
            {thread.status === 'replied' ? 'Replied' : thread.status === 'open' ? 'Awaiting reply' : 'Closed'}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {msgLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="spinner" style={{ width: 24, height: 24, borderWidth: 2 }} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <p className="text-xs" style={{ color: 'var(--dim)' }}>No messages yet</p>
          </div>
        ) : messages.map((msg, i) => {
          const isUser = msg.sender === 'user';
          const showDate = i === 0 || fmtDate(messages[i - 1].created_at) !== fmtDate(msg.created_at);
          return (
            <div key={msg.id}>
              {showDate && (
                <div className="flex justify-center my-3">
                  <span className="mono text-[10px] px-3 py-1" style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', color: 'var(--dim)' }}>
                    {fmtDate(msg.created_at)}
                  </span>
                </div>
              )}
              <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-1`}>
                {!isUser && (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs mr-2 flex-shrink-0 self-end"
                    style={{ background: 'var(--brand-a12)', border: '1px solid var(--brand-a45)', color: 'var(--brand)' }}>A</div>
                )}
                <div className="px-3.5 py-2.5 text-sm leading-relaxed"
                  style={{
                    maxWidth: 'min(75%, 360px)',
                    background: isUser ? 'var(--brand-a15)' : 'var(--surface-2)',
                    border: isUser ? '1px solid var(--brand-a45)' : '1px solid var(--line)',
                    color: 'var(--ink)',
                    borderRadius: isUser ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
                  }}>
                  <p className="whitespace-pre-wrap break-words text-sm">{msg.message}</p>
                  <p className="mono text-[10px] mt-1" style={{ color: isUser ? 'var(--brand)' : 'var(--dim)', textAlign: 'right' }}>
                    {fmtTime(msg.created_at)}{isUser ? ' ✓✓' : ''}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-3" style={{ borderTop: '1px solid var(--line)', background: 'var(--bg-2)', flexShrink: 0 }}>
        {thread.status === 'closed' ? (
          <p className="mono text-[10px] uppercase tracking-[0.12em] text-center py-1" style={{ color: 'var(--dim)' }}>
            This inquiry is closed. Start a new one to contact support.
          </p>
        ) : (
          <form onSubmit={onSend} className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={newMsg}
              onChange={e => setNewMsg(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(e); } }}
              placeholder="Type a message…"
              rows={1}
              className="input flex-1"
              style={{
                resize: 'none', maxHeight: '100px', lineHeight: '1.5',
                background: 'var(--surface)', padding: '11px 14px',
              }}
            />
            <button type="submit" disabled={sending || !newMsg.trim()}
              className="btn btn-primary flex-shrink-0"
              style={{ padding: '11px 16px', fontSize: 12, cursor: sending || !newMsg.trim() ? 'not-allowed' : 'pointer' }}>
              {sending
                ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2, display: 'block' }} />
                : <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" style={{ display: 'block' }}><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
              }
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
