// Build the knowledge file the AI support assistant answers from.
//
//   node scripts/build-ai-knowledge.mjs            # crawl www.mzazi.shop
//   SITE=http://localhost:3000 node scripts/...    # crawl a local dev server
//
// Crawls every URL in the site's sitemap, strips the page down to readable
// text, removes the boilerplate that every page shares (header, footer, cookie
// bar), chops the rest into ~900-character chunks tagged with their page and
// nearest heading, and writes lib/ai/site-knowledge.js.
//
// The file is committed so the chat route can import it without any network
// call at request time. Re-run this script whenever the site's copy or prices
// change; the route also pulls live prices from the database on every request,
// so a stale file can never quote a wrong package price.

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../lib/ai/site-knowledge.js');
const SITE = (process.env.SITE || 'https://www.mzazi.shop').replace(/\/$/, '');
const CHUNK_MAX = 900;
const PAGE_MAX = 14000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'", mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', copy: '©', bull: '•', middot: '·', times: '×' };

function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, k) => {
    const key = k.toLowerCase();
    if (ENTITIES[key] !== undefined) return ENTITIES[key];
    if (key.startsWith('#x')) return String.fromCodePoint(parseInt(key.slice(2), 16));
    if (key.startsWith('#')) return String.fromCodePoint(parseInt(key.slice(1), 10));
    return m;
  });
}

function toText(html) {
  let s = html;
  s = s.replace(/<(script|style|noscript|svg|template|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<(nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  // Keep heading boundaries so a chunk can be labelled with its section.
  s = s.replace(/<h([1-4])[^>]*>/gi, '\n\n##H$1## ');
  s = s.replace(/<\/(p|div|li|tr|section|article|h[1-6]|ul|ol|table|blockquote|figcaption)>/gi, '\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<li[^>]*>/gi, '\n- ');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decode(s);
  const lines = s
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter((l) => l.length > 1);
  return lines;
}

const TITLE_RE = /<title>([^<]*)<\/title>/i;

async function crawl(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'MzaziKnowledgeBot/1.0 (+https://www.mzazi.shop)', Accept: 'text/html' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const title = decode((html.match(TITLE_RE) || [, ''])[1]).split('·')[0].trim();
  return { title, lines: toText(html) };
}

async function sitemapUrls() {
  try {
    const res = await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(20000) });
    const xml = await res.text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => u.startsWith(SITE));
    if (urls.length) return urls;
  } catch { /* fall through to the built-in list */ }
  return ['', '/services', '/websites', '/products', '/vps', '/whatsapp-bot', '/subscription', '/api', '/api/docs', '/about', '/company', '/contact', '/help', '/terms', '/privacy', '/data', '/temp-number', '/temp-mail', '/download', '/download-center', '/testimonials', '/wallpapers', '/ludo']
    .map((p) => `${SITE}${p}` || SITE);
}

// A line that shows up on most pages is chrome, not content.
function boilerplate(pages) {
  const counts = new Map();
  for (const p of pages) {
    const seen = new Set(p.lines.map((l) => l.slice(0, 80)));
    for (const l of seen) counts.set(l, (counts.get(l) || 0) + 1);
  }
  const threshold = Math.max(3, Math.floor(pages.length * 0.5));
  return new Set([...counts.entries()].filter(([, n]) => n >= threshold).map(([l]) => l));
}

function chunk(page) {
  const out = [];
  let heading = '';
  let buf = [];
  let len = 0;

  const flush = () => {
    if (!buf.length) return;
    const text = buf.join('\n').trim();
    if (text.length > 25) out.push({ heading, text });
    buf = [];
    len = 0;
  };

  for (const raw of page.lines) {
    const m = raw.match(/^##H[1-4]##\s*(.*)$/);
    if (m) {
      flush();
      const h = m[1].trim();
      if (h && h.length < 120) heading = h;
      continue;
    }
    const line = raw.replace(/^##H[1-4]##\s*/, '');
    if (len && len + line.length > CHUNK_MAX) flush();
    buf.push(line);
    len += line.length + 1;
    if (len >= CHUNK_MAX) flush();
  }
  flush();
  return out;
}

async function main() {
  let urls = await sitemapUrls();
  urls = [...new Set(urls)];
  const pages = [];
  for (const url of urls) {
    try {
      const page = await crawl(url);
      pages.push({ url: url.replace(SITE, '') || '/', ...page });
      process.stdout.write(`  ok  ${url.replace(SITE, '') || '/'} (${page.lines.length} lines)\n`);
    } catch (e) {
      process.stdout.write(`  skip ${url.replace(SITE, '') || '/'} — ${e.message}\n`);
    }
  }
  if (!pages.length) throw new Error('Nothing could be crawled — is the site reachable?');

  const base = boilerplate(pages);
  const chunks = [];
  for (const page of pages) {
    const lines = page.lines.filter((l) => !base.has(l.slice(0, 80)));
    const parts = chunk({ ...page, lines });
    for (const part of parts) {
      chunks.push({ url: page.url, title: page.title, heading: part.heading, text: part.text, page: 0 });
    }
  }

  // Pages such as /api are enormous; keep the top of the page, plus any chunk
  // that mentions prices or a product name, so no page crowds out the rest.
  const byUrl = new Map();
  for (const c of chunks) {
    if (!byUrl.has(c.url)) byUrl.set(c.url, []);
    byUrl.get(c.url).push(c);
  }
  const kept = [];
  for (const [url, list] of byUrl) {
    const budget = url === '/api' ? 14000 : PAGE_MAX;
    let used = 0;
    for (const c of list) {
      if (used + c.text.length > budget && used > 600) continue;
      kept.push(c);
      used += c.text.length;
    }
  }

  const doc = {
    generatedAt: new Date().toISOString(),
    source: SITE,
    pages: pages.map((p) => p.url),
    chunks: kept.map((c) => ({ u: c.url, t: c.title, h: c.heading, x: c.text })),
  };
  await mkdir(dirname(OUT), { recursive: true });
  // Written as an ES module, not raw JSON: the same file then imports cleanly
  // in Next's bundler and in a plain `node` script (for tests).
  const body = `// GENERATED by scripts/build-ai-knowledge.mjs — do not edit by hand.\n// Source: ${SITE} — crawled ${doc.generatedAt}\nexport default ${JSON.stringify(doc)};\n`;
  await writeFile(OUT, body);
  const kb = (Buffer.byteLength(body) / 1024).toFixed(0);
  console.log(`\nWrote ${OUT}\n  pages: ${pages.length}  chunks: ${doc.chunks.length}  size: ${kb} KB`);
}

main().catch((e) => { console.error(e); process.exit(1); });
