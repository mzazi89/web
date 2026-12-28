// TEMPORARY - bisects the shared layout on the live deployment. Each variant is
// a dynamic page, so it is rendered per request exactly like "/" is.
import Navbar from '@/components/Navbar';
import BottomNav from '@/components/BottomNav';
import SiteFooter from '@/components/SiteFooter';
import AiChatWidget from '@/components/AiChatWidget';
import Reveal from '@/components/Reveal';
import PageTransition from '@/components/PageTransition';
import sql from '@/lib/database';
import { neon } from '@neondatabase/serverless';

// imported on purpose, never executed: tells us whether merely pulling the DB
// module into a dynamic render breaks the flight payload.
const UNUSED = typeof sql;
const UNUSED2 = typeof neon;

export const dynamic = 'force-dynamic';

const VARIANTS = {
  plain: null,
  navbar: <Navbar />,
  bottomnav: <BottomNav />,
  footer: <SiteFooter />,
  chat: <AiChatWidget />,
  reveal: <Reveal />,
  transition: <PageTransition>child</PageTransition>,
};

export default async function Page({ searchParams }) {
  const key = String(searchParams?.v || 'plain');
  let dbInfo = null;
  let caught = null;
  if (key === 'dbcatch' || key === 'db1s') {
    try {
      const rows = key === 'db1s'
        ? await sql`SELECT 1 AS one`
        : await sql`SELECT COUNT(*)::int AS n FROM packages`;
      caught = 'OK ' + JSON.stringify(rows).slice(0, 120);
    } catch (e) {
      caught = 'ERR name=' + (e && e.name) + ' msg=' + String((e && e.message) || e) +
        ' cause=' + String((e && e.cause && (e.cause.message || e.cause)) || '-') +
        ' code=' + String((e && e.code) || '-');
    }
    return <div id="diag">{caught.slice(0, 900)}</div>;
  }
  if (key === 'db1' || key === 'db3') {
    const rows = key === 'db1'
      ? await sql`SELECT COUNT(*)::int AS n FROM packages`
      : await Promise.all([
          sql`SELECT COUNT(*)::int AS n FROM packages`,
          sql`SELECT COUNT(*)::int AS n FROM vps_packages`,
          sql`SELECT COUNT(*)::int AS n FROM endpoints`,
        ]);
    dbInfo = JSON.stringify(rows).slice(0, 200);
  }
  if (dbInfo) return <div id="diag">{dbInfo}</div>;
  if (key === 'importonly') return <div id="diag">{UNUSED}-{UNUSED2}</div>;
  return <div id="diag">{VARIANTS[key] || <span>unknown {key}</span>}</div>;
}
