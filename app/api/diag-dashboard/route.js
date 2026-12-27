// MZAZI API — GET /api/_diag/dashboard
// Temporary: reports which step of the dashboard render fails. Returns no user
// data, only step names and error messages. Remove once diagnosed.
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
      steps.push({ step: name, ok: false, error: String(e && e.message ? e.message : e) });
      return undefined;
    }
  };

  const store = await cookies();
  const token = store.get('token');
  steps.push({ step: 'cookie:token', ok: Boolean(token?.value) });

  let decoded;
  await run('jwt.verify', async () => { decoded = jwt.verify(token.value, process.env.JWT_SECRET); });
  steps.push({ step: 'jwt.userId', ok: Boolean(decoded?.userId), note: decoded?.userId ? 'present' : 'missing' });

  if (decoded?.userId) {
    await run('users:select *', async () => {
      const r = await sql`SELECT * FROM users WHERE id = ${Number(decoded.userId)} LIMIT 1`;
      return r.length;
    });
    await run('users:role+status columns', async () =>
      sql`SELECT id, firstname, lastname, fullname, email, role, status, created_at FROM users WHERE id = ${Number(decoded.userId)} LIMIT 1`);
    await run('loadAvatar', async () => loadAvatar(Number(decoded.userId)));

    const viewer = await run('getViewer()', async () => getViewer());
    if (viewer) {
      await run('getBot()', async () => getBot(viewer.id));
      await run('getNotifications()', async () => getNotifications(viewer.id));
      await run('getOverview()', async () => getOverview(viewer.id));
    }
  }

  return NextResponse.json({ steps }, { status: 200 });
}
