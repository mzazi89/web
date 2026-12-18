// MZAZI TECH — the site directory, defined once.
//
// The redesign re-organised the menus around the five things the company
// actually sells, with the tools and side projects moved under "More" so the
// primary navigation stays honest. Navbar, the mobile drawer, BottomNav and the
// footer all read from this file.

export const PRIMARY = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Products' },
  { href: '/services', label: 'Services' },
  { href: '/websites', label: 'Websites' },
  { href: '/api', label: 'API' },
  { href: '/vps', label: 'VPS / Hosting' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

// Secondary destinations — grouped so the "More" menu reads like a sitemap,
// not a dumping ground.
export const NAV_GROUPS = [
  {
    title: 'Platform',
    links: [
      { href: '/whatsapp-bot', label: 'WhatsApp bots', desc: 'Pair a number and manage commands' },
      { href: '/pair', label: 'Pair a bot', desc: 'QUARTZ XD and MZAZI XMD' },
      { href: '/devices', label: 'Connected devices', desc: 'Numbers linked to your account' },
      { href: '/subscription', label: 'Bot plans', desc: 'Device allowances and renewals' },
      { href: '/community', label: 'Community', desc: 'Talk to other operators' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { href: '/api/docs', label: 'API reference', desc: 'Endpoints, parameters, responses' },
      { href: '/api/explorer', label: 'API explorer', desc: 'Send a live request' },
      { href: '/api/status', label: 'API status', desc: 'Availability and incidents' },
      { href: '/dashboard/api', label: 'API keys', desc: 'Create, rotate and revoke keys' },
      { href: '/wallpapers', label: 'Wallpapers', desc: 'Photos from the site, free to save' },
    ],
  },
  {
    title: 'Tools & projects',
    links: [
      { href: '/data', label: 'Data bundles', desc: 'Safaricom offers' },
      { href: '/temp-number', label: 'Temporary numbers', desc: 'Verification numbers' },
      { href: '/temp-mail', label: 'Temporary mail', desc: 'Disposable inboxes' },
      { href: '/download-center', label: 'Music downloads', desc: 'Search and save tracks' },
      { href: '/cars', label: 'FOTON showroom', desc: 'Golden Lion Motors Co.' },
      { href: '/ludo', label: 'Ludo', desc: 'Play in the browser' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/company', label: 'Company & ownership', desc: 'Who runs MZAZI TECH' },
      { href: '/help', label: 'Help centre', desc: 'Guides and answers' },
      { href: '/testimonials', label: 'Customer reviews', desc: 'What customers say' },
      { href: '/download', label: 'Android app', desc: 'Install on your phone' },
    ],
  },
];

// The slim phone bar. Five destinations, no horizontal scrolling.
export const DOCK = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/products', label: 'Products', icon: 'server' },
  { href: '/api', label: 'API', icon: 'code' },
  { href: '/vps', label: 'VPS', icon: 'cloud' },
  { href: '/dashboard', label: 'Account', icon: 'dashboard' },
];

export const ALL_LINKS = [...PRIMARY, ...NAV_GROUPS.flatMap((g) => g.links)];

export const LEGAL = [
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
];

export function isActive(pathname, href) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
