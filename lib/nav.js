// MZAZI TECH — the site directory, defined once.
//
// Five top-level destinations. Everything that has a dropdown is described as
// columns of links (plus an optional aside card) so the desktop mega sheet and
// the mobile accordion render from the same data. BottomNav reads DOCK, the
// footer keeps its own grouped columns.

export const MENU = [
  { label: 'Home', href: '/' },
  {
    label: 'Products',
    columns: [
      {
        title: 'Hosting & servers',
        links: [
          { href: '/products', label: 'Panel hosting', desc: 'Pterodactyl servers for games, bots and apps' },
          { href: '/vps', label: 'VPS servers', desc: 'KVM instances with root access, stock on hand' },
          { href: '/subscription', label: 'Bot plans', desc: 'Device allowances and renewals' },
        ],
      },
      {
        title: 'Bots & automation',
        links: [
          { href: '/whatsapp-bot', label: 'WhatsApp bots', desc: 'QUARTZ XD and MZAZI XMD' },
          { href: '/pair', label: 'Pair a bot', desc: 'Link a number in a minute' },
          { href: '/devices', label: 'Connected devices', desc: 'Numbers linked to your account' },
        ],
      },
      {
        title: 'Developer API',
        links: [
          { href: '/api', label: 'API platform', desc: 'One key, every endpoint' },
          { href: '/api/docs', label: 'API reference', desc: 'Endpoints, parameters, responses' },
          { href: '/api/explorer', label: 'API explorer', desc: 'Send a live request' },
          { href: '/api/status', label: 'API status', desc: 'Availability and incidents' },
        ],
      },
    ],
    aside: {
      kicker: 'From the wallet',
      title: 'Panel hosting from KES 100',
      text: 'Pay in KES with M-PESA, a card or IntaSend. The server is built the moment payment clears.',
      href: '/products',
      cta: 'See the catalogue',
    },
  },
  {
    label: 'Services',
    columns: [
      {
        title: 'Build',
        links: [
          { href: '/websites', label: 'Website design', desc: 'Sites, shops and web apps from KES 25,000' },
          { href: '/services', label: 'All services', desc: 'What we run and how we charge for it' },
          { href: '/services#custom', label: 'Custom work', desc: 'Integrations, automations and internal tools' },
        ],
      },
      {
        title: 'Get help',
        links: [
          { href: '/help', label: 'Help centre', desc: 'Guides and answers' },
          { href: '/contact', label: 'Contact', desc: 'WhatsApp, calls and email' },
          { href: '/community', label: 'Community', desc: 'Talk to other operators' },
        ],
      },
    ],
    aside: {
      kicker: 'Websites',
      title: 'A site that loads fast on a phone',
      text: 'Built to order, you own it, and two years of maintenance are included.',
      href: '/websites',
      cta: 'See websites & pricing',
    },
  },
  {
    label: 'Tools',
    columns: [
      {
        title: 'Utilities',
        links: [
          { href: '/data', label: 'Data bundles', desc: 'Safaricom offers' },
          { href: '/temp-number', label: 'Temporary numbers', desc: 'Verification numbers' },
          { href: '/temp-mail', label: 'Temporary mail', desc: 'Disposable inboxes' },
          { href: '/download-center', label: 'Music downloads', desc: 'Search and save tracks' },
        ],
      },
      {
        title: 'Extras',
        links: [
          { href: '/wallpapers', label: 'Wallpapers', desc: 'Photos from the site, free to save' },
          { href: '/cars', label: 'FOTON showroom', desc: 'Golden Lion Motors Co.' },
          { href: '/ludo', label: 'Ludo', desc: 'Play in the browser' },
          { href: '/download', label: 'Android app', desc: 'Install on your phone' },
        ],
      },
    ],
    aside: {
      kicker: 'No account needed',
      title: 'A quick tool, right now',
      text: 'Temp mail, temporary numbers and data bundles work straight from the page.',
      href: '/temp-mail',
      cta: 'Open temp mail',
    },
  },
  {
    label: 'Company',
    columns: [
      {
        title: 'MZAZI TECH',
        links: [
          { href: '/about', label: 'About', desc: 'The company and the people behind it' },
          { href: '/company', label: 'Company & ownership', desc: 'Who runs MZAZI TECH INC' },
          { href: '/testimonials', label: 'Customer reviews', desc: 'What customers say' },
        ],
      },
      {
        title: 'Legal',
        links: [
          { href: '/terms', label: 'Terms of service', desc: 'The rules of using the site' },
          { href: '/privacy', label: 'Privacy policy', desc: 'What we store and why' },
        ],
      },
    ],
    aside: {
      kicker: 'Nairobi, Kenya',
      title: 'Owned and run by Dominic Mokua Kerubo',
      text: 'Founder & CEO. One company, one phone line, one wallet for every service.',
      href: '/company',
      cta: 'Company facts & ownership',
    },
  },
];

// The slim phone dock. Five destinations, no horizontal scrolling.
export const DOCK = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/products', label: 'Products', icon: 'server' },
  { href: '/api', label: 'API', icon: 'code' },
  { href: '/vps', label: 'VPS', icon: 'cloud' },
  { href: '/dashboard', label: 'Account', icon: 'dashboard' },
];

export const ALL_LINKS = [
  ...MENU.filter((m) => m.href).map(({ href, label }) => ({ href, label })),
  ...MENU.flatMap((m) => (m.columns || []).flatMap((c) => c.links.map(({ href, label }) => ({ href, label })))),
];

export const LEGAL = [
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
];

export function isActive(pathname, href) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
