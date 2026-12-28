// TEMPORARY diagnostic — renders a page component inside a try/catch so the real
// error message survives, which Next hides from the client in production.
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PAGES = {
  home: () => import('../../page'),
  api: () => import('../../api/page'),
  docs: () => import('../../api/docs/page'),
  status: () => import('../../api/status/page'),
  explorer: () => import('../../api/explorer/page'),
  services: () => import('../../services/page'),
  dashboard: () => import('../../dashboard/page'),
};

export async function GET(request) {
  const url = new URL(request.url);
  const key = url.searchParams.get('page') || '';
  const load = PAGES[key];
  if (!load) return NextResponse.json({ error: 'unknown page', options: Object.keys(PAGES) }, { status: 400 });
  const out = { page: key };
  try {
    const mod = await load();
    out.imported = true;
    out.exports = Object.keys(mod);
    const Page = mod.default;
    if (typeof Page !== 'function') return NextResponse.json({ ...out, error: 'no default export' });
    await Page({ params: {}, searchParams: {} });
    out.rendered = true;
  } catch (e) {
    out.error = String((e && e.message) || e).slice(0, 800);
    out.name = e && e.name;
    out.stack = String((e && e.stack) || '').split('\n').slice(0, 12).join('\n');
  }
  return NextResponse.json(out);
}
