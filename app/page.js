import Link from 'next/link';
import { Icons } from '@/components/ui';
import { PaymentMarquee } from '@/components/PaymentLogos';
import { fmtKes } from '@/lib/currency';
import sql from '@/lib/database';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'MZAZI TECH INC — Hosting, WhatsApp automation & developer APIs in Nairobi',
  description:
    'MZAZI TECH INC sells and operates Pterodactyl panel hosting, NVMe VPS servers, WhatsApp bots and a developer API platform. Pay from one KES wallet via M-PESA, card or IntaSend.',
  alternates: { canonical: 'https://www.mzazi.shop' },
};

// Read the real shelf on each request. If the database is unreachable we show
// the static lines without prices rather than pretending a price is current.
async function loadCatalogue() {
  const empty = { panels: [], vps: [], endpoints: 0, reachable: false };
  if (!process.env.DATABASE_URL) return empty;
  try {
    const [panels, vps, ep] = await Promise.all([
      sql`SELECT name, price FROM packages WHERE active = true ORDER BY price ASC LIMIT 3`.catch(() => []),
      sql`SELECT name, price, ram, disk FROM vps_packages WHERE active IS NOT FALSE ORDER BY price ASC LIMIT 3`.catch(() => []),
      sql`SELECT COUNT(*)::int AS n FROM endpoints WHERE is_active = true`.catch(() => [{ n: 0 }]),
    ]);
    return {
      panels: panels.map((p) => ({ name: p.name, price: Number(p.price) })),
      vps: vps.map((v) => ({ name: v.name, price: Number(v.price), ram: v.ram, disk: v.disk })),
      endpoints: Number(ep?.[0]?.n || 0),
      reachable: true,
    };
  } catch {
    return empty;
  }
}

const SERVICES = [
  {
    n: '01',
    name: 'Panel hosting',
    href: '/products',
    body: 'Pterodactyl panels for game servers, bots and small applications. You pick a package, we create the server and hand you the panel login.',
    meta: 'Monthly',
    metaNote: 'from wallet',
  },
  {
    n: '02',
    name: 'VPS servers',
    href: '/vps',
    body: 'KVM instances with full root access. Live stock is claimed at the moment of payment, so the credentials you receive are ready to use.',
    meta: 'Root access',
    metaNote: 'stock on hand',
  },
  {
    n: '03',
    name: 'WhatsApp automation',
    href: '/whatsapp-bot',
    body: 'Pair a number with QUARTZ XD or MZAZI XMD from the site, then manage connected devices and plans in one place.',
    meta: 'KES 100–250',
    metaNote: 'per 30 days',
  },
  {
    n: '04',
    name: 'Developer API',
    href: '/api',
    body: 'A registry of ready endpoints behind one key, with a daily quota, call logs and an explorer you can fire requests from in the browser.',
    meta: 'One key',
    metaNote: 'free tier available',
  },
  {
    n: '05',
    name: 'Custom engineering',
    href: '/services#custom',
    body: 'Integrations, internal tools and migrations — scoped in writing and built against your existing systems.',
    meta: 'On request',
    metaNote: 'talk to us first',
  },
];

