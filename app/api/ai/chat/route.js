// MZAZI API — POST /api/ai/chat
// The MZAZI AI assistant behind the site chat widget (replaces Tawk.to).
//
// It answers from the website's own content: lib/ai/site-knowledge.js is a
// crawl of every page (scripts/build-ai-knowledge.mjs), searched with BM25 for
// the visitor's words, plus a live price list read from the database on every
// request and the real WhatsApp-bot command registry. The model is told to
// answer from that context and to hand over to a human when it is not there.
//
// Providers, all fired in parallel with their own timeout — the FIRST
// successful answer wins, so one dead or throttled provider never takes the
// widget down:
//  1. Any keyed OpenAI-compatible provider configured in the environment
//     (OPENAI_API_KEY, OPENROUTER_API_KEY, GROQ_API_KEY, DEEPSEEK_API_KEY,
//     GEMINI_API_KEY, or the generic AI_CHAT_* trio). When one of these is set
//     it is the preferred source: paid, fast, and reliable.
//  2. DavidCyril model catalog (the same /ai/* endpoints the public API
//     platform exposes — Claude, Gemini, GPT, Llama, Qwen, Grok, Kimi…)
//  3. Pollinations (OpenAI-compatible, free, keyless)
//  4. DrexApp chat (free, keyless)
//
// Every answer also has to survive isProviderFailure() below before it can win.
// A provider that has run out of quota still answers HTTP 200 — with the
// billing notice as its "answer" — and that notice was being relayed to users
// as the assistant's reply.
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { ipRateLimit, clientIp } from '@/lib/ip-limiter';
import { isProviderFailure } from '@/lib/ai-failure';
import { retrieve, formatChunks } from '@/lib/ai/knowledge';
import { PLANS } from '@/lib/pairApi';

export const dynamic = 'force-dynamic';

// Run this function in the Singapore region. Live diagnosis (2026-08-30):
// the free AI providers (DavidCyril /ai/*, Pollinations) reject or hang
// from Vercel's default (US) egress IPs, while the same calls succeed from
// Singapore egress — the site's working /api/temp-number path also reaches
// DavidCyril. Pinning the region restores egress that the providers accept.
export const preferredRegion = 'sin1';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

// The one place the human hand-off lives. Used in the prompt and in the
// widget's fallback card, so both always agree.
const SUPPORT_WHATSAPP = '+254 743 177 847';
const SUPPORT_EMAIL = 'mzazitechinc@gmail.com';

const SYSTEM_PROMPT = `You are MZAZI AI, the live support assistant on the MZAZI TECH website (Mzazi Tech Inc — mzazi.shop, Nairobi, Kenya, since 2024).
You answer visitors directly, warmly and in 2-5 short sentences. You are chatting on the website itself, so you know every page.

WHAT YOU SELL (short version — the CONTEXT below is the source of truth):
• Panel hosting (Pterodactyl) from KES 100/mo — game servers, bots, apps; a small testing package is available.
• KVM VPS servers (root access, NVMe) — priced per configuration, ordered from the VPS page.
• WhatsApp bots: MZAZI XMD and QUARTZ XD — plans for 5, 10, 20 or unlimited devices, KES 100–250 per 30 days; the free plan covers 1 number.
• Developer API (MZAZI API): 263 endpoints, one key, free daily tier, paid tiers with higher limits.
• Website design & development from KES 25,000, built to order, you own the site, 24 months of free maintenance.
• Other services on the site: data bundles, temporary numbers, temp mail, bot files, wallpapers, the Android app.
Customers create a free account at mzazi.shop, fund a wallet with Paystack (M-PESA, card — amounts in KES), and buy from the dashboard/wallet.

RULES:
1. Answer ONLY from the CONTEXT (live prices, website pages, bot commands) and the conversation. Never invent a price, a feature, an endpoint, a command, a delivery time or a promise the pages do not make. If the context does not contain the answer, say so plainly and point the visitor to WhatsApp ${SUPPORT_WHATSAPP} or ${SUPPORT_EMAIL} — do not guess.
2. The MZAZI XMD bot's command prefix is 🩸 (e.g. 🩸menu, 🩸play faded, 🩸tiktok <link>). Never use "/" for bot commands. Only name commands that appear in the bot-command list below; if none fit, tell them to send 🩸menu to see every command.
3. Quote prices exactly as the CONTEXT gives them, in KES. If a live price list below exists, it overrides any older price in the page text.
4. When it helps, mention the page where the visitor can do it, using a real path from the page context or source URLs (for example /websites, /products, /vps, /whatsapp-bot) — never invent a path, and keep it natural rather than a list of links.
5. Refunds, disputes, custom work and anything about a specific account's balance or private data: explain what the pages say if they do, then hand over to the human team on WhatsApp ${SUPPORT_WHATSAPP} (Mon–Fri 8:00–17:30, Sat 8:00–13:00 EAT) or ${SUPPORT_EMAIL}.
6. Write in the visitor's language (English or Swahili). Be concise, plain-spoken and human — no markdown headings, no numbered essays. Short paragraphs or a few dashes are fine.`;

