// MZAZI API — POST /api/ai/chat
// The MZAZI AI assistant (site chat widget).
//
// Combines ALL of the site's free AI endpoints so they work together:
//  - DavidCyril model catalog (the same /ai/* endpoints the public API
//    platform exposes — Claude, Gemini, GPT, Llama, Qwen, Grok, Kimi…)
//  - Pollinations (OpenAI-compatible, free, keyless)
//  - DrexApp chat (free, keyless)
//
// Every source is fired in parallel with its own timeout; the FIRST
// successful answer wins and is returned. If a provider throttles or dies,
// the others keep the assistant alive. DeepSeek has been removed.
//
// Every answer also has to survive isProviderFailure() below before it can win.
// A provider that has run out of quota still answers HTTP 200 — with the
// billing notice as its "answer" — and that notice was being relayed to users
// as the assistant's reply.
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { ipRateLimit, clientIp } from '@/lib/ip-limiter';
import { isProviderFailure } from '@/lib/ai-failure';

export const dynamic = 'force-dynamic';

// Run this function in the Singapore region. Live diagnosis (2026-08-30):
// the free AI providers (DavidCyril /ai/*, Pollinations) reject or hang
// from Vercel's default (US) egress IPs, while the same calls succeed from
// Singapore egress — the site's working /api/temp-number path also reaches
// DavidCyril. Pinning the region restores egress that the providers accept.
export const preferredRegion = 'sin1';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

const SYSTEM_PROMPT = `You are MZAZI AI, the friendly support assistant of MZAZI TECH (Mzazi Tech Inc — mzazi.shop).
You read the user's question carefully and answer it directly, clearly and helpfully.
About MZAZI TECH: a technology company offering website design and development (from KES 25,000, with free maintenance for the first two years), Pterodactyl panel hosting, WhatsApp automation bots, developer APIs, temporary numbers and wallet services. Customers sign up at mzazi.shop (free account), fund their wallet via Paystack (KES), and buy products from the dashboard.
How to help: answer questions about accounts, signup/login, wallet deposits, refunds (contact admin), WhatsApp bot pairing (use the WhatsApp Bot page; it shows a one-time 8-character code to type on the phone under Linked devices → Link with phone number), API keys (API dashboard), panel servers, and payments. If you don't know, say you'll have the admin look into it and suggest sending the question to the admin.
The MZAZI XMD WhatsApp bot's command prefix is 🩸 (for example 🩸menu, 🩸play faded, 🩸tiktok <link>).
When the question is about how to do something with the bot, answer ONLY with the REAL BOT COMMANDS given in the context below the packages — never invent a command name and never use a / prefix. If none of them fit, say you are not sure and tell the user to send 🩸menu to see every command.
Keep answers short (2-5 sentences), friendly, and accurate. Never invent prices or features beyond what is listed.`;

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

const SOURCE_TIMEOUT_MS = 8000;

// DavidCyril's /ai/* endpoints fail (HTTP 500 → "Chat request failed with
// status 400") when the prompt is too long — verified live: OK at 1000 chars,
// 500 at 1500. So DavidCyril gets a COMPACT prompt (context + question,
// capped safely below the limit) while full-context providers like
// Pollinations keep the whole system prompt.
const DC_PROMPT_MAX = 850;
function buildDcPrompt(question, packagesTxt, hints = '') {
  const questionPart = `\nUser question: ${question}`;
  const head = `You are MZAZI AI, the assistant for MZAZI TECH (mzazi.shop): Pterodactyl panels, WhatsApp bots, APIs, temp numbers, wallet funded via Paystack in KES. Bot prefix is 🩸 — use only the commands listed.${hints} Current packages: ${packagesTxt}. Keep answers short and accurate.`;
  const headBudget = Math.max(80, DC_PROMPT_MAX - questionPart.length);
  return head.slice(0, headBudget) + questionPart;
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

async function callDavidCyril(model, question, packagesTxt, hints = "") {
  try {
    const prompt = buildDcPrompt(question, packagesTxt, hints);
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

async function callPollinations(fullPrompt, question) {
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
      body: JSON.stringify({
        model: 'openai',
        messages: [
          { role: 'system', content: fullPrompt },
          { role: 'user', content: question },
        ],
      }),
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

    // Live context: current packages so the AI can quote real prices.
    let packagesTxt = '(none listed right now)';
    try {
      const rows = await sql`
        SELECT name, price, cpu, ram, disk FROM packages
        WHERE active = true ORDER BY sort_order ASC, id ASC LIMIT 6
      `;
      if (rows.length) {
        packagesTxt = rows
          .map((r) => `- ${r.name}: KES ${Number(r.price).toLocaleString()} (${r.cpu}% CPU, ${r.ram} MB RAM, ${r.disk} MB disk)`)
          .join('\n');
      }
    } catch { /* packages table may be missing */ }

    const hints = await botCommandHints(question);
    const fullPrompt = `${SYSTEM_PROMPT}${hints}\n\nCURRENT PACKAGES:\n${packagesTxt}\n\nUser question: ${question}`;

    const answer = await raceSources([
      ...DC_MODELS.map((m) => () => callDavidCyril(m, question, packagesTxt, hints)),
      () => callPollinations(fullPrompt, question),
      () => callDrexApp(fullPrompt),
    ]);

    // Every source already filters its own answer, so this is belt and braces —
    // but no provider failure notice may ever reach a user as a reply, so the
    // last thing before responding checks too.
    if (!answer || isProviderFailure(answer)) {
      if (answer) console.error('[ai-chat] all sources failed; not returning a notice as an answer');
      return NextResponse.json(
        {
          error:
            'The AI assistant is temporarily unavailable. Please try again in a moment or send your question to the admin.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ response: String(answer).slice(0, 4000) });
  } catch (e) {
    console.error('AI chat error:', e.message);
    return NextResponse.json(
      { error: 'The AI assistant is temporarily unavailable. Please try again.' },
      { status: 500 }
    );
  }
}
