// MZAZI AI — retrieval over the site's own content.
//
// site-site-knowledge.js is produced by scripts/build-ai-knowledge.mjs (a crawl of
// every page in the sitemap, stripped to text and chunked). Here it is indexed
// once per cold start with a small BM25 and queried with the visitor's words,
// so the assistant answers from what the website actually says instead of
// whatever the model half-remembers.
//
// Nothing in this file talks to the network or the database.

import knowledge from './site-knowledge.js';

const CHUNKS = knowledge.chunks || [];

const STOP = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'so', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'with',
  'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'do', 'does', 'did', 'done', 'have',
  'has', 'had', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'she', 'it', 'its', 'they', 'them', 'their',
  'this', 'that', 'these', 'those', 'there', 'here', 'what', 'which', 'who', 'whom', 'how', 'when', 'where',
  'why', 'can', 'could', 'should', 'would', 'will', 'shall', 'may', 'might', 'must', 'about', 'into', 'over',
  'after', 'before', 'up', 'out', 'off', 'not', 'no', 'yes', 'please', 'tell', 'know', 'want', 'need', 'get',
  'got', 'just', 'also', 'any', 'some', 'more', 'most', 'very', 'too', 'than', 'too', 'only', 'own', 'same',
]);

function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
  return w;
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9+\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length >= 2 && !STOP.has(w))
    .map(stem);
}

function buildIndex() {
  const docs = CHUNKS.map((c) => {
    // The heading and page title describe what the chunk is about, so they are
    // weighted by repeating them in the bag of words.
    const field = `${c.t || ''} ${c.t || ''} ${c.h || ''} ${c.h || ''} ${c.u || ''} ${c.x}`;
    const tokens = tokenize(field);
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    return { c, tf, len: tokens.length };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avgLen = docs.reduce((n, d) => n + d.len, 0) / (docs.length || 1);
  return { docs, df, avgLen };
}

let index = null;
const getIndex = () => (index || (index = buildIndex()));

// BM25 (k1 = 1.2, b = 0.75) over the chunk bag of words.
export function retrieve(query, { limit = 5, maxChars = 4200, minScore = 0.6 } = {}) {
  const qTokens = [...new Set(tokenize(query))];
  if (!qTokens.length || !CHUNKS.length) return [];
  const { docs, df, avgLen } = getIndex();
  const N = docs.length;
  const k1 = 1.2;
  const b = 0.75;

  const scored = [];
  for (const d of docs) {
    let score = 0;
    for (const q of qTokens) {
      const f = d.tf.get(q);
      if (!f) continue;
      const n = df.get(q) || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (d.len / avgLen))));
    }
    if (score >= minScore) scored.push({ score, c: d.c });
  }
  scored.sort((a, b2) => b2.score - a.score);

  // A page can only contribute two chunks, so one long page cannot fill the
  // whole context and bury the answer that lives on another page.
  const perPage = new Map();
  const picked = [];
  let used = 0;
  for (const { c } of scored) {
    const n = perPage.get(c.u) || 0;
    if (n >= 2) continue;
    if (used + c.x.length > maxChars && picked.length) break;
    picked.push(c);
    perPage.set(c.u, n + 1);
    used += c.x.length;
    if (picked.length >= limit) break;
  }
  return picked;
}

export function formatChunks(chunks) {
  if (!chunks?.length) return '';
  return chunks
    .map((c, i) => `[${i + 1}] ${c.t || ''} — ${c.u}${c.h ? ` — ${c.h}` : ''}\n${c.x}`)
    .join('\n\n');
}

export const knowledgeMeta = {
  pages: knowledge.pages || [],
  generatedAt: knowledge.generatedAt,
  chunkCount: CHUNKS.length,
};
