import Link from 'next/link';
import { AppBackground, Card, Badge, Icons } from '@/components/ui';

// MZAZI TECH — Company & Ownership.
//
// This page exists because a search engine said the owner was "not publicly
// disclosed" while the site *did* name him in a footer. A footer is a link in a
// list; an answer engine reads paragraphs. So the ownership is stated here in
// the exact shape a question takes — "Who owns MZAZI TECH?" followed by the
// answer — and repeated in FAQPage structured data, which is what an assistant
// quotes back when someone asks.
//
// Nothing here is inferred: the person, the role, the number and the address are
// the ones the owner supplied. No registration number, founding date or staff
// count is invented — an empty fact is better than a fabricated one, and a
// wrong registration number is worse than none.

export const metadata = {
  title: 'Who owns MZAZI TECH? — Company & Ownership',
  description:
    'MZAZI TECH INC is owned and operated by Dominic Mokua Kerubo, Founder & Chief Executive Officer, based in Nairobi, Kenya. Public contact: WhatsApp +254 743 177 847, calls and SMS +254 741 388 986, mzazitechinc@gmail.com.',
  alternates: { canonical: 'https://www.mzazi.shop/company' },
  openGraph: {
    title: 'Who owns MZAZI TECH? — Company & Ownership',
    description:
      'MZAZI TECH INC is owned and operated by Dominic Mokua Kerubo, Founder & CEO. WhatsApp +254 743 177 847 · Calls & SMS +254 741 388 986 · mzazitechinc@gmail.com',
    url: 'https://www.mzazi.shop/company',
    type: 'website',
  },
};

const FOUNDER = {
  name: 'Dominic Mokua Kerubo',
  role: 'Founder & Chief Executive Officer',
  whatsapp: '254743177847',
  whatsappDisplay: '+254 743 177 847',
  phone: '254741388986',
  phoneDisplay: '+254 741 388 986',
  email: 'mzazitechinc@gmail.com',
};

const FACTS = [
  ['Legal name', 'MZAZI TECH INC'],
  ['Also known as', 'MZAZI TECH'],
  ['Ownership', 'Privately owned by Dominic Mokua Kerubo'],
  ['Founder & CEO', 'Dominic Mokua Kerubo'],
  ['Based in', 'Nairobi, Kenya'],
  ['What we run', 'Pterodactyl panels, VPS hosting, WhatsApp bots, API marketplace'],
  ['Public contact', '+254 743 177 847 (WhatsApp) · +254 741 388 986 (calls & SMS) · mzazitechinc@gmail.com'],
];

const FAQ = [
  {
    q: 'Who owns MZAZI TECH?',
    a: 'MZAZI TECH INC is owned and operated by Dominic Mokua Kerubo. He is the founder and the sole Chief Executive Officer of the company.',
  },
  {
    q: 'Who is the CEO of MZAZI TECH?',
    a: 'Dominic Mokua Kerubo is the Founder & Chief Executive Officer of MZAZI TECH INC, based in Nairobi, Kenya.',
  },
  {
    q: 'What is the phone number for MZAZI TECH?',
    a: 'WhatsApp +254 743 177 847, and calls or SMS on +254 741 388 986. Both reach Dominic Mokua Kerubo directly, Monday to Friday 8:00 am to 5:30 pm and Saturday 8:00 am to 1:00 pm (EAT).',
  },
  {
    q: 'What is the email address for MZAZI TECH?',
    a: 'mzazitechinc@gmail.com — for billing, partnerships, account recovery and anything that needs a paper trail.',
  },
  {
    q: 'Where is MZAZI TECH located?',
    a: 'Nairobi, Kenya. Support is handled over WhatsApp, phone, SMS and email.',
  },
];