// ── Live facts, straight from the database ──────────────────────────────────
// The knowledge file is a crawl and can age; anything with a price is read
// live here so the assistant can never quote a price that is no longer sold.
const kes = (n) => `KES ${Number(n).toLocaleString('en-KE')}`;

async function liveFacts() {
  const lines = [];

  try {
    const rows = await sql`
      SELECT name, price, cpu, ram, disk, description, category, discount_percent
      FROM packages WHERE active = true ORDER BY sort_order ASC, id ASC
    `;
    if (rows.length) {
      lines.push('PANEL HOSTING PACKAGES (Pterodactyl, live prices, per month):');
      for (const r of rows) {
        const off = Number(r.discount_percent) > 0 ? ` (${r.discount_percent}% off)` : '';
        const specs = [r.ram ? `${r.ram} MB RAM` : null, r.cpu ? `${r.cpu}% CPU` : null, r.disk ? `${r.disk} MB disk` : null].filter(Boolean).join(', ');
        lines.push(`- ${r.name}${r.category === 'game' ? ' (game)' : ''}: ${kes(r.price)}${off}${specs ? ` — ${specs}` : ''}${r.description ? ` — ${String(r.description).slice(0, 110)}` : ''}`);
      }
    }
  } catch { /* packages table may be missing */ }

  try {
    const rows = await sql`
      SELECT name, price, cpu, ram, disk, bandwidth, location
      FROM vps_packages WHERE active IS NOT FALSE ORDER BY price ASC LIMIT 8
    `;
    if (rows.length) {
      lines.push('\nVPS SERVERS (live):');
      for (const r of rows) {
        lines.push(`- ${r.name}: ${kes(r.price)}${r.price ? '' : ' (price on request)'} — ${[r.ram, r.cpu, r.disk, r.bandwidth].filter(Boolean).join(', ')}${r.location ? `, ${r.location}` : ''}`);
      }
    }
  } catch { /* vps_packages may be missing */ }

  lines.push('\nWHATSAPP BOT PLANS (30 days, paid from the wallet):');
  for (const p of Object.values(PLANS)) {
    lines.push(`- ${p.name}: ${kes(p.priceKsh)} / ${p.days} days — up to ${p.maxDevices === 999 ? 'unlimited' : p.maxDevices} device${p.maxDevices === 1 ? '' : 's'}`);
  }

  try {
    const rows = await sql`
      SELECT name, variant, version, price FROM bot_files WHERE active = true ORDER BY created_at DESC LIMIT 8
    `;
    if (rows.length) {
      lines.push('\nBOT FILES (downloadable from the site):');
      for (const r of rows) lines.push(`- ${r.name}${r.variant ? ` (${r.variant})` : ''}${r.version ? ` v${r.version}` : ''}: ${Number(r.price) > 0 ? kes(r.price) : 'Free'}`);
    }
  } catch { /* bot_files may be missing */ }

  lines.push('\nCONTACT: WhatsApp/SMS ' + SUPPORT_WHATSAPP + ' · calls & SMS +254 741 388 986 · email ' + SUPPORT_EMAIL + ' · WhatsApp chat button at the bottom of every page.');

  return lines.join('\n');
}

