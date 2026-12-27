'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Icons } from '@/components/ui';

// MZAZI TECH — live AI support chat (replaces the Tawk.to widget).
//
// A thin client over POST /api/ai/chat, which answers from the site's own
// content (lib/ai/site-knowledge.js) plus live prices. The thread lives in
// sessionStorage so it survives navigation and reloads within the tab, and the
// last few turns are sent back with every question so follow-ups ("how much is
// that?") resolve. When the AI cannot answer — or the service is down — the
// visitor is handed to a human on WhatsApp instead of being left at a dead end.
//
// Hidden on the auth screens, the community feed, pairing pages and the admin
// portal, where a floating bubble would be in the way.

const HIDDEN = ['/login', '/signup', '/forgot-password', '/community', '/pair', '/admin'];
const STORE_KEY = 'mzazi-ai-chat-v1';
const HISTORY_TURNS = 8;
const WHATSAPP = 'https://wa.me/254743177847';
const WHATSAPP_LABEL = '+254 743 177 847';

const SUGGESTIONS = [
  'How much is a VPS?',
  'How do I pair my WhatsApp number?',
  'What does a website cost?',
  'Is the API free?',
];

const GREETING = {
  id: 'greeting',
  role: 'assistant',
  content: "Hi 👋 I'm MZAZI AI. Ask me about panels, VPS, WhatsApp bots, the API or websites — I know every page on this site.",
  sources: [],
};

