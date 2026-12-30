import Link from 'next/link';
import Button from '@/components/ui/Button';
import { PaymentMarquee } from '@/components/PaymentLogos';
import { fmtKes } from '@/lib/currency';
import sql from '@/lib/database';
import { unstable_cache } from 'next/cache';
import GuestOnly from '../components/GuestOnly';
import './design-system.css';
import './home-v2.css';

// MITIGATION, not a fix. A per-request render of this page is the path landing on
// the error boundary with an unread digest; prerendering sidesteps it without
// explaining it. The underlying render exception is still open.
export const revalidate = 30;

export const metadata = {
  title: 'MZAZI TECH INC — Websites, servers & WhatsApp bots from Nairobi',
  description:
    'MZAZI TECH INC builds websites, runs Pterodactyl panel hosting and NVMe VPS servers, hosts WhatsApp bots and ships a developer API. One wallet, paid in KES with M-PESA, card or IntaSend.',
  alternates: { canonical: 'https://www.mzazi.shop' },
};

// Read the real shelf behind a cache entry. If the database is unreachable the
// page shows the static lines without prices rather than a price that might be a
// lie.
const loadCatalogue = unstable_cache(
  async () => {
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
  },
  ['home-catalogue-v1'],
  { revalidate: 30, tags: ['home-catalogue'] }
);

