import Link from 'next/link';
import { Icons } from '@/components/ui';
import sql from '@/lib/database';
import { PLANS } from '@/lib/pairApi';
import { panelEntry } from '@/lib/currency';

// MITIGATION, not a fix: prerendering keeps visitors off the render path that is
// failing with an unread digest. The exception itself is still open.
// fetchCache lets the driver's uncached fetch stay inside a prerendered render.
export const revalidate = 30;
export const fetchCache = 'force-cache';

export const metadata = {
  title: 'Services',
  description:
    'What MZAZI TECH INC does: website design and development from KES 25,000, managed Pterodactyl panels, VPS hosting, WhatsApp bot automation, developer APIs and custom engineering.',
  alternates: { canonical: 'https://www.mzazi.shop/services' },
};

async function loadLive() {
  const out = { panels: [], vps: [], endpoints: 0 };
  if (!process.env.DATABASE_URL) return out;
  try {
    const [panels, vps, ep] = await Promise.all([
      sql`SELECT id, name, price, cpu, ram, disk FROM packages WHERE active = true ORDER BY price ASC LIMIT 4`.catch(() => []),
      sql`SELECT id, name, price, ram, cpu, disk, location FROM vps_packages WHERE active IS NOT FALSE ORDER BY price ASC LIMIT 4`.catch(() => []),
      sql`SELECT COUNT(*)::int AS n FROM endpoints WHERE is_active = true`.catch(() => [{ n: 0 }]),
    ]);
    return {
      panels: panels.map((p) => ({ ...p, price: Number(p.price) })),
      vps: vps.map((v) => ({ ...v, price: Number(v.price) })),
      endpoints: Number(ep?.[0]?.n || 0),
    };
  } catch {
    return out;
  }
}

