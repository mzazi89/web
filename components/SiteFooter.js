import Link from 'next/link';
import GuestOnly from './GuestOnly';

// MZAZI TECH — site footer (corporate).
//
// Ownership and contacts are published plain-HTML here and mirrored in the
// Organization JSON-LD in app/layout.js, so people and crawlers read the same
// facts.

export const CONTACT = {
  owner: 'Dominic Mokua Kerubo',
  role: 'Founder & Chief Executive Officer',
  whatsapp: '254743177847',
  whatsappDisplay: '+254 743 177 847',
  phone: '254741388986',
  phoneDisplay: '+254 741 388 986',
  email: 'mzazitechinc@gmail.com',
};

const COLUMNS = [
  {
    title: 'Products',
    links: [
      { href: '/websites', label: 'Website design' },
      { href: '/products', label: 'Panel hosting' },
      { href: '/vps', label: 'VPS servers' },
      { href: '/whatsapp-bot', label: 'WhatsApp bots' },
      { href: '/subscription', label: 'Bot plans' },
      { href: '/data', label: 'Data bundles' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { href: '/api', label: 'API platform' },
      { href: '/api/docs', label: 'API reference' },
      { href: '/api/explorer', label: 'API explorer' },
      { href: '/api/status', label: 'API status' },
      { href: '/dashboard/api', label: 'API keys' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/services', label: 'Services' },
      { href: '/company', label: 'Company & ownership' },
      { href: '/testimonials', label: 'Customer reviews' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Support',
    links: [
      { href: '/help', label: 'Help centre' },
      { href: '/community', label: 'Community' },
      { href: '/download', label: 'Android app' },
      { href: '/wallpapers', label: 'Wallpapers' },
      { href: '/terms', label: 'Terms of service' },
      { href: '/privacy', label: 'Privacy policy' },
    ],
  },
];

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="corp-footer no-print" aria-label="Site information">
      <div className="corp-wrap">
        <div className="corp-footer-cta">
          <div>
            <p className="corp-footer-kicker">(Next step)</p>
            <h2 className="corp-footer-title">
              Let&rsquo;s build <em>something.</em>
            </h2>
          </div>
          <div className="corp-footer-cta-actions">
            <GuestOnly
              placeholder={
                <span aria-hidden="true" className="corp-btn corp-btn-solid" style={{ visibility: 'hidden' }}>
                  Create an account
                </span>
              }
            >
              <Link href="/signup" className="corp-btn corp-btn-solid">Create an account</Link>
            </GuestOnly>
            <a
              href={`https://wa.me/${CONTACT.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="corp-btn corp-btn-ghost"
            >
              WhatsApp us
            </a>
          </div>
        </div>

        <div className="corp-footer-top">
          <div className="corp-footer-brandcol">
            <div className="corp-footer-brand">MZAZI TECH <span>INC</span></div>
            <p className="corp-footer-blurb">
              Kenyan technology company building websites and running hosting, WhatsApp
              automation, developer APIs and payments infrastructure. Owned and operated by
              {' '}<strong>{CONTACT.owner}</strong>, {CONTACT.role}.
            </p>
            <dl className="corp-footer-contact">
              <div>
                <dt>Email</dt>
                <dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd>
              </div>
              <div>
                <dt>WhatsApp</dt>
                <dd>
                  <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    {CONTACT.whatsappDisplay}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Calls &amp; SMS</dt>
                <dd><a href={`tel:+${CONTACT.phone}`}>{CONTACT.phoneDisplay}</a></dd>
              </div>
              <div>
                <dt>Office hours</dt>
                <dd>Mon–Fri, 08:00–17:30 · Sat, 08:00–13:00 EAT</dd>
              </div>
            </dl>
          </div>

          <div className="corp-footer-cols">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <div className="corp-footer-head">{col.title}</div>
                <ul className="corp-footer-links">
                  {col.links.map((l) => (
                    <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="corp-footer-base">
          <span>© {year} MZAZI TECH INC. All rights reserved.</span>
          <span className="corp-footer-mono">Nairobi, Kenya · 1°17′S 36°49′E</span>
          <span className="corp-footer-mono">Founder &amp; CEO: {CONTACT.owner}</span>
        </div>
      </div>
    </footer>
  );
}
