'use client';

// MZAZI TECH — website packages + simple booking form (/websites).
//
// Four packages priced against what Kenyan agencies charge for custom builds
// (Starter ~25k, Business ~50k, Shop ~100k, custom from ~180k). The form asks
// for four things — package, name, WhatsApp number, business — saves the
// booking to the database and hands over to WhatsApp with the reference
// pre-filled. No payment is taken here.

import { useRef, useState } from 'react';
import { Icons } from '@/components/ui';

export const PACKAGES = [
  {
    key: 'starter',
    name: 'Starter',
    price: 25000,
    prefix: '',
    tagline: 'A clean company site',
    body: 'The site most businesses actually need: who you are, what you do, photos of your work and a way to reach you.',
    points: ['Up to 5 pages', 'Phone-first custom design', 'WhatsApp button & contact form', 'Google-ready basics', '24 months of care'],
    badge: '',
  },
  {
    key: 'business',
    name: 'Business',
    price: 50000,
    prefix: '',
    tagline: 'More pages, more proof',
    body: 'For a business that wants to show its work and be found: a fuller site with a gallery, reviews and news.',
    points: ['Up to 10 pages', 'Photo gallery & customer reviews', 'News / blog section', 'Google Maps, profile & analytics', 'Speed and SEO pass', '24 months of care'],
    badge: 'Most picked',
  },
  {
    key: 'shop',
    name: 'Shop',
    price: 100000,
    prefix: '',
    tagline: 'Sell online',
    body: 'A shop that keeps selling after you close: products, delivery options and checkout that takes M-PESA and cards.',
    points: ['Up to 100 products', 'M-PESA, Airtel Money & card checkout', 'Cart, delivery zones & order notes', 'Orders to WhatsApp or email', 'Admin training at handover', '24 months of care'],
    badge: '',
  },
  {
    key: 'custom',
    name: 'Custom',
    price: 180000,
    prefix: 'From',
    tagline: 'Web apps & portals',
    body: 'Logins, bookings, dashboards or a system your staff use. Built on the same stack as this site, quoted in writing.',
    points: ['User accounts and roles', 'Bookings, records & payments', 'Integrations: API, bots, SMS, email', 'Reports you can export', 'Written scope and launch date'],
    badge: '',
  },
];

const WA_NUMBER = '254743177847';

function formatKes(n) {
  return `KES ${Number(n).toLocaleString('en-KE')}`;
}

function normalisePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  let d = digits;
  if (d.startsWith('0')) d = `254${d.slice(1)}`;
  else if (d.startsWith('7') || d.startsWith('1')) d = `254${d}`;
  return /^254(7\d{8}|1\d{8})$/.test(d) ? d : '';
}