const timeOf = (ts) => {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

// Very small inline formatter: **bold**, `code`, [text](url) and bare links.
function inline(text) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|\/)[^)]+\)|(?:https?:\/\/|wa\.me\/)[^\s)]+)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) {
      out.push(<strong key={`${m.index}-b`}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('`')) {
      out.push(<code key={`${m.index}-c`} className="chat-code">{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith('[')) {
      const [, label, url] = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/) || [];
      const href = url && url.startsWith('/') ? url : url;
      out.push(url?.startsWith('/')
        ? <Link key={`${m.index}-l`} href={href} className="chat-link">{label}</Link>
        : <a key={`${m.index}-l`} href={href} target="_blank" rel="noopener noreferrer" className="chat-link">{label}</a>);
    } else {
      const href = tok.startsWith('http') ? tok : `https://${tok}`;
      out.push(<a key={`${m.index}-u`} href={href} target="_blank" rel="noopener noreferrer" className="chat-link">{tok}</a>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Block level: paragraphs, dash bullets and 1) numbered lines.
function Rich({ text }) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let list = null;
  const flush = () => { if (list) { blocks.push(list); list = null; } };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const kind = bullet ? 'ul' : 'ol';
      if (!list || list.kind !== kind) { flush(); list = { kind, items: [] }; }
      list.items.push((bullet || numbered)[1]);
    } else {
      flush();
      blocks.push({ kind: 'p', text: line.replace(/^#{1,6}\s*/, '') });
    }
  }
  flush();

  return blocks.map((b, i) => {
    if (b.kind === 'ul') return <ul key={i} className="chat-list">{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>;
    if (b.kind === 'ol') return <ol key={i} className="chat-list is-ol">{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ol>;
    return <p key={i}>{inline(b.text)}</p>;
  });
}

export default function AiChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unread, setUnread] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const scrollDown = useCallback(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  // Restore this tab's thread once.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null');
      if (Array.isArray(saved?.messages) && saved.messages.length) setMessages(saved.messages);
    } catch { /* private mode or corrupt value — start fresh */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ messages: messages.slice(-30) }));
    } catch { /* storage full or blocked — the chat still works */ }
  }, [messages, hydrated]);

  useEffect(() => { if (open) scrollDown(); }, [messages, open, busy, scrollDown]);
  useEffect(() => { if (open) { inputRef.current?.focus(); setUnread(false); } }, [open]);

  const visible = !HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const ask = useCallback(async (text) => {
    const question = String(text || '').trim().slice(0, 1200);
    if (!question || busy) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: question, ts: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setBusy(true);
    setError('');
    scrollDown();

    // Everything before this question, minus the greeting, as conversation
    // context — the route trims to the last few turns itself.
    const history = messages
      .filter((m) => m.id !== 'greeting' && !m.pending)
      .slice(-HISTORY_TURNS)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const send = () => fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question, history }),
      }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

      let res = await send();
      // The route answers 502 when every free AI provider is throttling — this
      // happens if a visitor asks several things within a few seconds. The
      // window is short, so wait it out once, quietly, while the typing dots
      // stay up, instead of showing an error for a question that is about to
      // work.
      if (!res.ok && res.status === 502) {
        await new Promise((r) => setTimeout(r, 4500));
        res = await send();
      }
      const data = res.data;
      if (!res.ok) throw new Error(data.error || 'The assistant could not answer just now.');

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: data.response, sources: data.sources || [], ts: Date.now() },
      ]);
      if (!open) setUnread(true);
    } catch (e) {
      setError(e.message || 'Connection problem. Please try again.');
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: `I couldn't reach the assistant just now. Tap to retry, or message the team directly on WhatsApp ${WHATSAPP_LABEL}.`,
          failed: true,
          retry: question,
          ts: Date.now(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  }, [busy, messages, open, scrollDown]);

  const reset = () => {
    setMessages([]);
    setDraft('');
    setError('');
    try { sessionStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
    inputRef.current?.focus();
  };

  if (!visible) return null;

  const thread = messages.length ? messages : [GREETING];

  return (
    <>
      <button
        type="button"
        className={`chat-fab ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close MZAZI AI chat' : 'Ask MZAZI AI'}
        aria-expanded={open}
      >
        {open ? <Icons.X size={18} /> : <Icons.Sparkles size={19} />}
        {!open && <span className={`chat-fab-dot ${unread ? 'is-unread' : ''}`} aria-hidden="true" />}
      </button>

      {open && (
        <section className="chat-panel" role="dialog" aria-label="MZAZI AI support chat">
          <header className="chat-head">
            <span className="chat-avatar">AI</span>
            <div style={{ minWidth: 0 }}>
              <p className="chat-title">MZAZI AI</p>
              <p className="chat-sub"><span className="dot-live" /> Live AI · answers from this website</p>
            </div>
            {messages.length > 0 && (
              <button type="button" className="chat-icon-btn" onClick={reset} aria-label="Start a new chat" title="New chat">
                <Icons.Refresh size={14} />
              </button>
            )}
            <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="Close">
              <Icons.X size={14} />
            </button>
          </header>

          <div className="chat-body" ref={listRef} aria-live="polite">
            {thread.map((m) => (
              <div key={m.id} className={`chat-row ${m.role === 'user' ? 'is-me' : ''}`}>
                <div className={`chat-bubble ${m.failed ? 'is-failed' : ''}`}>
                  {m.role === 'user' ? <p>{m.content}</p> : <Rich text={m.content} />}
                  {m.sources?.length > 0 && (
                    <span className="chat-sources">
                      {m.sources.map((s) => (
                        <Link key={s.url} href={s.url} className="chat-source" onClick={() => setOpen(false)}>
                          {s.title || s.url} <Icons.ArrowUpRight size={10} />
                        </Link>
                      ))}
                    </span>
                  )}
                  {m.failed && m.retry && (
                    <button type="button" className="chat-retry" onClick={() => ask(m.retry)}>
                      Try again
                    </button>
                  )}
                  {!m.failed && <span className="chat-meta">{timeOf(m.ts)}</span>}
                </div>
              </div>
            ))}

            {messages.length === 0 && (
              <div className="chat-suggest">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="chat-chip" onClick={() => ask(s)} disabled={busy}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {busy && (
              <div className="chat-row">
                <div className="chat-bubble chat-typing" aria-label="MZAZI AI is typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>

          <form className="chat-compose" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              placeholder="Ask about panels, bots, API, websites…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(draft); }
              }}
              maxLength={1200}
              aria-label="Your question"
            />
            <button type="submit" className="chat-send" disabled={!draft.trim() || busy} aria-label="Send">
              <Icons.Send size={15} />
            </button>
          </form>

          {error
            ? <p className="chat-error">{error} <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="chat-link">WhatsApp a human</a></p>
            : <p className="chat-foot">AI can be wrong — for anything binding, <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="chat-link">chat with a human on WhatsApp</a>.</p>}
        </section>
      )}
    </>
  );
}
