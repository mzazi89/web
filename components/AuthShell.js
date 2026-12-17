'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import PaymentLogos from '@/components/PaymentLogos';

// MZAZI TECH — chrome shared by /login, /signup and the recovery screens.
//
// Two columns on desktop: the form on the left, a short company note on the
// right so a sign-in wall still feels like part of the same company. On a
// phone the note steps below the form.

export default function AuthShell({
  title,
  subtitle,
  maxWidth = 400,
  children,
  footer = null,
}) {
  return (
    <div className="auth-corp">
      <div className="corp-wrap auth-grid">
        <div className="auth-main" style={{ maxWidth }}>
          <Link href="/" aria-label="MZAZI TECH home" className="auth-logo">
            <Logo size={30} withText />
          </Link>
          <h1 className="auth-title">{title}</h1>
          {subtitle ? <p className="auth-sub">{subtitle}</p> : null}
          {children}
          {footer}
        </div>

        <aside className="auth-aside" aria-label="About MZAZI TECH">
          <span className="eyebrow">MZAZI TECH INC</span>
          <h2>Hosting, WhatsApp automation and APIs from one account.</h2>
          <ul className="auth-points">
            <li>
              Pay from a KES wallet — phone, card or invoice.
              <PaymentLogos size="sm" label="Payment methods accepted" />
            </li>
            <li>Panels and VPS provisioned when payment clears.</li>
            <li>API keys, bot devices and invoices in one dashboard.</li>
          </ul>
          <figure className="auth-shot">
            <img
              src="/images/code-screen.webp"
              alt="A laptop showing source code in a dim room"
              width="1400"
              height="934"
              loading="lazy"
              decoding="async"
            />
            <figcaption>Built and operated in Nairobi, Kenya.</figcaption>
          </figure>
          <div className="auth-aside-foot">
            <span>Need a hand?</span>
            <a href="https://wa.me/254741388986" target="_blank" rel="noopener noreferrer">WhatsApp +254 741 388 986</a>
            <a href="mailto:mzazitechinc@gmail.com">mzazitechinc@gmail.com</a>
          </div>
        </aside>
      </div>
    </div>
  );
}
