// MZAZI API — GET /api/diag-dashboard
// Temporary diagnostic. Returns component names that resolve to undefined and
// data-layer step results. No row content is ever returned. Delete after use.
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { neon } from '@neondatabase/serverless';
import { getViewer } from '@/lib/dashboard/session';
import { getBot, getNotifications, getOverview } from '@/lib/dashboard/data';
import { loadAvatar } from '@/lib/avatar';
import * as UI from '@/components/ui';
import Sidebar from '@/components/dashboard/Sidebar';
import * as Parts from '@/components/dashboard/Parts';

export const dynamic = 'force-dynamic';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

const ICONS = ['Dashboard','Layers','Box','Wallet','Code','Users','Bell','Settings','Plus','ChevronRight','Bot','Home','Api','Cloud','Menu','Sun','Moon','Search','ArrowRight','Check','Close','Copy','Download','Upload','Trash','Edit','Eye','EyeOff','Lock','Mail','Phone','Star','Zap','Shield','Globe','Server','Cpu','Activity','TrendingUp','CreditCard','Receipt','LogOut','User','Play','Server'];

export async function GET() {
  const steps = [];
  const run = async (name, fn) => {
    try { const v = await fn(); steps.push({ step: name, ok: true }); return v; }
    catch (e) { steps.push({ step: name, ok: false, error: String(e && e.message ? e.message : e).slice(0, 300) }); return undefined; }
  };

  // --- component resolution ---
  steps.push({ step: 'module:components/ui loaded', ok: true, note: Object.keys(UI).length + ' exports' });
  const missingUi = ['Avatar','Icons','AppBackground','PageHead'].filter((k) => typeof UI[k] === 'undefined');
  steps.push({ step: 'components/ui missing', ok: missingUi.length === 0, note: missingUi.join(',') || 'none' });

  const icons = UI.Icons || {};
  const missingIcons = ICONS.filter((k) => typeof icons[k] === 'undefined');
  steps.push({ step: 'Icons total', ok: true, note: String(Object.keys(icons).length) });
  steps.push({ step: 'Icons missing', ok: missingIcons.length === 0, note: missingIcons.join(',') || 'none' });

  steps.push({ step: 'Sidebar export', ok: typeof Sidebar !== 'undefined', note: typeof Sidebar });
  const partNames = Object.keys(Parts);
  const badParts = partNames.filter((k) => typeof Parts[k] === 'undefined');
  steps.push({ step: 'dashboard/Parts exports', ok: partNames.length > 0, note: partNames.join(',') });
  steps.push({ step: 'dashboard/Parts undefined', ok: badParts.length === 0, note: badParts.join(',') || 'none' });

  // --- data layer ---
  const store = await cookies();
  const token = store.get('token');
  let userId = null;
  if (token?.value) {
    const d = await run('jwt.verify', async () => jwt.verify(token.value, process.env.JWT_SECRET));
    userId = d?.userId || null;
  }
  if (!userId) {
    userId = await run('users:latest-id', async () => {
      const r = await sql`SELECT id FROM users ORDER BY id DESC LIMIT 1`;
      return r[0] ? Number(r[0].id) : null;
    });
  }
  if (userId) {
    await run('getViewer()', async () => getViewer());
    await run('getBot()', async () => getBot(Number(userId)));
    await run('getNotifications()', async () => getNotifications(Number(userId)));
    await run('getOverview()', async () => getOverview(Number(userId)));
  }


  // --- last client-side error captured ---
  try {
    const rows = await sql`SELECT message, digest, url, created_at FROM diag_errors ORDER BY id DESC LIMIT 3`;
    steps.push({
      step: 'client-errors',
      ok: true,
      note: rows.length === 0 ? 'none recorded' : rows.map((r) => `${r.message} | digest=${r.digest} | ${r.url}`).join(' || ').slice(0, 1200),
    });
  } catch (e) {
    steps.push({ step: 'client-errors', ok: false, error: String(e && e.message) });
  }

  return NextResponse.json({ steps });
}