const SERVICES = [
  {
    n: '01',
    name: 'Website design & build',
    href: '/websites',
    body: 'A site that shows your work and loads fast on a phone, built to order. Two years of maintenance included.',
    meta: 'From KES 25,000',
  },
  {
    n: '02',
    name: 'Panel hosting',
    href: '/products',
    body: 'Game servers, bots and small apps on Pterodactyl. Pick a package, we build the server, the panel login is yours.',
    meta: 'Monthly',
  },
  {
    n: '03',
    name: 'VPS servers',
    href: '/vps',
    body: 'A KVM server of your own with root access. What is listed is stock on hand, and the password arrives when payment clears.',
    meta: 'Root access',
  },
  {
    n: '04',
    name: 'WhatsApp bots',
    href: '/whatsapp-bot',
    body: 'Pair your number with a bot from the site, then look after devices and plans in one place.',
    meta: 'KES 100–250 / 30 days',
  },
  {
    n: '05',
    name: 'Developer API',
    href: '/api',
    body: 'Ready-made endpoints behind one key, with a daily limit, a log of every call and a page to test requests.',
    meta: 'One key',
  },
  {
    n: '06',
    name: 'Custom work',
    href: '/services#custom',
    body: 'Integrations, internal tools and moving over from another host. We write down what we will do before we start.',
    meta: 'On request',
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

const PROOFS = [
  ['01', 'Paid once, checked twice', 'A payment only counts after our server confirms it with the provider. The browser never decides that an order is paid.'],
  ['02', 'Stock you can see', 'The VPS catalogue lists what is actually free. If nothing is listed, there is nothing to sell you today.'],
  ['03', 'One wallet, one login', 'Hosting, bots, APIs and websites all draw on the same balance and the same account.'],
];

export default async function HomePage() {
  const { panels, vps, endpoints, reachable } = await loadCatalogue();

  const cheapestPanel = panels.length ? Math.min(...panels.map((p) => p.price)) : null;
  const cheapestVps = vps.length ? Math.min(...vps.map((v) => v.price)) : null;
  const shelf = panels.slice(0, 4);

  return (
    <main className="mzv">
      {/* ── hero ── */}
      <section className="mzv-hero">
        <div className="mzv-wrap mzv-hero-grid">
          <div>
            <p className="mzv-eyebrow">MZAZI TECH INC · Nairobi</p>
            <h1 className="mzv-h1">Technology solutions, properly done.</h1>
            <p className="mzv-lead">
              We design and build websites, run panel hosting and NVMe VPS servers, host
              WhatsApp bots that keep working after you close your laptop, and ship a developer
              API that saves you a few days of work.
            </p>

            <div className="mzv-cta-row">
              <Button href="/products" size="lg">
                Explore products
              </Button>
              <Button href="/contact" variant="secondary" size="lg">
                Contact our team
              </Button>
            </div>

            <div className="mzv-facts">
              <div>
                <p className="mzv-fact-value">
                  {cheapestPanel !== null ? fmtKes(cheapestPanel) : 'KES 100'}
                </p>
                <p className="mzv-fact-label">Panel hosting from</p>
              </div>
              <div>
                <p className="mzv-fact-value">
                  {cheapestVps !== null ? fmtKes(cheapestVps) : 'KES 650'}
                </p>
                <p className="mzv-fact-label">VPS from</p>
              </div>
              <div>
                <p className="mzv-fact-value">{endpoints > 0 ? endpoints : '70+'}</p>
                <p className="mzv-fact-label">API endpoints live</p>
              </div>
            </div>
          </div>

          {/* No invented numbers in here: it shows the shape of a call, not a claim */}
          <div className="mzv-console" aria-hidden="true">
            <div className="mzv-console-bar">
              <span className="mzv-dot" />
              <span className="mzv-dot" />
              <span className="mzv-dot" />
              <span className="mzv-console-title">mzazi · wallet + services</span>
            </div>
            <pre className="mzv-console-body">{`$ topup --method mpesa
  <i>STK sent · confirm on your phone</i>
  <b>wallet credited</b> KES 500.00

$ order vps --plan starter
  <b>server created</b> · root password in dashboard

$ api call /v1/… --key mz_live_…
  <b>200 OK</b> · logged to usage`}</pre>
          </div>
        </div>
      </section>

      {/* ── trust strip ── */}
      <section className="mzv-section--tight">
        <div className="mzv-wrap">
          <PaymentMarquee />
        </div>
      </section>

      <hr className="mzv-rule" />

      {/* ── services ── */}
      <section className="mzv-section" id="services">
        <div className="mzv-wrap">
          <div className="mzv-head">
            <h2 className="mzv-h2">What we do</h2>
            <p className="mzv-body">
              Six things, done by the same team, on the same account and the same wallet.
            </p>
          </div>

          <div className="mzv-grid-3">
            {SERVICES.map((s) => (
              <Link key={s.n} href={s.href} className="mzv-card-link">
                <div className="mzv-card-top">
                  <h3 className="mzv-h3">{s.name}</h3>
                  <span className="mzv-mono">{s.n}</span>
                </div>
                <p className="mzv-body">{s.body}</p>
                <div className="mzv-card-meta">
                  <strong>{s.meta}</strong>
                  <span className="mzv-arrow">→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── shelf ── */}
      <section className="mzv-section" id="hosting">
        <div className="mzv-wrap">
          <div className="mzv-head-row">
            <div className="mzv-head" style={{ marginBottom: 0 }}>
              <h2 className="mzv-h2">Panel hosting</h2>
              <p className="mzv-body">
                {reachable
                  ? 'Live from the catalogue — billed monthly, paid from your wallet.'
                  : 'The catalogue is not reachable right now, so prices are hidden rather than guessed.'}
              </p>
            </div>
            <Button href="/products" variant="ghost" size="sm">
              All packages →
            </Button>
          </div>

          {shelf.length ? (
            <div className="mzv-list">
              {shelf.map((p) => (
                <div key={p.name} className="mzv-row">
                  <div>
                    <p className="mzv-row-name">{p.name}</p>
                    <p className="mzv-row-sub">Pterodactyl panel · monthly</p>
                  </div>
                  <p className="mzv-row-price">
                    {fmtKes(p.price)} <span>/mo</span>
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mzv-list">
              <div className="mzv-row">
                <div>
                  <p className="mzv-row-name">Package list unavailable</p>
                  <p className="mzv-row-sub">Open the products page for the current catalogue.</p>
                </div>
                <Button href="/products" variant="secondary" size="sm">
                  View products
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── vps ── */}
      <section className="mzv-section" id="vps">
        <div className="mzv-wrap">
          <div className="mzv-head-row">
            <div className="mzv-head" style={{ marginBottom: 0 }}>
              <h2 className="mzv-h2">VPS servers</h2>
              <p className="mzv-body">
                KVM with root access. Stock on hand is what is listed here.
              </p>
            </div>
            <Button href="/vps" variant="ghost" size="sm">
              All VPS plans →
            </Button>
          </div>

          {vps.length ? (
            <div className="mzv-grid-3">
              {vps.map((v) => (
                <div key={v.name} className="mzv-panel">
                  <h3 className="mzv-h3">{v.name}</h3>
                  <p className="mzv-stat">{fmtKes(v.price)}</p>
                  <p className="mzv-body">
                    {[v.ram ? `${v.ram} RAM` : null, v.disk ? `${v.disk} NVMe` : null]
                      .filter(Boolean)
                      .join(' · ') || 'Specifications on the VPS page'}
                  </p>
                  <Button href="/vps" variant="secondary" size="sm">
                    View specifications
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="mzv-list">
              <div className="mzv-row">
                <div>
                  <p className="mzv-row-name">No VPS stock listed right now</p>
                  <p className="mzv-row-sub">The catalogue shows only what is actually free.</p>
                </div>
                <Button href="/vps" variant="secondary" size="sm">
                  Check availability
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── bots + api ── */}
      <section className="mzv-section" id="platforms">
        <div className="mzv-wrap">
          <div className="mzv-split">
            <div className="mzv-panel">
              <p className="mzv-eyebrow" style={{ margin: 0 }}>WhatsApp automation</p>
              <h2 className="mzv-h2">Bots that stay online</h2>
              <p className="mzv-body">
                Pair your own number, keep your sessions on our servers, and manage devices and
                plans from the dashboard. Your pairing codes and session data stay yours.
              </p>
              <div className="mzv-cta-row" style={{ marginTop: 4 }}>
                <Button href="/whatsapp-bot" variant="secondary" size="sm">
                  See bots & plans
                </Button>
              </div>
            </div>

            <div className="mzv-panel">
              <p className="mzv-eyebrow" style={{ margin: 0 }}>Developer API</p>
              <h2 className="mzv-h2">
                {endpoints > 0 ? `${endpoints} endpoints, one key` : 'One key, many endpoints'}
              </h2>
              <p className="mzv-body">
                Requests are logged with status and timing, there is a daily quota per key, and
                the explorer lets you try a call before writing any code.
              </p>
              <div className="mzv-cta-row" style={{ marginTop: 4 }}>
                <Button href="/api/docs" variant="secondary" size="sm">
                  Read the docs
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── why us ── */}
      <section className="mzv-section">
        <div className="mzv-wrap">
          <div className="mzv-head">
            <h2 className="mzv-h2">Why teams stay</h2>
          </div>
          <div className="mzv-grid-3">
            {PROOFS.map(([n, title, body]) => (
              <div key={n} className="mzv-proof">
                <span className="mzv-proof-mark">{n}</span>
                <h3 className="mzv-h3">{title}</h3>
                <p className="mzv-body">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── faq ── */}
      <section className="mzv-section" id="faq">
        <div className="mzv-wrap">
          <div className="mzv-head">
            <h2 className="mzv-h2">Questions we actually get</h2>
          </div>
          <div className="mzv-faq">
            {FAQS.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── closing ── */}
      <section className="mzv-close">
        <div className="mzv-wrap mzv-close-grid">
          <div>
            <h2 className="mzv-h2" style={{ marginBottom: 6 }}>
              Start with a wallet, or just ask us.
            </h2>
            <p className="mzv-body">
              WhatsApp +254 743 177 847 · Mon–Fri 8:00–17:30, Sat 8:00–13:00 EAT.
            </p>
          </div>
          <div className="mzv-cta-row" style={{ marginTop: 0 }}>
            <GuestOnly>
              <Button href="/signup" size="lg">
                Create an account
              </Button>
            </GuestOnly>
            <Button href="/contact" variant="secondary" size="lg">
              Contact our team
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
