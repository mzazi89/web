import Link from 'next/link';
import { Icons } from '@/components/ui';

// MZAZI TECH — /websites (website design & development).
//
// The offer in one sentence: sites built to order, from KES 20,000, free
// maintenance for the first 24 months, domain and code handed over to the
// client. The starting price and the two-year care window come from the
// business, not from a table in the database, so they are constants here.

const FROM_KES = 20000;
const CARE_MONTHS = 24;
const WHATSAPP = 'https://wa.me/254743177847?text=' + encodeURIComponent(
  'Hi MZAZI TECH, I would like a website. Here is what my business does: '
);

export const metadata = {
  title: 'Website design & development in Nairobi, from KES 20,000',
  description:
    'MZAZI TECH INC designs and builds websites for Kenyan businesses: company sites, online shops with M-PESA and card checkout, and web apps. From KES 20,000 with free maintenance for the first two years.',
  alternates: { canonical: 'https://www.mzazi.shop/websites' },
  openGraph: {
    title: 'Website design & development — MZAZI TECH INC',
    description:
      'Websites built to order in Nairobi. From KES 20,000, free maintenance for two years, and you own everything at handover.',
    url: 'https://www.mzazi.shop/websites',
    type: 'website',
  },
};

const KINDS = [
  {
    icon: <Icons.Globe size={18} />,
    title: 'A company website',
    body: 'The site most businesses actually need: who you are, what you do, photos of your work, and a way to reach you. The one a customer opens before they call.',
    points: ['Home, services, about and contact pages', 'Photo gallery and customer reviews', 'WhatsApp button and contact form', 'Set up so Google can read it properly'],
  },
  {
    icon: <Icons.Cart size={18} />,
    title: 'An online shop',
    body: 'A shop that keeps selling when you close. Products, delivery options and checkout that takes M-PESA, Airtel Money and cards through the payment companies we already use.',
    points: ['Products, categories and prices you can edit', 'Cart, checkout and delivery notes', 'Orders sent to you by email or WhatsApp', 'M-PESA, Airtel and card payments'],
  },
  {
    icon: <Icons.Code size={18} />,
    title: 'A web app or portal',
    body: 'When a website is not enough: bookings, customer accounts, dashboards, or a system your staff log into. Built on the same stack as this site.',
    points: ['Logins and user roles', 'Bookings, records and payments', 'Reports you can export', 'Can talk to your WhatsApp bot and our API'],
  },
];

const DRIVERS = [
  ['How many pages', 'A one-page site costs less than a ten-page one with a page per service and a blog.'],
  ['Shop or not', 'Payments, delivery rules and product setup add testing and work.'],
  ['Logins and data', 'Anything with accounts, roles, bookings or stored customer records.'],
  ['Integrations', 'M-PESA, card payments, SMS or email, your WhatsApp bot, a calendar or a stock system.'],
  ['Content', 'If you bring your text and photos it costs less. If we write and shoot, that is quoted with the build.'],
];

const WHY = [
  {
    n: '01',
    title: 'People check you before they call.',
    body: 'Before someone spends money with a business, they search the name on their phone. A website makes sure what they find is yours, rather than only a Facebook page last updated two years ago.',
  },
  {
    n: '02',
    title: 'Your shop does not close at 8pm.',
    body: 'A website answers the same questions all day and all night — what you sell, where you are, how much, how to order. It is still working while you sleep and while you are serving the customer in front of you.',
  },
  {
    n: '03',
    title: 'It works with your WhatsApp.',
    body: 'Most orders in Kenya start on WhatsApp. We can put a button on every page that opens a chat with your number, and if you run one of our bots, the bot can answer and take details while you are busy.',
  },
  {
    n: '04',
    title: 'One team for the whole thing.',
    body: 'We already host servers, run WhatsApp bots and take payments on this platform. Your site, its hosting, the bot and the shop come from the same people. When something breaks there is one number to call, not four.',
  },
  {
    n: '05',
    title: 'Built for a phone on mobile data.',
    body: 'Most of the people who visit your site will be on a phone, on a bundle. We design the phone layout first, keep the pages light and test them on that connection before launching.',
  },
  {
    n: '06',
    title: 'Free care for two years, and the site is yours.',
    body: 'Small changes and fixes are on us for the first 24 months. The domain, the code and every account are handed over in your name at launch, so you are never stuck with us.',
  },
];

const COVERED = [
  'Small content edits: text, prices, hours, photos',
  'Fixing anything that stops working on the site',
  'Security and platform updates',
  'Backups and keeping the site online',
  'Small layout tweaks to the pages we built',
];

const NOT_COVERED = [
  'Brand-new pages or new features (quoted separately)',
  'A full redesign',
  'Bills paid to other companies: domain name, hosting, paid plugins or licences',
  'Writing copy from scratch, stock photos or photography',
  'Work outside the scope we agreed',
];