export default async function HomePage() {
  const { panels, vps, endpoints, reachable } = await loadCatalogue();
  const cheapestPanel = panels.length ? Math.min(...panels.map((p) => p.price)) : null;
  const cheapestVps = vps.length ? Math.min(...vps.map((p) => p.price)) : null;

  const sheetRows = [
    {
      idx: '01',
      name: 'Panel hosting',
      note: cheapestPanel !== null ? `${panels[0]?.name || 'Starter'} · Pterodactyl panel included` : 'Game & application servers',
      price: cheapestPanel !== null ? `from ${fmtKes(cheapestPanel)}/mo` : 'See packages',
      href: '/products',
    },
    {
      idx: '02',
      name: 'VPS servers',
      note: cheapestVps !== null ? `${vps[0]?.name || 'Instance'} · KVM, root access` : 'KVM, root access, credit on payment',
      price: cheapestVps !== null ? `from ${fmtKes(cheapestVps)}` : 'Check availability',
      href: '/vps',
    },
    {
      idx: '03',
      name: 'WhatsApp bots',
      note: 'QUARTZ XD & MZAZI XMD · 5 to unlimited devices',
      price: 'KES 100 – 250 /30d',
      href: '/whatsapp-bot',
    },
    {
      idx: '04',
      name: 'Developer API',
      note: endpoints > 0 ? `${endpoints} active endpoints · one key · daily quota` : 'Endpoint registry · one key · daily quota',
      price: 'Free tier',
      href: '/api',
    },
  ];

  return (
    <>
      <section className="hp-hero">
        <div className="corp-wrap hp-hero-grid">
          <div>
            <p className="hp-kicker">MZAZI TECH INC · Nairobi, Kenya</p>
            <h1>
              Servers, bots and APIs — <em>run properly</em>, from Nairobi.
            </h1>
            <p className="hp-lead">
              MZAZI TECH INC is a founder-led technology company. We sell and operate Pterodactyl
              panels, VPS servers, WhatsApp automation and a developer API platform — billed in
              Kenyan shillings from one wallet, provisioned in minutes, supported by the people
              who built it.
            </p>
            <div className="hp-cta">
              <Link href="/signup" className="btn btn-primary">
                Create an account <Icons.ArrowRight size={15} />
              </Link>
              <Link href="/products" className="btn btn-ghost">See products &amp; prices</Link>
            </div>
            <p className="hp-hero-foot">
              <span className="hp-hero-pay">
                <PaymentMarquee label="Accepted payments: M-PESA, Airtel Money, Paystack, IntaSend, Visa, Mastercard, DANA, QRIS and T-Kash" />
              </span>
              <span>Mon–Fri, 08:00–17:30 · Sat, 08:00–13:00 EAT</span>
              <a href="https://wa.me/254743177847" target="_blank" rel="noopener noreferrer">WhatsApp +254 743 177 847</a>
            </p>
          </div>

          <aside className="hp-sheet" aria-label="Live product catalogue">
            <div className="hp-sheet-head">
              <span>Catalogue</span>
              <span className="hp-sheet-live"><i /> {reachable ? 'read from the database' : 'fallback view'}</span>
            </div>
            {sheetRows.map((row) => (
              <Link key={row.idx} href={row.href} className="hp-sheet-row">
                <span className="hp-sheet-idx">{row.idx}</span>
                <span>
                  <span className="hp-sheet-name">{row.name}</span>
                  <span className="hp-sheet-note">{row.note}</span>
                </span>
                <span className="hp-sheet-price">{row.price}</span>
              </Link>
            ))}
            <div className="hp-sheet-foot">
              Minimum prices are queried from the live catalogue each time this page loads.
              Current stock and full specs are on the product pages.
            </div>
          </aside>
        </div>
      </section>

      <section className="hp-strip" aria-label="How MZAZI TECH works">
        <div className="corp-wrap">
          <div className="hp-strip-grid">
            <div className="hp-strip-item">
              <h3>One KES wallet</h3>
              <p>Top up from your phone, a card or an invoice. Every service is paid from the same balance.</p>
            </div>
            <div className="hp-strip-item">
              <h3>Provisioned, not promised</h3>
              <p>Panels and VPS servers are created through the provider API, then appear in your dashboard with credentials.</p>
            </div>
            <div className="hp-strip-item">
              <h3>Pairing handled in the queue</h3>
              <p>Request a WhatsApp pairing code on the site; the running bot picks the job up and reports back.</p>
            </div>
            <div className="hp-strip-item">
              <h3>A name behind the company</h3>
              <p>MZAZI TECH INC is owned and run by Dominic Mokua Kerubo — you can reach him directly.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="hp-section">
        <div className="corp-wrap">
          <div className="hp-sec-head">
            <div>
              <span className="hp-sec-idx">01 / WHAT WE SELL</span>
              <h2>Five lines of business. No mystery packages.</h2>
            </div>
            <p>
              Everything below is live today and managed from a single account. If a price is
              listed, it is the price charged at checkout — not a placeholder.
            </p>
          </div>

          <div className="hp-services">
            {SERVICES.map((s) => (
              <Link key={s.n} href={s.href} className="hp-service-row">
                <span className="hp-service-num">{s.n}</span>
                <span className="hp-service-name">{s.name}</span>
                <p>{s.body}</p>
                <span className="hp-service-meta">
                  {s.meta}
                  <span>{s.metaNote}</span>
                </span>
              </Link>
            ))}
          </div>

          <div className="hp-gallery">
            <figure className="hp-shot">
              <img
                src="/images/server-aisle.webp"
                alt="Rows of server racks in a data centre aisle"
                width="1400"
                height="933"
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span>01 — Hosting</span>
                <strong>Servers that stay where they are plugged in</strong>
                <small>Panels and VPS nodes are provisioned through the provider API, not set up by hand.</small>
              </figcaption>
            </figure>
            <figure className="hp-shot">
              <img
                src="/images/phone-night.webp"
                alt="A hand holding a phone, lit by its screen in a dark room"
                width="1400"
                height="788"
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span>02 — Automation</span>
                <strong>Bots that answer after hours</strong>
                <small>Pair a number on the site; the running bot picks the job up from the queue.</small>
              </figcaption>
            </figure>
            <figure className="hp-shot">
              <img
                src="/images/code-screen.webp"
                alt="A laptop screen showing code in a dark room"
                width="1400"
                height="934"
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span>03 — Developers</span>
                <strong>One key, a registry of endpoints</strong>
                <small>Call the catalogue from your own app and watch the logs in your dashboard.</small>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="hp-section is-band">
        <div className="corp-wrap">
          <div className="hp-split">
            <div className="hp-prose">
              <span className="hp-sec-idx">02 / HOW THE PIECES FIT</span>
              <h2 style={{ margin: '0 0 18px', fontSize: 'clamp(1.55rem, 3vw, 2.1rem)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.12 }}>
                From sign-up to a running server in four steps.
              </h2>
              <p>
                There is no sales call in the middle of a hosting purchase. Create an account,
                put money in the wallet, pick what you need and the platform provisions it.
              </p>
              <ol className="hp-steps">
                <li>
                  <span className="n">01</span>
                  <span><b>Create your account.</b> A wallet and a referral code are opened at the same time.</span>
                </li>
                <li>
                  <span className="n">02</span>
                  <span><b>Top up in KES.</b> Mobile money, a card checkout or an invoice — each credit is verified server-side.</span>
                </li>
                <li>
                  <span className="n">03</span>
                  <span><b>Choose a service.</b> Panel, VPS, bot plan or API key. The charge is taken from the wallet, with a record in your statement.</span>
                </li>
                <li>
                  <span className="n">04</span>
                  <span><b>Manage it yourself.</b> Credentials, renewals, devices, keys and usage live in the dashboard.</span>
                </li>
              </ol>
              <p style={{ marginTop: 18 }}>
                Questions about a specific invoice or migration? <Link href="/contact">Talk to us</Link>.
              </p>
            </div>

            <div className="hp-term" aria-label="Example API calls">
              <div className="hp-term-head">
                <span>how a customer buys</span>
                <span>https</span>
              </div>
              <pre>{`# 1. fund the wallet — M-PESA STK push
POST /api/wallet/deposit/mpesa
{ "amount": 500 }

# 2. take a panel from the catalogue
POST /api/panel/create
{ "packageId": 2, "username": "..." }

# 3. call any endpoint in the registry
GET  https://www.mzazi.shop/api/<endpoint>
     ?apikey=mz_live_••••

# every step is checked again on the server:
# price, balance, ownership, payment status.`}</pre>
            </div>
          </div>
        </div>
      </section>

      <section className="hp-section">
        <div className="corp-wrap">
          <div className="hp-owner">
            <div>
              <div className="hp-owner-label">Who runs the company</div>
              <p>
                <strong>Dominic Mokua Kerubo</strong> is the founder, owner and CEO of MZAZI TECH INC.
                The company started in 2024 from a simple frustration: WhatsApp automation and
                hosting in Kenya were either priced for corporates or too fragile to rely on.
                MZAZI TECH sells those services directly, publishes its prices, and answers on
                the number at the top of this page.
              </p>
              <div className="hp-owner-links">
                <Link href="/about">Read the full story</Link>
                <Link href="/company">Company facts &amp; ownership</Link>
                <Link href="/contact">Contact Dominic</Link>
              </div>
            </div>
            <div className="hp-owner-mark">
              <img
                src="/images/dominic-mokua-360.webp"
                alt="Dominic Mokua Kerubo, Founder and CEO of MZAZI TECH INC"
                width="84"
                height="84"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="hp-close">
        <div className="corp-wrap hp-close-inner">
          <div>
            <h2>Need something that isn&apos;t on the shelf?</h2>
            <p>
              We build integrations, automations and internal tools around existing systems.
              Tell us what you are trying to run and we will tell you plainly whether we are
              the right people for it.
            </p>
          </div>
          <div className="hp-close-actions">
            <Link href="/contact" className="btn btn-primary">Talk to us</Link>
            <Link href="/services" className="btn btn-ghost">See our services</Link>
          </div>
        </div>
      </section>
    </>
  );
}
