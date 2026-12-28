// TEMPORARY - bisects the shared layout on the live deployment. Each variant is
// a dynamic page, so it is rendered per request exactly like "/" is.
import Navbar from '@/components/Navbar';
import BottomNav from '@/components/BottomNav';
import SiteFooter from '@/components/SiteFooter';
import AiChatWidget from '@/components/AiChatWidget';
import Reveal from '@/components/Reveal';
import PageTransition from '@/components/PageTransition';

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

export default function Page({ searchParams }) {
  const key = String(searchParams?.v || 'plain');
  return <div id="diag">{VARIANTS[key] || <span>unknown {key}</span>}</div>;
}