function waLink(pkg, reference, name, business, notes) {
  const price = pkg.key === 'custom' ? `from ${formatKes(pkg.price)}` : formatKes(pkg.price);
  const lines = [
    `Hi MZAZI TECH, I have just booked a website${reference ? ` (${reference})` : ''}.`,
    `Package: ${pkg.name} — ${price}`,
    `Name: ${name}`,
  ];
  if (business) lines.push(`Business: ${business}`);
  if (notes) lines.push(`Notes: ${notes}`);
  lines.push('Please confirm the next steps.');
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export default function WebsiteBooking() {
  const [pkgKey, setPkgKey] = useState('starter');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [business, setBusiness] = useState('');
  const [notes, setNotes] = useState('');
  const [trap, setTrap] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);
  const formRef = useRef(null);

  const pkg = PACKAGES.find((p) => p.key === pkgKey) || PACKAGES[0];

  const choose = (key) => {
    setPkgKey(key);
    setStatus('idle');
    setError('');
    setBooking(null);
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const input = formRef.current.querySelector('input[name="wbk-name"]');
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 420);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (trap) { setStatus('done'); return; }
    if (name.trim().length < 2) { setError('Please tell us your name.'); return; }
    if (!normalisePhone(phone)) { setError('Enter a valid Kenyan WhatsApp number, e.g. 0712 345 678.'); return; }
    setStatus('sending');
    try {
      const res = await fetch('/api/website-bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package: pkg.key, name: name.trim(), phone, business: business.trim(), notes: notes.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save your booking.');
      setBooking({ ...data, packageName: pkg.name, price: pkg.price, prefix: pkg.prefix });
      setStatus('done');
      if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setStatus('error');
      setError(err.message || 'Could not save your booking. Please try again or message us on WhatsApp.');
    }
  };

  const reset = () => {
    setStatus('idle');
    setBooking(null);
    setError('');
  };

  return (
    <>
      <section className="wb-sec is-band" id="pricing">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">02 / Packages &amp; prices</span>
              <h2>Four packages. One clear price each.</h2>
            </div>
            <p>
              Priced in line with what Kenyan agencies charge for custom work — a Starter site from
              KES 25,000 up to a full online shop at KES 100,000 — but built, hosted and looked
              after by the same small team. Every package includes 24 months of care and you own
              everything at handover.
            </p>
          </div>

          <div className="wbk-packs">
            {PACKAGES.map((p) => (
              <article key={p.key} className={`wbk-pack${p.key === 'business' ? ' is-featured' : ''}${pkgKey === p.key ? ' is-chosen' : ''}`}>
                {p.badge && <span className="wbk-pack-badge">{p.badge}</span>}
                <h3 className="wbk-pack-name">{p.name}</h3>
                <p className="wbk-pack-tag">{p.tagline}</p>
                <div className="wbk-pack-price">
                  {p.prefix && <small>{p.prefix}</small>}
                  {formatKes(p.price)}
                  {p.key !== 'custom' && <span>one-off</span>}
                </div>
                <p className="wbk-pack-body">{p.body}</p>
                <ul className="wbk-pack-list">
                  {p.points.map((pt) => (
                    <li key={pt}><Icons.Check size={13} /> {pt}</li>
                  ))}
                </ul>
                <button type="button" className="wbk-choose" onClick={() => choose(p.key)}>
                  Choose {p.name}
                  <Icons.ArrowRight size={14} />
                </button>
              </article>
            ))}
          </div>

          <p className="wbk-note">
            <strong>What is not in the price:</strong> the domain name and hosting are paid to the
            provider (hosting on our panel starts at KES 100/month). Bigger jobs — extra pages,
            extra integrations, copywriting or photography — are quoted in writing before any work
            starts, so the number does not move.
          </p>
        </div>
      </section>

      <section className="wb-sec" id="book">
        <div className="corp-wrap">
          <div className="wb-sec-head">
            <div>
              <span className="wb-idx">03 / Book your website</span>
              <h2>Book in four fields. No payment now.</h2>
            </div>
            <p>
              Pick a package, leave your WhatsApp number and we reply within two hours on a working
              day (Mon–Fri 8:00–17:30, Sat 8:00–13:00 EAT). We confirm the scope, the launch date
              and how to pay — nothing is charged on this form.
            </p>
          </div>

          <div className="wbk-book">
            <aside className="wbk-summary" aria-live="polite">
              <span className="wbk-summary-kicker">Your selection</span>
              <h3>{pkg.name}</h3>
              <p className="wbk-summary-tag">{pkg.tagline}</p>
              <div className="wbk-summary-price">
                {pkg.prefix && <small>{pkg.prefix}</small>}
                {formatKes(pkg.price)}
                {pkg.key !== 'custom' && <span>one-off</span>}
              </div>
              <ul>
                {pkg.points.map((pt) => (
                  <li key={pt}><Icons.Check size={13} /> {pt}</li>
                ))}
              </ul>
              <p className="wbk-summary-foot">
                No payment now. You get a written scope and a launch date before anything starts.
              </p>
            </aside>

            <div className="wbk-form-card" ref={formRef}>
              {status === 'done' && booking ? (
                <div className="wbk-done">
                  <span className="wbk-done-icon"><Icons.CheckCircle size={22} /></span>
                  <h3>Booking received.</h3>
                  <p>
                    Your reference is <strong>{booking.reference}</strong>. We have saved your
                    booking for the <strong>{booking.packageName}</strong> package
                    ({booking.prefix ? 'from ' : ''}{formatKes(booking.price)}). Tap below to open
                    WhatsApp with your details ready to send — that is the fastest way to get a
                    reply.
                  </p>
                  <div className="wbk-done-actions">
                    <a
                      href={booking.whatsapp || waLink(pkg, booking.reference, name, business, notes)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      <Icons.WhatsApp size={15} /> Send on WhatsApp
                    </a>
                    <button type="button" className="btn btn-ghost" onClick={reset}>
                      Make another booking
                    </button>
                  </div>
                  <p className="wbk-done-small">
                    Keep the reference <strong>{booking.reference}</strong> — quote it when you call
                    or message us.
                  </p>
                </div>
              ) : (
                <form className="wbk-form" onSubmit={submit} noValidate>
                  <p className="wbk-form-title">Book a website</p>

                  <fieldset className="wbk-fieldset">
                    <legend>1. Which package?</legend>
                    <div className="wbk-pills" role="radiogroup" aria-label="Package">
                      {PACKAGES.map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          role="radio"
                          aria-checked={pkgKey === p.key}
                          className={`wbk-pill${pkgKey === p.key ? ' is-on' : ''}`}
                          onClick={() => setPkgKey(p.key)}
                        >
                          {p.name} · {p.prefix ? 'from ' : ''}{formatKes(p.price)}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="wbk-row">
                    <div className="wbk-field">
                      <label htmlFor="wbk-name">2. Your name</label>
                      <input
                        id="wbk-name"
                        name="wbk-name"
                        className="input"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Jane Wanjiku"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="wbk-field">
                      <label htmlFor="wbk-phone">3. WhatsApp number</label>
                      <input
                        id="wbk-phone"
                        name="wbk-phone"
                        className="input"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="0712 345 678"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="wbk-field">
                    <label htmlFor="wbk-business">Business name <em>(optional)</em></label>
                    <input
                      id="wbk-business"
                      name="wbk-business"
                      className="input"
                      type="text"
                      autoComplete="organization"
                      placeholder="e.g. Wanjiku Fresh Produce"
                      value={business}
                      onChange={(e) => setBusiness(e.target.value)}
                    />
                  </div>

                  <div className="wbk-field">
                    <label htmlFor="wbk-notes">What should the site do? <em>(optional)</em></label>
                    <textarea
                      id="wbk-notes"
                      name="wbk-notes"
                      className="input"
                      rows={3}
                      placeholder="e.g. Show our services, take bookings on WhatsApp, and let customers see prices."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <input
                    type="text"
                    name="wbk-website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="wbk-trap"
                    value={trap}
                    onChange={(e) => setTrap(e.target.value)}
                  />

                  {error && <p className="wbk-err" role="alert">{error}</p>}

                  <div className="wbk-submit-row">
                    <button type="submit" className="btn btn-primary wbk-submit" disabled={status === 'sending'}>
                      {status === 'sending' ? 'Saving your booking…' : `Book ${pkg.name} — ${pkg.prefix ? 'from ' : ''}${formatKes(pkg.price)}`}
                      {status !== 'sending' && <Icons.ArrowRight size={15} />}
                    </button>
                    <p className="wbk-submit-note">
                      Free to book. No payment on this form.
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
