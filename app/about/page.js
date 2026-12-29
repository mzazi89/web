import Link from 'next/link';
import GuestOnly from '../../components/GuestOnly';
import { Icons } from '@/components/ui';
import { CONTACT } from '@/components/SiteFooter';
import PaymentLogos from '@/components/PaymentLogos';

export const metadata = {
  title: 'About',
  description:
    'MZAZI TECH INC is a founder-led Kenyan technology company. How it started, what it builds and how we work — written in plain language by the people who run it.',
  alternates: { canonical: 'https://www.mzazi.shop/about' },
};

const timeline = [
  { date: 'Early 2024', title: 'First bot script', body: 'Dominic Mokua Kerubo writes the first WhatsApp bot between BCOM lectures at the Co-operative University of Kenya.' },
  { date: 'Mid 2024', title: 'MZAZI XMD', body: 'A second bot build follows, with a pairing flow that lets a customer connect a number without touching a terminal.' },
  { date: 'Late 2024', title: 'MZAZI TECH is formed', body: 'The hobby turns into a registered company selling automation, hosting and developer tools.' },
  { date: 'Today', title: 'One account, several services', body: 'Panel hosting, VPS, WhatsApp bots and an API platform share a single wallet, dashboard and support line.' },
];

const principles = [
  {
    n: '01',
    title: 'Prices on the page',
    body: 'If something has a fixed price, you see it before you create an account. Custom work gets a written quote, not a “DM for price”.',
  },
  {
    n: '02',
    title: 'Mobile money first',
    body: 'Most customers pay in KES from a phone. The wallet also takes cards and sends invoices, so nobody is locked out.',
  },
  {
    n: '03',
    title: 'Kept running after launch',
    body: 'We run the servers and bots we sell. When something breaks, the person who built it is the one looking at the logs.',
  },
  {
    n: '04',
    title: 'A name you can reach',
    body: 'The company is owned by one person and his contacts are published. That keeps us accountable in a way a support inbox does not.',
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="ab-head">
        <div className="corp-wrap ab-head-grid">
          <div>
            <span className="eyebrow">About MZAZI TECH INC</span>
            <h1>A Kenyan software company, built one working tool at a time.</h1>
            <p>
              MZAZI TECH INC started with a laptop, a stubborn bug and a WhatsApp bot script.
              It now runs hosting, automation and developer APIs used by customers from one
              account. This page is the short version of how that happened.
            </p>
          </div>
          <figure className="ab-head-shot">
            <img
              src="/images/nairobi-dusk.webp"
              alt="Nairobi's skyline at dusk, viewed from above the city centre"
              width="1920"
              height="1280"
              loading="eager"
              decoding="async"
            />
            <figcaption>
              <span>Nairobi at dusk</span>
              <span>1°17′S 36°49′E</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="corp-wrap">
        <div className="ab-grid">
          <div className="ab-block">
            <h2>The short version</h2>
            <p>
              In early 2024, Dominic Mokua Kerubo was studying for a BCOM at the Co-operative
              University of Kenya and writing WhatsApp bot scripts in the evenings. Existing
              automation tools were either priced for large companies or complicated enough
              that a small business needed someone technical to deploy them.
            </p>
            <p>
              The first version of that bot became <strong>MZAZI XMD</strong>. Customers asked for
              places to run it and numbers to connect — which is how the hosting line and the
              pairing flow on this site came about. By late 2024 the work had a name and a
              company: MZAZI TECH INC.
            </p>
            <p>
              Today the company sells six things: website design and development, panel
              hosting, VPS servers, WhatsApp automation, a developer API platform and custom
              engineering. Websites start at KES 25,000 with two years of maintenance included.
              We publish our prices, keep existing integrations working and answer messages
              ourselves.
            </p>

            <h2 style={{ marginTop: 34 }}>Company facts</h2>
            <dl className="ab-facts">
              <div className="ab-fact"><dt>Company</dt><dd>MZAZI TECH INC</dd></div>
              <div className="ab-fact"><dt>Founded</dt><dd>2024, Nairobi, Kenya</dd></div>
              <div className="ab-fact"><dt>Founder &amp; CEO</dt><dd>Dominic Mokua Kerubo</dd></div>
              <div className="ab-fact"><dt>What we run</dt><dd>Pterodactyl panels, KVM VPS, WhatsApp bots, REST API marketplace</dd></div>
              <div className="ab-fact"><dt>Payments</dt><dd>Every method below settles in KES.<PaymentLogos size="sm" label="Payment methods accepted" /></dd></div>
              <div className="ab-fact"><dt>Contact</dt><dd>{CONTACT.email} · WhatsApp {CONTACT.whatsappDisplay}</dd></div>
            </dl>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 16, fontSize: 13.5 }}>
              <Link href="/company" style={{ color: 'var(--brand-bright)', textDecoration: 'none' }}>Company &amp; ownership →</Link>
              <Link href="/contact" style={{ color: 'var(--brand-bright)', textDecoration: 'none' }}>Contact us →</Link>
            </div>
          </div>

          <div className="ab-block">
            <h2>How the company started</h2>
            <div className="ab-founder">
              <img
                src="/images/dominic-mokua-360.webp"
                srcSet="/images/dominic-mokua-360.webp 360w, /images/dominic-mokua.webp 720w"
                sizes="132px"
                alt="Dominic Mokua Kerubo, Founder and CEO of MZAZI TECH INC"
                width="132"
                height="132"
                loading="lazy"
                decoding="async"
              />
              <div>
                <blockquote>
                  &ldquo;I did not start with a team or a budget. I started with a laptop and
                  a stubborn refusal to give up on a bug.&rdquo;
                </blockquote>
                <p className="ab-founder-name">Dominic Mokua Kerubo</p>
                <p className="ab-founder-role">FOUNDER &amp; CEO · MZAZI TECH INC</p>
                <p>
                  BCOM student at the Co-operative University of Kenya. Writes the code, runs
                  the servers and answers the WhatsApp line. If something at MZAZI TECH is
                  broken, he is the person who looks at it.
                </p>
                <div className="ab-founder-links">
                  <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    WhatsApp {CONTACT.whatsappDisplay}
                  </a>
                  <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                </div>
              </div>
            </div>

            <h2 style={{ marginTop: 34 }}>The steps that mattered</h2>
            <div style={{ borderTop: '1px solid var(--line)' }}>
              {timeline.map((t) => (
                <div key={t.date} style={{ display: 'grid', gridTemplateColumns: '104px minmax(0, 1fr)', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--line-soft)' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--blue)', paddingTop: 3 }}>{t.date.toUpperCase()}</span>
                  <span>
                    <strong style={{ display: 'block', fontSize: 14.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 3 }}>{t.title}</strong>
                    <span style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--muted)' }}>{t.body}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <section style={{ padding: '54px 0 66px', borderBottom: '1px solid var(--line)' }}>
          <span className="eyebrow">How we work</span>
          <h2 style={{ margin: '12px 0 26px', fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
            Four rules we try to stick to.
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 0, borderTop: '1px solid var(--line)' }}>
            {principles.map((p) => (
              <div key={p.n} style={{ padding: '22px 24px 4px 0', borderBottom: '1px solid var(--line-soft)' }}>
                <span style={{ display: 'block', marginBottom: 10, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--blue)' }}>{p.n}</span>
                <h3 style={{ margin: '0 0 8px', fontSize: 15.5, fontWeight: 600 }}>{p.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--muted)' }}>{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ padding: '46px 0 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}>
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>Want to work with us?</h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
              Open an account in a minute, or message us with what you need first.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <GuestOnly placeholder={<span aria-hidden="true" className="btn btn-primary" style={{ visibility: 'hidden' }}>Create an account</span>}>
            <Link href="/signup" className="btn btn-primary">Create an account</Link>
          </GuestOnly>
            <Link href="/contact" className="btn btn-ghost">
              <Icons.WhatsApp size={15} /> Talk to us
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