const kes = (n) => `KES ${Number(n).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;

export default async function ServicesPage() {
  const { panels, vps, endpoints } = await loadLive();
  const plans = Object.values(PLANS);

  return (
    <>
      <section className="sp-head">
        <div className="corp-wrap sp-head-grid">
          <div>
            <span className="eyebrow">Services</span>
            <h1>What we run, and how we charge for it.</h1>
            <p>
              MZAZI TECH INC keeps its service list short. Each line below is something we build
              or operate ourselves, with a fixed price or a written quote before any work starts.
            </p>
          </div>
          <figure className="sp-head-shot">
            <img
              src="/images/server-aisle.webp"
              alt="A row of server cabinets in a data centre"
              width="1400"
              height="933"
              loading="eager"
              decoding="async"
            />
            <figcaption>
              <span>Managed infrastructure</span>
              <span>Nairobi, Kenya</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="corp-wrap">
        <div className="sp-list">

          <article className="sp-item" id="websites">
            <div className="sp-num">01</div>
            <div>
              <h2>Website design and development</h2>
              <p className="sp-sub">Custom websites, online shops and web apps for Kenyan businesses.</p>
            </div>
            <div>
              <p>
                We plan, design and build the site from scratch: a straightforward company site,
                a shop that takes M-PESA and card payments, or a web app with logins and
                dashboards. You see a private link while it is being built, and you own the
                domain, the code and the accounts when it launches.
              </p>
              <ul className="sp-includes">
                <li>Designed for a phone on mobile data first, then desktop</li>
                <li>Contact forms, WhatsApp buttons and Google-ready structure</li>
                <li>Shops with M-PESA, Airtel Money and card checkout</li>
                <li>Free maintenance for the first 24 months after launch</li>
              </ul>
              <div className="sp-item-foot">
                <span className="sp-price">From KES 25,000 · final quote depends on the scale</span>
                <Link href="/websites" className="btn btn-primary btn-sm">See websites &amp; pricing <Icons.ArrowRight size={14} /></Link>
                <Link href="/websites#faq" className="btn btn-ghost btn-sm">Common questions</Link>
              </div>
            </div>
          </article>

          <article className="sp-item" id="panel-hosting">
            <div className="sp-num">02</div>
            <div>
              <h2>Managed panel hosting</h2>
              <p className="sp-sub">Pterodactyl panels for game servers, bots and small apps.</p>
            </div>
            <div>
              <p>
                Pick a package from the catalogue and we create the server on a Pterodactyl
                panel, attach it to your account and store the login for you. The credentials are
                only shown again after you confirm your password.
              </p>
              <ul className="sp-includes">
                <li>Pterodactyl panel access with the CPU, RAM and disk in the package</li>
                <li>Automatic provisioning through the panel API — no manual setup queue</li>
                <li>Credentials available from your dashboard on any device</li>
                <li>Paid from your wallet; every order is a line in your statement</li>
              </ul>
              <div className="sp-item-foot">
                <span className="sp-price">
                  {panels.length
                    ? `Packages from ${kes(panelEntry(panels).price)}/month`
                    : 'Live prices in the catalogue'}
                </span>
                <Link href="/products" className="btn btn-primary btn-sm">See packages <Icons.ArrowRight size={14} /></Link>
              </div>
            </div>
          </article>

          <article className="sp-item" id="vps">
            <div className="sp-num">03</div>
            <div>
              <h2>VPS hosting</h2>
              <p className="sp-sub">KVM instances with root access and cleared stock.</p>
            </div>
            <div>
              <p>
                VPS servers are sold from stock that is already configured, so the instance you
                pay for exists at the moment the payment clears. If a claim fails, the charge is
                returned to your wallet automatically.
              </p>
              <ul className="sp-includes">
                <li>Full root access with host, user and password delivered in the dashboard</li>
                <li>Specifications, location and operating system shown before you pay</li>
                <li>Checkout by card, mobile money or directly from your wallet</li>
                <li>Order history kept on your account</li>
              </ul>
              <div className="sp-item-foot">
                <span className="sp-price">
                  {vps.length
                    ? `${vps.length} configuration${vps.length === 1 ? '' : 's'} in stock, from ${kes(Math.min(...vps.map((v) => v.price)))}`
                    : 'Configurations and availability are listed on the VPS page'}
                </span>
                <Link href="/vps" className="btn btn-ghost btn-sm">Check VPS availability <Icons.ArrowRight size={14} /></Link>
              </div>
            </div>
          </article>

          <article className="sp-item" id="whatsapp">
            <div className="sp-num">04</div>
            <div>
              <h2>WhatsApp automation</h2>
              <p className="sp-sub">QUARTZ XD and MZAZI XMD bots, paired from the site.</p>
            </div>
            <div>
              <p>
                We run two WhatsApp bot builds. You enter the number on our pairing page, the
                running bot returns a pairing code and the number is added to your connected
                devices. Plans differ only in how many numbers you can keep connected.
              </p>
              <ul className="sp-includes">
                <li>Self-service pairing — no waiting for a manual session</li>
                <li>Connected devices list with plan limits and renewals</li>
                <li>
                  Plans: {plans.map((p, i) => `${p.name} ${kes(p.priceKsh)}${i < plans.length - 1 ? ', ' : ''}`).join('')} per 30 days
                </li>
                <li>Paid from the wallet; an upgrade applies immediately</li>
              </ul>
              <div className="sp-item-foot">
                <span className="sp-price">From {kes(plans[0]?.priceKsh || 100)} / 30 days</span>
                <Link href="/whatsapp-bot" className="btn btn-primary btn-sm">About the bots <Icons.ArrowRight size={14} /></Link>
                <Link href="/pair" className="btn btn-ghost btn-sm">Pair a number</Link>
              </div>
            </div>
          </article>

          <article className="sp-item" id="api">
            <div className="sp-num">05</div>
            <div>
              <h2>Developer API platform</h2>
              <p className="sp-sub">One key for a catalogue of ready endpoints.</p>
            </div>
            <div>
              <p>
                Instead of signing up to five different tools, you create a key in your dashboard
                and call endpoints from our registry. Each key carries a daily quota, and every
                request is logged with status and latency so you can see what happened.
              </p>
              <ul className="sp-includes">
                <li>
                  {endpoints > 0 ? `${endpoints} active endpoints` : 'A growing endpoint registry'} across tools, utilities and media
                </li>
                <li>Free tier of 250 calls per key per day; paid plans raise the ceiling</li>
                <li>Key creation, rotation and revocation from the dashboard</li>
                <li>Docs, explorer and status pages open to everyone</li>
              </ul>
              <div className="sp-item-foot">
                <span className="sp-price">Free tier available</span>
                <Link href="/api" className="btn btn-primary btn-sm">Explore the API <Icons.ArrowRight size={14} /></Link>
                <Link href="/api/docs" className="btn btn-ghost btn-sm">Read the docs</Link>
              </div>
            </div>
          </article>

          <article className="sp-item" id="custom">
            <div className="sp-num">06</div>
            <div>
              <h2>Custom engineering</h2>
              <p className="sp-sub">Integrations, internal tools and migrations, scoped in writing.</p>
            </div>
            <div>
              <p>
                For work that does not fit a product row — connecting a payment provider,
                automating a back-office process, moving an existing bot or site — we agree the
                scope, the delivery date and the price in writing before starting.
              </p>
              <ul className="sp-includes">
                <li>Web applications and internal dashboards</li>
                <li>Payment and messaging integrations (Paystack, M-PESA Daraja, IntaSend, WhatsApp)</li>
                <li>Server migrations and hosting setup</li>
                <li>Automation of repetitive manual processes</li>
              </ul>
              <div className="sp-item-foot">
                <span className="sp-price">Quoted per project</span>
                <Link href="/contact" className="btn btn-ghost btn-sm">Send a brief <Icons.ArrowRight size={14} /></Link>
              </div>
            </div>
          </article>

        </div>
      </div>

      <section className="sp-how">
        <div className="corp-wrap">
          <span className="eyebrow">How we work</span>
          <div className="sp-how-grid">
            <div className="sp-how-item">
              <span className="n">STEP 01</span>
              <h3>Scope before money</h3>
              <p>For custom work we write down what will be delivered, what it costs and when. Product purchases show the price and specs on the page.</p>
            </div>
            <div className="sp-how-item">
              <span className="n">STEP 02</span>
              <h3>Built on the live platform</h3>
              <p>We build on the same stack that runs this site: Next.js, Neon Postgres and the providers we already integrate. Fewer moving parts for you.</p>
            </div>
            <div className="sp-how-item">
              <span className="n">STEP 03</span>
              <h3>Handover, then support</h3>
              <p>You get logins and a short handover note. After that, support goes through WhatsApp or email, directly with the person who built it.</p>
            </div>
          </div>
          <div className="sp-cta">
            <div>
              <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>Not sure which service fits?</strong>
              <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 14 }}>
                Describe the problem in a sentence or two — we will point you to the right line.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/contact" className="btn btn-primary">Contact us</Link>
              <Link href="/products" className="btn btn-ghost">Browse products</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
