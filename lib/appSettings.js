// MZAZI — payment credentials, resolved the same way everywhere.
// SERVER ONLY.
//
// Resolution order is `settings` table (admin panel) → environment. That order
// is the point: a key pasted into /admin/settings must take effect within a
// minute without a redeploy, while a deployment that never touched the panel
// keeps working off its env vars. Every payment module asks THIS function, so
// there is one answer to "where do keys come from" instead of three.
//
// A 60-second cache mirrors lib/daraja/config.js. Payment calls are not in a
// tight loop, and 60s is short enough that a changed key feels immediate.
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

let cache = { at: 0, map: {} };

async function load() {
  if (Date.now() - cache.at < 60_000 && Object.keys(cache.map).length) return cache.map;
  let rows = [];
  try {
    rows = await sql`SELECT key, value FROM settings WHERE key LIKE 'paystack%' OR key LIKE 'intasend%'`;
  } catch {
    // A database hiccup must not take the payment page down: fall through to
    // the environment, which is what the deployment had before the panel.
    rows = [];
  }
  const map = Object.fromEntries(rows.map((r) => [r.key, String(r.value ?? '').trim()]));
  cache = { at: Date.now(), map };
  return map;
}

/** Force the next read to hit the database (used after a save). */
export function bustAppSettingsCache() {
  cache = { at: 0, map: {} };
}

/**
 * settings table first, environment second.
 * @param {string} dbKey  key as stored by the admin panel, e.g. 'paystack_secret_key'
 * @param {string} envName  environment variable fallback, e.g. 'PAYSTACK_SECRET_KEY'
 */
export async function setting(dbKey, envName) {
  const map = await load();
  return (map[dbKey] || process.env[envName] || '').trim();
}

export async function settingReady(dbKey, envName) {
  return Boolean(await setting(dbKey, envName));
}
