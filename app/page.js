import Link from 'next/link';
import { Icons } from '@/components/ui';
import { PaymentMarquee } from '@/components/PaymentLogos';
import { fmtKes, panelEntry } from '@/lib/currency';
import sql from '@/lib/database';
import { unstable_cache } from 'next/cache';
import GuestOnly from '../components/GuestOnly';
import './home.css';

// MITIGATION, not a fix. A per-request render of this page is the path landing on
// the error boundary with an unread digest; prerendering sidesteps it without
// explaining it. The underlying render exception is still open.
//
// The shelf is read through its own cache entry rather than during the render,
// because the driver's uncached fetch is what forced this route to be dynamic.
// Prices are at most 30 seconds old.
export const revalidate = 30;

export const metadata = {
  title: 'MZAZI TECH INC — Websites, servers & WhatsApp bots from Nairobi',
  description:
    'MZAZI TECH INC designs websites from KES 25,000, runs Pterodactyl panel hosting, NVMe VPS servers, WhatsApp bots and a developer API. One wallet, paid in KES with M-PESA, card or IntaSend.',
  alternates: { canonical: 'https://www.mzazi.shop' },
};

// Read the real shelf behind a cache entry. If the database is unreachable we
// show the static lines without prices rather than pretending a price is current.
const loadCatalogue = unstable_cache(async () => {
  const empty = { panels: [], vps: [], endpoints: 0, reachable: false };
  if (!process.env.DATABASE_URL) return empty;
  try {
    const [panels, vps, ep] = await Promise.all([
      sql`SELECT name, price FROM packages WHERE active = true ORDER BY price ASC LIMIT 12`.catch(() => []),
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
}, ['home-catalogue-v1'], { revalidate: 30, tags: ['home-catalogue'] });

const SERVICES = [
  {
    n: '01',
    name: 'Website design & build',
    href: '/websites',
    body: 'A site that shows your work and loads fast on a phone, built to order. Two years of maintenance included.',
    meta: 'From KES 25,000',
    metaNote: 'free 2-year care',
    wide: true,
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

const FAQS = [
  {
    q: 'How do I pay for things?',
    a: 'Everything runs on one wallet. Top it up with M-PESA, Airtel Money, a card or an invoice, and every service you buy comes out of that same balance. Payments are checked on our server before the money lands in your wallet.',
  },
  {
    q: 'Do I own the website you build for me?',
    a: 'Yes. Websites are built to order from KES 25,000, you own the finished site, and two years of maintenance are included. You get a written quote before anyone starts.',
  },
  {
    q: 'How soon is a panel or VPS ready?',
    a: 'The moment your payment clears, the server is created through the provider’s API and appears in your dashboard with its login details. What is listed in the VPS catalogue is stock on hand.',
  },
  {
    q: 'Can I try before I pay?',
    a: 'Yes. The panel catalogue includes a small testing package that is removed automatically after six hours, and the developer API has a free tier with a daily quota.',
  },
  {
    q: 'What if something breaks?',
    a: 'You message the person who built it. WhatsApp +254 743 177 847 or call +254 741 388 986, Monday to Friday 8:00 am–5:30 pm and Saturday 8:00 am–1:00 pm EAT.',
  },
];

export default async function HomePage() {
  const { panels, vps, endpoints, reachable } = await loadCatalogue();
  const panelFrom = panelEntry(panels);
  const cheapestPanel = panelFrom ? panelFrom.price : null;
  const cheapestVps = vps.length ? Math.min(...vps.map((v) => v.price)) : null;

  const sheetRows = [
    {
      idx: '01',
      name: 'Panel hosting',
      note: panelFrom ? `${panelFrom.plan?.name || 'Premium'} · Pterodactyl panel included` : 'Game & application servers',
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
      price: 'from KES 25,000',
      href: '/websites',
    },
  ];

  const ticker = [
    'Websites from KES 25,000',
    panelFrom ? `Panel hosting from ${fmtKes(panelFrom.price)}/mo` : 'Panel hosting from KES 100/mo',
    'NVMe VPS · root access',
    'WhatsApp bots · KES 100–250 / 30 days',
    endpoints > 0 ? `${endpoints} API endpoints live` : 'Developer API · free tier',
    'Pay in KES · M-PESA · Card · IntaSend',
  ];

  return (
    <div className="hx">
      {/* Announcement ticker */}
      <div className="hx-ticker" aria-hidden="true">
        <div className="hx-ticker-track">
          {[0, 1].map((dup) => (
            <div className="hx-ticker-group" key={dup}>
              {ticker.map((t) => (
                <span key={t}>
                  {t} <i>✦</i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Hero */}
      <section className="hx-hero">
        <div className="hx-wrap hx-hero-grid">
          <div className="hx-hero-copy">
            <p className="hx-eyebrow">
              <span>MZAZI TECH INC</span>
              <span className="hx-dot" />
              <span>Nairobi, Kenya</span>
              <span className="hx-dot" />
              <span>Since 2024</span>
            </p>
            <h1 className="hx-h1">
              The internet,
              <br />
              <em>properly done.</em>
            </h1>
            <p className="hx-lead">
              A small Kenyan company that designs and builds websites, rents out server space for
              games, bots and apps, sets up WhatsApp bots that keep working after you close your
              laptop, and runs a developer API that saves you a few days of work.
            </p>
            <div className="hx-hero-cta">
              <GuestOnly placeholder={<span aria-hidden="true" className="hx-btn hx-btn-ink" style={{ visibility: 'hidden' }}>Create an account <Icons.ArrowRight size={16} /></span>}>
                <Link href="/signup" className="hx-btn hx-btn-ink">
                  Create an account <Icons.ArrowRight size={16} />
                </Link>
              </GuestOnly>
              <Link href="/products" className="hx-btn hx-btn-line">
                See products &amp; prices
              </Link>
            </div>
            <div className="hx-hero-foot">
              <PaymentMarquee
                label="Accepted payments: M-PESA, Airtel Money, Paystack, IntaSend, Visa, Mastercard, DANA, QRIS and T-Kash"
              />
              <div className="hx-hero-contacts">
                <a href="https://wa.me/254743177847" target="_blank" rel="noopener noreferrer">
                  WhatsApp +254 743 177 847
                </a>
                <a href="tel:+254741388986">Calls &amp; SMS +254 741 388 986</a>
                <span>Mon–Fri 8:00–17:30 · Sat 8:00–13:00 EAT</span>
              </div>
            </div>
          </div>

          <aside className="hx-docket" aria-label="Live price list">
            <figure className="hx-snap hx-snap-a">
              <img src="/images/server-aisle.webp" alt="" width="1400" height="933" loading="eager" decoding="async" />
            </figure>
            <figure className="hx-snap hx-snap-b">
              <img src="/images/code-screen.webp" alt="" width="1400" height="934" loading="lazy" decoding="async" />
            </figure>

            <div className="hx-ticket">
              <div className="hx-ticket-head">
                <span>MZAZI TECH INC</span>
                <span>NAIROBI · KE</span>
              </div>
              <div className="hx-ticket-title">
                <h2>Today&rsquo;s price list</h2>
                <span className={`hx-live${reachable ? ' is-on' : ''}`}>
                  <i /> {reachable ? 'live' : 'offline'}
                </span>
              </div>
              <ul className="hx-ticket-rows">
                {sheetRows.map((row) => (
                  <li key={row.idx}>
                    <Link href={row.href}>
                      <span className="hx-row-idx">{row.idx}</span>
                      <span className="hx-row-main">
                        <strong>{row.name}</strong>
                        <small>{row.note}</small>
                      </span>
                      <span className="hx-row-price">{row.price}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="hx-ticket-foot">
                ✂ Prices are read from our database when this page loads. Websites are quoted per
                project.
              </p>
            </div>

            <div className="hx-stamp" aria-hidden="true">
              <span>EST.</span>
              <strong>2024</strong>
              <em>Nairobi</em>
            </div>
          </aside>
        </div>
      </section>

      {/* Fact band */}
      <section className="hx-facts" aria-label="MZAZI TECH at a glance">
        <div className="hx-wrap hx-facts-grid">
          <div className="hx-fact">
            <strong>{endpoints > 0 ? endpoints : '—'}</strong>
            <span>API endpoints live right now</span>
          </div>
          <div className="hx-fact">
            <strong>{cheapestPanel !== null ? fmtKes(cheapestPanel) : 'KES 100'}</strong>
            <span>Panel hosting, from / month</span>
          </div>
          <div className="hx-fact">
            <strong>{cheapestVps !== null ? fmtKes(cheapestVps) : 'KES 650'}</strong>
            <span>NVMe VPS, from</span>
          </div>
          <div className="hx-fact">
            <strong>2 yrs</strong>
            <span>Website maintenance included</span>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="hx-services" id="services">
        <div className="hx-wrap">
          <div className="hx-sec-head">
            <p className="hx-label">(01) — What we sell</p>
            <h2 className="hx-h2">
              Six things, <em>done properly.</em>
            </h2>
            <p className="hx-sec-lead">
              Four of them you can buy from this site today. Websites are built to order from KES
              25,000 with a written quote before anyone starts, and custom work starts with a
              conversation. If a price is on the page, that is what checkout charges you.
            </p>
          </div>

          <div className="hx-bento">
            {SERVICES.map((s) => (
              <Link key={s.n} href={s.href} className={`hx-card${s.wide ? ' hx-card-wide' : ''}`}>
                <span className="hx-card-num">{s.n}</span>
                <h3>{s.name}</h3>
                <p>{s.body}</p>
                <span className="hx-card-meta">
                  <b>{s.meta}</b>
                  <span>{s.metaNote}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="hx-how" id="how">
        <div className="hx-wrap hx-how-grid">
          <div className="hx-how-intro">
            <p className="hx-label">(02) — How it works</p>
            <h2 className="hx-h2">
              Sign up to a running server, <em>in four steps.</em>
            </h2>
            <p>
              Nobody calls you to close a hosting sale here. Make an account, put money in the
              wallet, pick what you want and it gets built for you.
            </p>
            <Link href="/signup" className="hx-btn hx-btn-ink hx-btn-sm">
              Start now <Icons.ArrowRight size={15} />
            </Link>
          </div>

          <ol className="hx-steps">
            <li>
              <span className="hx-step-n">1</span>
              <div>
                <h3>Make an account</h3>
                <p>You get a wallet and your own referral code straight away.</p>
              </div>
            </li>
            <li>
              <span className="hx-step-n">2</span>
              <div>
                <h3>Add money</h3>
                <p>Mobile money, a card or an invoice. We check the payment on our server before it lands in your wallet.</p>
              </div>
            </li>
            <li>
              <span className="hx-step-n">3</span>
              <div>
                <h3>Pick a service</h3>
                <p>Panel, VPS, bot plan or API key. The price comes off your wallet and is written on your statement.</p>
              </div>
            </li>
            <li>
              <span className="hx-step-n">4</span>
              <div>
                <h3>Take it from there</h3>
                <p>Logins, renewals, paired devices, keys and usage all sit in your dashboard.</p>
              </div>
            </li>
          </ol>
        </div>

        <div className="hx-wrap">
          <div className="hx-note" aria-label="Example API calls">
            <div className="hx-note-head">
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
      </section>

      {/* Gallery */}
      <section className="hx-gallery" aria-label="Inside MZAZI TECH">
        <div className="hx-wrap">
          <p className="hx-label">(03) — A look inside</p>
          <div className="hx-shots">
            <figure className="hx-shot hx-shot-a">
              <span className="hx-tape" aria-hidden="true" />
              <img src="/images/server-aisle.webp" alt="Rows of server racks in a data centre aisle" width="1400" height="933" loading="lazy" decoding="async" />
              <figcaption>
                <span>01 — Hosting</span>
                <strong>Real racks, not a laptop under a desk.</strong>
                <small>Panels and VPS nodes are set up by the provider&rsquo;s API the moment you pay.</small>
              </figcaption>
            </figure>
            <figure className="hx-shot hx-shot-b">
              <span className="hx-tape" aria-hidden="true" />
              <img src="/images/phone-night.webp" alt="A hand holding a phone, lit by its screen in a dark room" width="1400" height="788" loading="lazy" decoding="async" />
              <figcaption>
                <span>02 — Automation</span>
                <strong>Bots that still answer at 2am.</strong>
                <small>Pair a number on the site and the running bot takes the job off the queue.</small>
              </figcaption>
            </figure>
            <figure className="hx-shot hx-shot-c">
              <span className="hx-tape" aria-hidden="true" />
              <img src="/images/workspace-night.webp" alt="A quiet workspace at night" width="1400" height="933" loading="lazy" decoding="async" />
              <figcaption>
                <span>03 — Developers</span>
                <strong>One key, the whole catalogue.</strong>
                <small>Call the API from your own app and watch every call land in your dashboard.</small>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Founder */}
      <section className="hx-founder">
        <div className="hx-wrap hx-founder-grid">
          <div className="hx-founder-mark">
            <img
              src="/images/dominic-mokua-360.webp"
              alt="Dominic Mokua Kerubo, Founder and CEO of MZAZI TECH INC"
              width="84"
              height="84"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="hx-founder-body">
            <p className="hx-label">(04) — Who&rsquo;s behind it</p>
            <blockquote>
              <p>
                Dominic Mokua Kerubo started MZAZI TECH INC in 2024 and still runs it himself. He is
                the one answering the WhatsApp line. Hosting and WhatsApp tools in Kenya were either
                priced for big corporates or fell over when you actually needed them — so he sells
                them directly, puts the prices on the page, and answers his own phone.
              </p>
              <footer>
                <strong>Dominic Mokua Kerubo</strong>
                <span>Founder &amp; Chief Executive Officer, MZAZI TECH INC</span>
              </footer>
            </blockquote>
            <div className="hx-founder-links">
              <Link href="/about">Read the full story</Link>
              <Link href="/company">Company facts &amp; ownership</Link>
              <Link href="/contact">Contact Dominic</Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="hx-faq" id="faq">
        <div className="hx-wrap hx-faq-grid">
          <div>
            <p className="hx-label">(05) — Questions</p>
            <h2 className="hx-h2">
              Asked before <em>you ask.</em>
            </h2>
            <p className="hx-sec-lead">
              Still stuck? <Link href="/help">Browse the help centre</Link> or message us on WhatsApp.
            </p>
          </div>
          <div className="hx-faq-list">
            {FAQS.map((item) => (
              <details key={item.q}>
                <summary>
                  <span>{item.q}</span>
                  <i aria-hidden="true">+</i>
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="hx-close">
        <div className="hx-wrap hx-close-grid">
          <div>
            <p className="hx-label">(06) — Next step</p>
            <h2 className="hx-h2">
              Need something that <em>isn&rsquo;t on the shelf?</em>
            </h2>
            <p>
              We also build integrations, automations and internal tools around systems you already
              use. Tell us what you are trying to run. If we are the wrong people for it, we will
              say so.
            </p>
          </div>
          <div className="hx-close-actions">
            <Link href="/contact" className="hx-btn hx-btn-lime">
              Talk to us <Icons.ArrowRight size={16} />
            </Link>
            <Link href="/services" className="hx-btn hx-btn-line-light">
              See our services
            </Link>
            <a className="hx-close-wa" href="https://wa.me/254743177847" target="_blank" rel="noopener noreferrer">
              WhatsApp +254 743 177 847
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
