'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// MZAZI TECH — Tawk.to live chat.
//
// Loads the widget the same way Tawk.to's own snippet does (a plain script
// injected into the document) so the dashboard's widget settings, triggers and
// offline form all behave as configured there. Replaces the in-house
// components/ChatWidget.js bubble that used to sit in this spot.
//
// The widget is hidden on the auth screens, where a floating chat button gets
// in the way of the form, and it is told who the signed-in visitor is so
// Tawk.to shows their name instead of "Visitor".

const PROPERTY_ID = '6b24662ec6ede343b398ace7';
const WIDGET_ID = '1ka32ua2q';
const SRC = `https://embed.tawk.to/${PROPERTY_ID}/${WIDGET_ID}`;

const HIDDEN = ['/login', '/signup', '/forgot-password', '/community'];

function applyVisibility(path) {
  const api = window.Tawk_API;
  if (!api || typeof api.hideWidget !== 'function') return;
  const hide = HIDDEN.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  if (hide) {
    api.hideWidget();
  } else if (typeof api.showWidget === 'function') {
    api.showWidget();
  }
}

export default function TawkTo() {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const loaded = useRef(false);

  // Load the widget once, after the page is interactive.
  useEffect(() => {
    if (loaded.current || window.Tawk_API?.$_loaded) return undefined;
    loaded.current = true;

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    // Lift the bubble clear of the mobile quick-navigation bar (it is fixed to
    // the bottom and is about 55px tall) and keep the desktop corner matching
    // the old support button: 22px from the right and bottom edges.
    window.Tawk_API.customStyle = {
      visibility: {
        desktop: { position: 'br', xOffset: 22, yOffset: 22 },
        mobile: { position: 'br', xOffset: 14, yOffset: 72 },
      },
    };

    // Tawk.to calls onLoad once the widget is ready. At that point the API
    // object exists, so visibility and visitor details can be applied safely.
    window.Tawk_API.onLoad = () => {
      applyVisibility(pathRef.current);
      const visitor = window.__mzaziTawkVisitor;
      if (visitor && typeof window.Tawk_API.setAttributes === 'function') {
        window.Tawk_API.setAttributes(visitor, () => {});
      }
    };

    const s1 = document.createElement('script');
    const s0 = document.getElementsByTagName('script')[0];
    s1.async = true;
    s1.src = SRC;
    s1.charset = 'UTF-8';
    s1.setAttribute('crossorigin', '*');
    if (s0 && s0.parentNode) s0.parentNode.insertBefore(s1, s0);
    else document.head.appendChild(s1);

    return undefined;
  }, []);

  // Tell Tawk.to who is signed in, so the agent sees a name and email rather
  // than an anonymous visitor. Harmless for guests.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = res.ok ? await res.json() : null;
        const user = data?.user;
        if (cancelled || !user?.email) return;
        const name = [user.firstname, user.lastname].filter(Boolean).join(' ').trim();
        window.__mzaziTawkVisitor = { name: name || user.email, email: user.email };
        if (window.Tawk_API?.$_loaded && typeof window.Tawk_API.setAttributes === 'function') {
          window.Tawk_API.setAttributes(window.__mzaziTawkVisitor, () => {});
        }
      } catch {
        /* guests and offline builds simply stay anonymous */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Route changes: hide on the auth screens, show everywhere else.
  useEffect(() => {
    applyVisibility(pathname);
  }, [pathname]);

  return null;
}