const STEPS = [
  {
    n: 'STEP 01',
    title: 'Tell us what you need.',
    body: 'A WhatsApp message or a phone call is enough. What the business does, who the site is for, and one or two sites you like the look of.',
  },
  {
    n: 'STEP 02',
    title: 'You get a plan and a price.',
    body: 'We write down the pages, the features, the price and the launch date, and you get a copy before paying anything. No hourly surprises later.',
  },
  {
    n: 'STEP 03',
    title: 'We design and build it.',
    body: 'You get a private link to watch the site take shape and say what to change. Nothing goes live until you are happy with it.',
  },
  {
    n: 'STEP 04',
    title: 'Launch, handover, two years of care.',
    body: 'We put it on your domain, hand over the logins and accounts, and the free maintenance starts the day it goes live.',
  },
];

const FAQ = [
  {
    q: 'How much will my website cost?',
    a: 'Projects start at KES 20,000. That is for a straightforward site. A shop with payments, or a system with logins, costs more because there is more to build and test. After we talk about what you need, you get one written figure. It does not move unless you ask for more work.',
  },
  {
    q: 'How long does it take to build?',
    a: 'A simple company site usually takes about two to three weeks once we have your text and photos. Larger sites take longer. Either way you get a launch date in writing before we start.',
  },
  {
    q: 'Will the website be mine?',
    a: 'Yes. The domain is registered in your name or transferred to you, and the source code, the hosting login and every account are handed over at launch. If you ever want another developer or another host, you take everything with you.',
  },
  {
    q: 'What does the free maintenance cover?',
    a: 'For 24 months from launch: small text, photo and price changes, fixing anything that breaks, security updates, backups and small tweaks to what we built. New pages, new features and redesigns are quoted separately.',
  },
  {
    q: 'What happens after the two years?',
    a: 'Nothing breaks and nothing is held hostage. You can keep running the site yourself, hand it to your own developer, or stay with us on a small monthly care plan. We will tell you the price a month before the two years end.',
  },
  {
    q: 'Do domain and hosting cost extra?',
    a: 'Yes, and they are paid to whoever provides them, not to us. We can register the domain for you, host the site on our servers, or set it up on an account you already own. You will see those costs before anything is bought.',
  },
  {
    q: 'Can the site be connected to a WhatsApp bot and payments?',
    a: 'It can. We run the WhatsApp bots and the M-PESA and card payment setup on this platform, so the site can use the same pieces. Tell us at the planning stage and we include it in the quote.',
  },
];