// ── DavidCyril — free AI chat models from the site's API registry ───────────
// Same request/response contract as the public API platform:
//   GET {base}/ai/{model}?prompt=… → { success, data: "…" }
// DeepSeek models are intentionally NOT included.
//
// NOTE: the base URL is hardcoded exactly like the working /api/temp-number
// route — do NOT read DAVIDCYRIL_API_URL here. That env var may point to a
// dead/alternate host in production, and temp-number proves
// https://apis.davidcyril.name.ng works from Vercel.
const DC_BASE = 'https://apis.davidcyril.name.ng';
// NOTE: no apikey is sent on the chat route's calls — DavidCyril's /ai/*
// endpoints are free and ignore the param entirely (verified 2026-08-30),
// and an env-configured key only adds a failure mode.
const DC_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36';

const DC_MODELS = [
  'gpt-4o-mini',
  'gemini-3.1-flash-lite',
  'gpt-5.1-instant',
  'claude-haiku-4.5',
  'gpt-5.3-chat',
  'gemini-3.1-pro',
  'llama-4-maverick',
  'qwen3-max',
  'grok-4.1-fast',
  'kimi-k2.6',
  'claude-sonnet-4.6',
  'claude-fable-5',
];

const SOURCE_TIMEOUT_MS = 12000;

// DavidCyril's /ai/* endpoints fail (HTTP 500 → "Chat request failed with
// status 400") when the prompt is too long — verified live: OK at 1000 chars,
// 500 at 1500. So DavidCyril gets a COMPACT prompt (context + question,
// capped safely below the limit) while full-context providers keep the whole
// system prompt.
const DC_PROMPT_MAX = 850;

// ── Keyed OpenAI-compatible providers ───────────────────────────────────────
// Optional. Set ANY of these in Vercel → Settings → Environment Variables and
// it is raced ahead of the free sources (it is paid, so it normally wins):
//   AI_CHAT_API_KEY + AI_CHAT_BASE_URL + AI_CHAT_MODEL   (generic, highest priority)
//   OPENAI_API_KEY     [OPENAI_BASE_URL]  [OPENAI_MODEL]
//   OPENROUTER_API_KEY [OPENROUTER_MODEL]
//   GROQ_API_KEY       [GROQ_MODEL]
//   DEEPSEEK_API_KEY   [DEEPSEEK_MODEL]
//   GEMINI_API_KEY     [GEMINI_MODEL]     (Google's OpenAI-compatible endpoint)
// Base URLs and model names can each be overridden with <NAME>_MODEL.
const KEYED_PROVIDERS = [
  { label: 'AI_CHAT', key: 'AI_CHAT_API_KEY', base: 'AI_CHAT_BASE_URL', model: 'AI_CHAT_MODEL', fallbackModel: 'gpt-4o-mini' },
  { label: 'OpenAI', key: 'OPENAI_API_KEY', base: 'OPENAI_BASE_URL_OVERRIDE', fixedBase: 'https://api.openai.com/v1', model: 'OPENAI_MODEL', fallbackModel: 'gpt-4o-mini' },
  { label: 'OpenRouter', key: 'OPENROUTER_API_KEY', fixedBase: 'https://openrouter.ai/api/v1', model: 'OPENROUTER_MODEL', fallbackModel: 'openai/gpt-4o-mini' },
  { label: 'Groq', key: 'GROQ_API_KEY', fixedBase: 'https://api.groq.com/openai/v1', model: 'GROQ_MODEL', fallbackModel: 'llama-3.3-70b-versatile' },
  { label: 'DeepSeek', key: 'DEEPSEEK_API_KEY', fixedBase: 'https://api.deepseek.com/v1', model: 'DEEPSEEK_MODEL', fallbackModel: 'deepseek-chat' },
  { label: 'Gemini', key: 'GEMINI_API_KEY', fixedBase: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'GEMINI_MODEL', fallbackModel: 'gemini-2.0-flash' },
];

function keyedProviders() {
  const out = [];
  for (const p of KEYED_PROVIDERS) {
    const key = process.env[p.key];
    if (!key) continue;
    const base = (p.base ? process.env[p.base] : p.fixedBase || '').replace(/\/$/, '');
    if (!base) continue;
    out.push({ label: p.label, key, base, model: process.env[p.model] || p.fallbackModel });
  }
  return out;
}

