// TEMPORARY - bisects the shared layout on the live deployment. Each variant is
// a dynamic page, so it is rendered per request exactly like "/" is.
import Navbar from '@/components/Navbar';
import BottomNav from '@/components/BottomNav';
import SiteFooter from '@/components/SiteFooter';
import AiChatWidget from '@/components/AiChatWidget';
import Reveal from '@/components/Reveal';
import PageTransition from '@/components/PageTransition';
import sql from '@/lib/database';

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
  return <div id="diag">{VARIANTS[key] || <span>unknown {key}</span>}</div>;
}
