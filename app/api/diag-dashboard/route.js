// MZAZI API — GET /api/diag-dashboard
// Temporary diagnostic. Reports only step names, booleans and error messages —
// never emails, names, balances or any row content. Remove after diagnosis.
//
//   no cookie  -> probes the most recently created account
//   cookie     -> probes the signed-in account
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { neon } from '@neondatabase/serverless';
import { getViewer } from '@/lib/dashboard/session';
import { getBot, getNotifications, getOverview } from '@/lib/dashboard/data';
import { loadAvatar } from '@/lib/avatar';

export const dynamic = 'force-dynamic';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

export async function GET() {
  const steps = [];
  const run = async (name, fn) => {
    try {
      const value = await fn();
      steps.push({ step: name, ok: true });
      return value;
    } catch (e) {
      steps.push({ step: name, ok: false, error: String(e && e.message ? e.message : e).slice(0, 300) });
      return undefined;
    }
  };

  const store = await cookies();
  const token = store.get('token');
  let userId = null;

  if (token?.value) {
    const decoded = await run('jwt.verify', async () => jwt.verify(token.value, process.env.JWT_SECRET));
    userId = decoded?.userId || null;
  }

  if (!userId) {
    userId = await run('users:latest-id', async () => {
      const r = await sql`SELECT id FROM users ORDER BY id DESC LIMIT 1`;
      return r[0] ? Number(r[0].id) : null;
    });
  }

  steps.push({ step: 'user-id-resolved', ok: Boolean(userId) });
  if (!userId) return NextResponse.json({ steps });

  await run('users:select-*', async () => {
    const r = await sql`SELECT * FROM users WHERE id = ${Number(userId)} LIMIT 1`;
    return r.length;
  });

  const cols = await run('users:role+status', async () =>
    sql`SELECT id, role, status FROM users WHERE id = ${Number(userId)} LIMIT 1`);
  steps.push({ step: 'users:role+status-present', ok: Array.isArray(cols) });

  await run('wallet:row', async () =>
    sql`SELECT user_id FROM wallet WHERE user_id = ${Number(userId)} LIMIT 1`);
  await run('loadAvatar', async () => loadAvatar(Number(userId)));

  await run('getViewer()', async () => getViewer());
  await run('getBot()', async () => getBot(Number(userId)));
  await run('getNotifications()', async () => getNotifications(Number(userId)));
  await run('getOverview()', async () => getOverview(Number(userId)));

  return NextResponse.json({ steps });
}