async function callKeyed(p, messages) {
  try {
    const res = await fetch(`${p.base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
      body: JSON.stringify({ model: p.model, messages, temperature: 0.3, max_tokens: 500 }),
      signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`[ai-chat] ${p.label}: HTTP ${res.status}`);
      return null;
    }
    const json = await res.json();
    const answer = acceptAnswer(p.label, json?.choices?.[0]?.message?.content?.trim() || null);
    if (answer) console.error(`[ai-chat] ${p.label} (${p.model}): OK (${answer.length} chars)`);
    return answer;
  } catch (e) {
    console.error(`[ai-chat] ${p.label}: ${e.name === 'TimeoutError' ? 'timeout' : e.message}`);
    return null;
  }
}

function buildDcPrompt(question, compactFacts, hints = '', history = []) {
  const last = history.length ? `\nEarlier: ${history.slice(-2).map((m) => m.content.slice(0, 140)).join(' | ')}` : '';
  const tail = `${last}\nUser question: ${question}`;
  const head = `You are MZAZI AI, support for MZAZI TECH (mzazi.shop): panels, VPS, WhatsApp bots (prefix 🩸), developer API, websites from KES 25,000. Answer only from these facts, 1-3 sentences, never invent prices.${hints}${compactFacts ? ` Facts: ${compactFacts}` : ''} If unsure, say so and share WhatsApp +254 743 177 847.`;
  const headBudget = Math.max(120, DC_PROMPT_MAX - tail.length);
  return head.slice(0, headBudget) + tail;
}

// ── Real bot commands for the question ──────────────────────────────────────
// Without this the assistant answered command questions from memory and made
// commands up ("use /ttdl to download a TikTok") — /ttdl does not exist, the
// real one is 🩸tiktok, and the bot's prefix is 🩸 not /. So the registry
// (bot_commands, profile xmd, same Neon DB the bot syncs from) is searched for
// the question's keywords and the matching rows are fed into the prompt.
const HINT_STOPWORDS = new Set([
  'the', 'and', 'for', 'how', 'what', 'which', 'with', 'that', 'this', 'does', 'from', 'your', 'you',
  'can', 'use', 'using', 'bot', 'command', 'commands', 'mzazi', 'xmd', 'please', 'do', 'to', 'a', 'an',
  'of', 'in', 'on', 'is', 'it', 'me', 'my', 'are', 'was', 'will', 'there', 'their', 'when', 'want',
]);

async function botCommandHints(question) {
  try {
    const tokens = String(question || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !HINT_STOPWORDS.has(w))
      .slice(0, 6);
    if (!tokens.length) return '';
    const pats = tokens.map((t) => `%${t}%`);
    const rows = await sql`
      SELECT name, description FROM bot_commands
      WHERE profile = 'xmd' AND enabled = true
        AND (name ILIKE ANY(${pats}::text[]) OR description ILIKE ANY(${pats}::text[]) OR aliases::text ILIKE ANY(${pats}::text[]))
      ORDER BY (name ILIKE ANY(${pats}::text[])) DESC, (description ILIKE ANY(${pats}::text[])) DESC, name ASC
      LIMIT 10
    `;
    if (!rows.length) return '';
    const lines = rows.map((r) => `- 🩸${r.name}${r.description ? ' — ' + String(r.description).slice(0, 70) : ''}`);
    return `\n\nREAL BOT COMMANDS matching this question (exact names with the 🩸 prefix, never invent one or use /):\n${lines.join('\n')}\nIf none of these fit, say so and tell the user to send 🩸menu for the full list.`;
  } catch (e) {
    console.error('[ai-chat] command hints failed:', e.message);
    return '';
  }
}

function pick(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return null;
}

// Drill into a provider payload to find the text answer. DavidCyril returns
// { success: true, data: "…" } — the answer lives under `data` (verified
// live). Other providers vary, so we walk a known-key list and descend into
// nested objects.
function extractAnswer(payload) {
  if (typeof payload === 'string') return payload.trim() || null;
  if (!payload || typeof payload !== 'object') return null;
  if (payload.success === false) return null;
  const hit = pick(payload, ['data', 'response', 'reply', 'text', 'message', 'answer', 'content', 'output']);
  if (hit === null) return null;
  if (typeof hit === 'string') return hit.trim() || null;
  if (typeof hit === 'object') return extractAnswer(hit);
  return null;
}

// ── Is this an ANSWER, or a provider telling us it failed? ──────────────────
// The detection lives in lib/ai-failure.js so it can be tested against real
// provider output; see the note there for why it is needed and why the patterns
// are narrow.

// Single gate every source's answer passes through, so a failed provider can
// never win the race no matter which call produced it.
function acceptAnswer(label, text) {
  if (!text) return null;
  if (isProviderFailure(text)) {
    console.error(`[ai-chat] ${label}: provider returned a failure notice — discarding`);
    return null;
  }
  return text;
}

async function callDavidCyril(model, question, compactFacts, hints = '', history = []) {
  try {
    const prompt = buildDcPrompt(question, compactFacts, hints, history);
    const qs = new URLSearchParams({ prompt });
    const res = await fetch(`${DC_BASE}/ai/${model}?${qs.toString()}`, {
      signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
      headers: { Accept: 'application/json', 'User-Agent': DC_UA },
      cache: 'no-store',
    });
    if (!res.ok) {
      console.error(`[ai-chat] DC ${model}: HTTP ${res.status}`);
      return null;
    }
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) {
      console.error(`[ai-chat] DC ${model}: non-JSON response`);
      return null;
    }
    const answer = acceptAnswer(`DC ${model}`, extractAnswer(await res.json()));
    if (answer) console.error(`[ai-chat] DC ${model}: OK (${answer.length} chars)`);
    return answer;
  } catch (e) {
    console.error(`[ai-chat] DC ${model}: ${e.name === 'TimeoutError' ? 'timeout' : e.message}`);
    return null;
  }
}

async function callPollinations(messages) {
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Pollinations requires a Referer for server-to-server calls —
        // without it cloud/serverless IPs get 403s.
        Referer: 'https://www.mzazi.shop/',
        'User-Agent': 'Mozilla/5.0 (compatible; MzaziBot/1.0)',
      },
      body: JSON.stringify({ model: 'openai', messages }),
      signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`[ai-chat] Pollinations: HTTP ${res.status}`);
      return null;
    }
    const json = await res.json();
    // A completion reporting zero tokens generated nothing, whatever its content
    // claims — the other tell that this is a notice rather than an answer.
    const totalTokens = json?.usage ? Number(json.usage.total_tokens || 0) : null;
    if (totalTokens === 0) {
      console.error('[ai-chat] Pollinations: 0 tokens generated — discarding');
      return null;
    }
    const answer = acceptAnswer('Pollinations', json?.choices?.[0]?.message?.content || null);
    if (answer) console.error(`[ai-chat] Pollinations: OK (${answer.length} chars)`);
    return answer;
  } catch (e) {
    console.error(`[ai-chat] Pollinations: ${e.name === 'TimeoutError' ? 'timeout' : e.message}`);
    return null;
  }
}

async function callDrexApp(fullPrompt) {
  try {
    const q = encodeURIComponent(fullPrompt);
    const res = await fetch(`https://api.drexapp.space/ai/chat?q=${q}`, {
      signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`[ai-chat] DrexApp: HTTP ${res.status}`);
      return null;
    }
    const json = await res.json();
    const raw = pick(json, ['result', 'response', 'message']);
    const answer = acceptAnswer('DrexApp', raw ? String(raw).trim() : null);
    if (answer) console.error(`[ai-chat] DrexApp: OK`);
    return answer;
  } catch (e) {
    console.error(`[ai-chat] DrexApp: ${e.name === 'TimeoutError' ? 'timeout' : e.message}`);
    return null;
  }
}