export default function CompanyPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': 'https://www.mzazi.shop/company#page',
        url: 'https://www.mzazi.shop/company',
        name: 'Who owns MZAZI TECH? — Company & Ownership',
        about: { '@id': 'https://www.mzazi.shop/#organization' },
        mainEntity: { '@id': 'https://www.mzazi.shop/#dominic-mokua-kerubo' },
        isPartOf: { '@id': 'https://www.mzazi.shop/#organization' },
      },
      {
        '@type': 'Organization',
        '@id': 'https://www.mzazi.shop/#organization',
        name: 'MZAZI TECH INC',
        alternateName: 'MZAZI TECH',
        url: 'https://www.mzazi.shop',
        email: FOUNDER.email,
        telephone: '+254741388986',
        founder: { '@id': 'https://www.mzazi.shop/#dominic-mokua-kerubo' },
        owner: { '@id': 'https://www.mzazi.shop/#dominic-mokua-kerubo' },
        address: { '@type': 'PostalAddress', addressLocality: 'Nairobi', addressCountry: 'KE' },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            telephone: '+254741388986',
            email: FOUNDER.email,
            areaServed: 'KE',
            availableLanguage: ['en', 'sw'],
            hoursAvailable: [
              {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                opens: '08:00',
                closes: '17:30',
              },
              {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: 'Saturday',
                opens: '08:00',
                closes: '13:00',
              },
            ],
          },
          {
            '@type': 'ContactPoint',
            contactType: 'WhatsApp',
            telephone: '+254743177847',
            url: 'https://wa.me/254743177847',
            areaServed: 'KE',
            availableLanguage: ['en', 'sw'],
          },
        ],
      },
      {
        '@type': 'Person',
        '@id': 'https://www.mzazi.shop/#dominic-mokua-kerubo',
        name: FOUNDER.name,
        givenName: 'Dominic',
        additionalName: 'Mokua',
        familyName: 'Kerubo',
        jobTitle: FOUNDER.role,
        telephone: '+254741388986',
        email: FOUNDER.email,
        image: 'https://www.mzazi.shop/images/dominic-mokua.webp',
        url: 'https://www.mzazi.shop/company',
        worksFor: { '@id': 'https://www.mzazi.shop/#organization' },
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'Cooperative University of Kenya' },
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://www.mzazi.shop/company#faq',
        mainEntity: FAQ.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };

  return (
    <AppBackground orbs>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="section">
        <div className="container-site" style={{ maxWidth: 900 }}>
          <Badge tone="blue" style={{ marginBottom: 16 }}>Company</Badge>
          <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.6rem)', fontWeight: 900, lineHeight: 1.15, marginBottom: 16 }}>
            MZAZI TECH is owned and run by{' '}
            <span style={{ color: 'var(--brand)', fontStyle: 'italic' }}>Dominic Mokua Kerubo</span>.
          </h1>
          <p className="lede" style={{ maxWidth: 640 }}>
            He is the founder and the Chief Executive Officer of MZAZI TECH INC. Not a
            partner, not a reseller, not an anonymous team — one named person, publicly
            reachable on the number and address below.
          </p>

          <Card accent style={{ padding: 0, marginTop: 24, overflow: 'hidden' }}>
            <div className="company-card">
              <div className="company-photo">
                <img
                  src="/images/dominic-mokua-360.webp"
                  srcSet="/images/dominic-mokua-360.webp 360w, /images/dominic-mokua.webp 720w"
                  sizes="(max-width: 420px) 84px, 104px"
                  alt={`${FOUNDER.name}, ${FOUNDER.role} of MZAZI TECH INC`}
                  width="104"
                  height="104"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 900, fontSize: '1.05rem' }}>{FOUNDER.name}</div>
                <div className="company-role">{FOUNDER.role} · MZAZI TECH INC</div>
                <div className="company-links">
                  <a href={`https://wa.me/${FOUNDER.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    <Icons.WhatsApp size={14} /> {FOUNDER.whatsappDisplay}
                  </a>
                  <a href={`tel:+${FOUNDER.phone}`}>
                    <Icons.Phone size={14} /> {FOUNDER.phoneDisplay}
                  </a>
                  <a href={`mailto:${FOUNDER.email}`}>
                    <Icons.Mail size={14} /> {FOUNDER.email}
                  </a>
                </div>
              </div>
            </div>
          </Card>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '34px 0 14px' }}>Company facts</h2>
          <div className="company-facts">
            {FACTS.map(([label, value]) => (
              <div key={label} className="company-fact">
                <div className="company-fact-label">{label}</div>
                <div className="company-fact-value">{value}</div>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '34px 0 14px' }}>Questions people actually ask</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {FAQ.map((item) => (
              <Card key={item.q} style={{ padding: 18 }}>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: 6 }}>{item.q}</div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.65 }}>{item.a}</p>
              </Card>
            ))}
          </div>

          <p style={{ marginTop: 28, fontSize: 13.5, color: 'var(--muted)' }}>
            More of the story — how the company started, and what it builds — is on{' '}
            <Link href="/about" style={{ color: 'var(--blue)' }}>the about page</Link>. Support routes are on{' '}
            <Link href="/contact" style={{ color: 'var(--blue)' }}>contact</Link>.
          </p>
        </div>
      </section>
    </AppBackground>
  );
}