export default function WebsitesPage() {
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Website design and development',
    serviceType: 'Website design and development',
    description:
      'Custom websites, online shops and web applications built for Kenyan businesses, with free maintenance for the first two years.',
    provider: {
      '@type': 'Organization',
      name: 'MZAZI TECH INC',
      url: 'https://www.mzazi.shop',
      telephone: '+254741388986',
      email: 'mzazitechinc@gmail.com',
    },
    areaServed: { '@type': 'Country', name: 'Kenya' },
    url: 'https://www.mzazi.shop/websites',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'KES',
      price: String(FROM_KES),
      priceSpecification: {
        '@type': 'PriceSpecification',
        priceCurrency: 'KES',
        minPrice: FROM_KES,
      },
      description: 'Starting price. The final quote depends on the scale of the website.',
    },
  };

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      <section className="wb-head">
        <div className="corp-wrap wb-head-grid">
          <div>
            <span className="eyebrow">Website design &amp; development</span>
            <h1>A website that brings you work, not just compliments.</h1>
            <p className="wb-lead">
              We design and build websites for Kenyan businesses: a clean company site, an online
              shop that takes M-PESA and cards, or a web app with logins and dashboards. You own
              everything at handover, and we look after the site for the first two years at no
              extra cost.
            </p>
            <div className="wb-cta-row">
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <Icons.WhatsApp size={15} /> Start a project on WhatsApp
              </a>
              <Link href="#pricing" className="btn btn-ghost">See pricing</Link>
            </div>
            <div className="wb-pill">
              <b>From KES {FROM_KES.toLocaleString('en-KE')}</b>
              <i />
              <span>Free maintenance for {CARE_MONTHS} months</span>
              <i />
              <span>You own the site</span>
            </div>
          </div>
          <figure className="wb-head-shot">
            <img
              src="/images/code-screen.webp"
              alt="A laptop screen showing code in a dark room"
              width="1400"
              height="934"
              loading="eager"
              decoding="async"
            />
            <figcaption>
              <span>Design &amp; build</span>
              <span>Nairobi, Kenya</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="wb-sec">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">01 / What we build</span>
              <h2>Three kinds of site, one way of working.</h2>
            </div>
            <p>
              Every project starts the same way: a conversation about how customers find you and
              what you need them to do next. Then we pick the shape that fits, not the one that is
              easiest to sell.
            </p>
          </div>
          <div className="wb-kinds">
            {KINDS.map((k) => (
              <article key={k.title} className="wb-kind">
                <span className="wb-kind-icon">{k.icon}</span>
                <h3>{k.title}</h3>
                <p>{k.body}</p>
                <ul>
                  {k.points.map((p) => (
                    <li key={p}><Icons.Check size={13} /> {p}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wb-sec is-band" id="pricing">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">02 / Pricing</span>
              <h2>Starts at KES {FROM_KES.toLocaleString('en-KE')}, and that is a real price.</h2>
            </div>
            <p>
              The starting price covers a proper, custom-built site, not a template with your name
              typed over it. What you actually pay depends on how big the job is; the things that
              move the number are listed here so there are no surprises.
            </p>
          </div>

          <div className="wb-price">
            <div className="wb-price-main">
              <span className="wb-price-label">Projects start from</span>
              <div className="wb-price-figure">KES {FROM_KES.toLocaleString('en-KE')}<span>one-off</span></div>
              <p>
                Final quote depends on the scale of the website you need. One written figure,
                agreed before any work starts.
              </p>
              <div className="wb-price-note">
                INCLUDES {CARE_MONTHS} MONTHS OF MAINTENANCE
                <br />
                AND THE DOMAIN, CODE AND LOGINS IN YOUR NAME
              </div>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                <Icons.WhatsApp size={14} /> Ask for a quote
              </a>
            </div>
            <div className="wb-price-side">
              <h3>What changes the quote</h3>
              <p>Tell us these five things and you can get a close number on the first call.</p>
              <ul className="wb-drivers">
                {DRIVERS.map(([label, text]) => (
                  <li key={label}>
                    <strong>{label}</strong>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="wb-honest">
            <strong style={{ color: 'var(--ink)' }}>The honest part:</strong> nobody builds a site
            with a shop, logins and a booking system for KES 20,000. That price is the starting
            point for a clean, well-made company site. If what you need is bigger, we say so early
            and quote for the real job.
          </p>
        </div>
      </section>

      <section className="wb-sec" id="why">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">03 / Why it pays off</span>
              <h2>What a good website does for a Kenyan business.</h2>
            </div>
            <p>
              A website is not a badge. It is the member of your team that answers questions,
              shows your work and takes orders at any hour, without getting tired.
            </p>
          </div>
          <div className="wb-adv">
            {WHY.map((w) => (
              <div key={w.n} className="wb-adv-row">
                <span className="n">{w.n}</span>
                <h3>{w.title}</h3>
                <p>{w.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wb-sec is-band" id="maintenance">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">04 / After launch</span>
              <h2>Two years of care, included.</h2>
            </div>
            <p>
              A site that nobody updates starts to show its age in months. So every website we
              build comes with {CARE_MONTHS} months of maintenance from the day it goes live. If a
              button stops working, a price changes or a photo needs swapping, you send one
              message and we deal with it. No retainer, no hourly bill.
            </p>
          </div>

          <div className="wb-care-grid">
            <div className="wb-care-card">
              <h3><Icons.CheckCircle size={16} /> Covered for {CARE_MONTHS} months</h3>
              <ul>
                {COVERED.map((c) => (
                  <li key={c}><Icons.Check size={13} /> {c}</li>
                ))}
              </ul>
            </div>
            <div className="wb-care-card is-in">
              <h3><Icons.Info size={16} /> Not included</h3>
              <ul>
                {NOT_COVERED.map((c) => (
                  <li key={c}><Icons.X size={13} /> {c}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="wb-after">
            When the {CARE_MONTHS} months are coming to an end we will tell you before it happens.
            You can carry on yourself, hand the site to any developer you like, or stay with us on
            a small monthly care plan. The site is yours either way, so nothing is held back.
          </p>
        </div>
      </section>

      <section className="wb-sec" id="process">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">05 / How it goes</span>
              <h2>Four steps, and you see the work at every one.</h2>
            </div>
            <p>
              No long forms, no agency run-around. You talk to the person building the site, from
              the first message to the day it goes live.
            </p>
          </div>
          <div className="wb-steps">
            {STEPS.map((s) => (
              <div key={s.n} className="wb-step">
                <span className="n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wb-sec is-band" id="faq">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">06 / Questions</span>
              <h2>The things people ask before they say yes.</h2>
            </div>
            <p>
              If your question is not here, send it on WhatsApp. You will get an answer from the
              person who would build the site, not from a sales script.
            </p>
          </div>
          <div className="wb-faq">
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="wb-close">
        <div className="corp-wrap">
          <div className="wb-close-box">
            <div>
              <h2>Got a business and no website yet?</h2>
              <p>
                Send a message with what you do. You will get a straight answer on what the site
                needs, what it will cost and how long it will take.
              </p>
            </div>
            <div className="wb-close-actions">
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <Icons.WhatsApp size={15} /> WhatsApp +254 743 177 847
              </a>
              <a href="tel:+254741388986" className="btn btn-ghost">
                <Icons.Phone size={14} /> Call +254 741 388 986
              </a>
              <a href="mailto:mzazitechinc@gmail.com?subject=Website%20project" className="btn btn-ghost">
                <Icons.Mail size={14} /> Email us
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