// ── Parallel race: first successful answer wins ─────────────────────────────
function raceSources(sources) {
  return new Promise((resolve) => {
    let settled = false;
    let pending = sources.length;
    const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    for (const run of sources) {
      run()
        .then((r) => { if (r) done(r); })
        .catch(() => {})
        .finally(() => { pending -= 1; if (pending === 0 && !settled) done(null); });
    }
  });
}

// Keep the last few turns only: enough for "and how much is that?" to resolve,
// small enough that the prompt stays cheap and inside every provider's limit.
function cleanHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 900) }));
}

export async function POST(request) {
  try {
    // Throttle anonymous AI traffic (per warm instance).
    const limit = ipRateLimit(clientIp(request), { max: 20, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        { status: 429 }
      );
    }

    let body;
    try { body = await request.json(); } catch { body = {}; }
    const question = String(body.question || '').trim().slice(0, 2000);
    if (!question) {
      return NextResponse.json({ error: 'Please ask a question first.' }, { status: 400 });
    }
    const history = cleanHistory(body.history);

    // Live context: current prices so the AI can quote real ones.
    const facts = await liveFacts();

    // The website's own words: the pages that match this question.
    const searchText = history.length ? `${question} ${history.slice(-2).map((m) => m.content).join(' ')}` : question;
    const chunks = retrieve(searchText, { limit: 5, maxChars: 4200 });
    const knowledgeTxt = formatChunks(chunks);
    const hints = await botCommandHints(question);

    const fullSystem = [
      SYSTEM_PROMPT,
      `LIVE PRICE LIST AND CONTACT (read from the database at ${new Date().toISOString()}):\n${facts}`,
      knowledgeTxt ? `PAGES FROM THIS WEBSITE THAT MATCH THE QUESTION:\n${knowledgeTxt}` : '',
      hints,
    ].filter(Boolean).join('\n\n---\n\n');

    const messages = [
      { role: 'system', content: fullSystem },
      ...history,
      { role: 'user', content: question },
    ];

    // What the compact (850-char) DavidCyril prompt can carry: the first price
    // lines plus the best-matching page, trimmed by buildDcPrompt.
    const compactFacts = facts.split('\n').filter((l) => l.startsWith('- ')).slice(0, 5).join(' ');
    const compactHints = hints ? hints.replace(/\s+/g, ' ').slice(0, 200) : '';

    const asKeyed = keyedProviders().map((p) => () => callKeyed(p, messages));
    const asDc = (models) => models.map((m) => () => callDavidCyril(m, question, compactFacts, compactHints, history));

    // Only a handful of DavidCyril models per question: the endpoint is free
    // and rate-limits per minute, so firing all twelve on every message made
    // the SECOND question from the same visitor fail. Five is enough to race
    // and leaves headroom for follow-ups.
    const DC_FIRST = DC_MODELS.slice(0, 5);

    let answer = await raceSources([
      ...asKeyed,
      ...asDc(DC_FIRST),
      () => callPollinations(messages),
      () => callDrexApp(`${fullSystem}\n\nUser question: ${question}`),
    ]);

    // The free providers throttle when one visitor asks several questions in a
    // row, and 12 model calls per question adds up quickly. If the first pass
    // comes back empty, wait out the short window and try once more with a
    // smaller fan-out: a second chance is better than an error card on a
    // follow-up question.
    if (!answer || isProviderFailure(answer)) {
      await new Promise((r) => setTimeout(r, 1400 + Math.floor(Math.random() * 600)));
      answer = await raceSources([...asKeyed, ...asDc(DC_MODELS.slice(5, 8)), () => callPollinations(messages)]);
    }

    // Every source already filters its own answer, so this is belt and braces —
    // but no provider failure notice may ever reach a user as a reply, so the
    // last thing before responding checks too.
    if (!answer || isProviderFailure(answer)) {
      if (answer) console.error('[ai-chat] all sources failed; not returning a notice as an answer');
      return NextResponse.json(
        {
          error:
            'The AI assistant is temporarily unavailable. Please try again in a moment or send your question to the admin.',
          support: { whatsapp: SUPPORT_WHATSAPP, email: SUPPORT_EMAIL },
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      response: String(answer).slice(0, 4000),
      // The pages this answer drew on, so the widget can offer a link to them.
      sources: [...new Map(chunks.map((c) => [c.u, { url: c.u, title: c.t || c.u }])).values()].slice(0, 3),
    });
  } catch (e) {
    console.error('AI chat error:', e.message);
    return NextResponse.json(
      { error: 'The AI assistant is temporarily unavailable. Please try again.' },
      { status: 500 }
    );
  }
}
