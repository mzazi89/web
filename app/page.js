import Link from 'next/link';
import { Icons } from '@/components/ui';
import { PaymentMarquee } from '@/components/PaymentLogos';
import { fmtKes } from '@/lib/currency';
import sql from '@/lib/database';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'MZAZI TECH INC — Websites, hosting, WhatsApp bots & developer APIs in Nairobi',
  description:
    'MZAZI TECH INC designs websites from KES 20,000 and runs Pterodactyl panel hosting, NVMe VPS servers, WhatsApp bots and a developer API. Pay in KES from one wallet with M-PESA, card or IntaSend.',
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
    name: 'Website design & build',
    href: '/websites',
    body: 'A site that shows your work and loads fast on a phone, built to order. From KES 20,000, with two years of maintenance included.',
    meta: 'From KES 20,000',
    metaNote: 'free 2-year care',
  },
  {
    n: '02',
    name: 'Panel hosting',
    href: '/products',
    body: 'Game servers, bots and small apps on Pterodactyl panels. Pick a package, we build the server, and the panel login is yours.',
    meta: 'Monthly',
    metaNote: 'from wallet',
  },
  {
    n: '03',
    name: 'VPS servers',
    href: '/vps',
    body: 'A KVM server of your own with root access. Whatever is listed is free right now, and you get the password the moment payment clears.',
    meta: 'Root access',
    metaNote: 'stock on hand',
  },
  {
    n: '04',
    name: 'WhatsApp bots',
    href: '/whatsapp-bot',
    body: 'Pair your number with QUARTZ XD or MZAZI XMD from the site, then look after your devices and plans in one place.',
    meta: 'KES 100–250',
    metaNote: 'per 30 days',
  },
  {
    n: '05',
    name: 'Developer API',
    href: '/api',
    body: 'Ready-made endpoints behind one key. There is a daily limit, a log of every call, and a page where you can test requests in your browser.',
    meta: 'One key',
    metaNote: 'free tier available',
  },
  {
    n: '06',
    name: 'Custom work',
    href: '/services#custom',
    body: 'Integrations, internal tools and moving over from another host. We write down what we will do before we start.',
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
    {
      idx: '05',
      name: 'Website design',
      note: 'Built to order · you own the site · 2 years of care',
      price: 'from KES 20,000',
      href: '/websites',
    },
  ];

  return (
    <>
      <section className="hp-hero">
        <div className="corp-wrap hp-hero-grid">
          <div>
            <p className="hp-kicker">MZAZI TECH INC · Nairobi, Kenya</p>
            <h1>
              Websites, servers and WhatsApp bots. <em>Run properly</em>, from Nairobi.
            </h1>
            <p className="hp-lead">
              We are a small Kenyan company. We design and build websites, we sell server space
              for games, bots and apps, we set up WhatsApp bots that keep working after you close
              your laptop, and we run an API that saves developers a few days of work. You pay in
              shillings from one wallet, and when something breaks you message the person who
              built it.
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
              <span>Mon–Fri, 8:00 am–5:30 pm · Sat, 8:00 am–1:00 pm EAT</span>
              <a href="https://wa.me/254743177847" target="_blank" rel="noopener noreferrer">WhatsApp +254 743 177 847</a>
              <a href="tel:+254741388986">Calls &amp; SMS +254 741 388 986</a>
            </p>
          </div>

          <aside className="hp-sheet" aria-label="Live product catalogue">
            <div className="hp-sheet-head">
              <span>Prices today</span>
              <span className="hp-sheet-live"><i /> {reachable ? 'live' : 'prices offline'}</span>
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
              Hosting, bots and API prices are read from our database when this page loads.
              Websites are built to order and quoted per project.
            </div>
          </aside>
        </div>
      </section>

      <section className="hp-strip" aria-label="How MZAZI TECH works">
        <div className="corp-wrap">
          <div className="hp-strip-grid">
            <div className="hp-strip-item">
              <h3>One wallet for everything</h3>
              <p>Put money in with M-PESA, a card or an invoice. Every service you buy comes out of that same balance.</p>
            </div>
            <div className="hp-strip-item">
              <h3>You get the server, not a promise</h3>
              <p>Panels and VPS boxes are created through the provider&apos;s API after you pay, then show up in your dashboard with logins.</p>
            </div>
            <div className="hp-strip-item">
              <h3>Pairing from the website</h3>
              <p>Ask for a WhatsApp pairing code on the page. The bot that is already running picks the job up and sends the code back.</p>
            </div>
            <div className="hp-strip-item">
              <h3>Someone's name on it</h3>
              <p>MZAZI TECH is owned and run by Dominic Mokua Kerubo. WhatsApp or call him, it&apos;s his line.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="hp-section">
        <div className="corp-wrap">
          <div className="hp-sec-head">
            <div>
              <span className="hp-sec-idx">01 / WHAT WE SELL</span>
              <h2>Six things we sell.</h2>
            </div>
            <p>
              Five of them you can buy from this site today. Websites are built to order, with a
              written quote before anyone starts. If a price is on the page, that is what checkout
              charges you.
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
                <strong>Real racks, not a laptop under a desk</strong>
                <small>Panels and VPS nodes are set up by the provider&apos;s API the moment you pay.</small>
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
                <strong>Bots that still answer at 2am</strong>
                <small>Pair a number on the site and the running bot takes the job off the queue.</small>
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
                <strong>One key, the whole catalogue</strong>
                <small>Call the API from your own app and watch every call land in your dashboard.</small>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="hp-section is-band">
        <div className="corp-wrap">
          <div className="hp-split">
            <div className="hp-prose">
              <span className="hp-sec-idx">02 / HOW IT WORKS</span>
              <h2 style={{ margin: '0 0 18px', fontSize: 'clamp(1.55rem, 3vw, 2.1rem)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.12 }}>
                Sign up to running server, in four steps.
              </h2>
              <p>
                Nobody calls you to close a hosting sale here. Make an account, put money in the
                wallet, pick what you want and it gets built for you.
              </p>
              <ol className="hp-steps">
                <li>
                  <span className="n">01</span>
                  <span><b>Make an account.</b> You get a wallet and your own referral code straight away.</span>
                </li>
                <li>
                  <span className="n">02</span>
                  <span><b>Add money.</b> Mobile money, a card or an invoice. We check the payment on our server before it lands in your wallet.</span>
                </li>
                <li>
                  <span className="n">03</span>
                  <span><b>Pick a service.</b> Panel, VPS, bot plan or API key. The price comes off your wallet and is written on your statement.</span>
                </li>
                <li>
                  <span className="n">04</span>
                  <span><b>Take it from there.</b> Logins, renewals, paired devices, keys and usage all sit in your dashboard.</span>
                </li>
              </ol>
              <p style={{ marginTop: 18 }}>
                Stuck on an invoice or moving from another host? <Link href="/contact">Message us</Link>.
              </p>
            </div>

            <div className="hp-term" aria-label="Example API calls">
              <div className="hp-term-head">
                <span>how a customer buys</span>
                <span>https</span>
              </div>
              <pre>{`# 1. put money in the wallet (M-PESA prompt)
POST /api/wallet/deposit/mpesa
{ "amount": 500 }

# 2. take a panel from the catalogue
POST /api/panel/create
{ "packageId": 2, "username": "..." }

# 3. call any endpoint in the registry
GET  https://www.mzazi.shop/api/<endpoint>
     ?apikey=mz_live_••••

# price, balance, ownership and payment
# status are checked again on our side.`}</pre>
            </div>
          </div>
        </div>
      </section>

      <section className="hp-section">
        <div className="corp-wrap">
          <div className="hp-owner">
            <div>
              <div className="hp-owner-label">Who&apos;s behind it</div>
              <p>
                <strong>Dominic Mokua Kerubo</strong> started MZAZI TECH INC and still runs it
                himself. He is the one answering the WhatsApp line. He started the company in
                2024 because hosting and WhatsApp tools in Kenya were either priced for big
                corporates or fell over when you actually needed them. So he sells them directly,
                puts the prices on the page and answers his own phone.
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
              We also build integrations, automations and internal tools around systems you
              already use. Tell us what you are trying to run. If we are the wrong people for it,
              we will say so.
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
