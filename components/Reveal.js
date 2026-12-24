'use client';

// MZAZI TECH — scroll reveal, site-wide.
//
// Mounted once in the root layout. Finds the usual content blocks inside
// <main> (cards, page headers, panels, homepage blocks), marks them
// `.anim-reveal` and adds `.is-in` when they scroll into view. A mutation
// observer picks up cards that arrive later from client-side data fetches.
// Skipped entirely when the visitor prefers reduced motion.

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const SELECTORS = [
  'main .page-head',
  'main .card',
  'main .mkt-card',
  'main .wp-card',
  'main .kpi',
  'main .ab-block',
  'main .dash-panel',
  'main .hx-card',
  'main .hx-shot',
  'main .hx-fact',
  'main .hx-ticket',
  'main .hx-faq details',
  '.corp-footer-cta',
];

export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let observer;
    let mutationObserver;
    let timer;

    const attach = () => {
      const nodes = document.querySelectorAll(SELECTORS.join(','));
      nodes.forEach((el) => {
        if (el.dataset.reveal) return;
        el.dataset.reveal = '1';
        el.classList.add('anim-reveal');
        const parent = el.parentElement;
        if (parent) {
          const seen = [...parent.children].filter((c) => c.dataset && c.dataset.reveal);
          const idx = Math.max(0, seen.indexOf(el));
          el.style.setProperty('--d', `${Math.min(idx, 6) * 70}ms`);
        }
        if (observer) observer.observe(el);
      });
    };

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );

    attach();

    mutationObserver = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(attach, 140);
    });
    const main = document.querySelector('main');
    if (main) mutationObserver.observe(main, { childList: true, subtree: true });

    return () => {
      if (observer) observer.disconnect();
      if (mutationObserver) mutationObserver.disconnect();
      clearTimeout(timer);
      // let a remount (React StrictMode in dev) observe the same nodes again
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        delete el.dataset.reveal;
      });
    };
  }, [pathname]);

  return null;
}
