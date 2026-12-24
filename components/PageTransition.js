'use client';

// MZAZI TECH — per-route entrance animation.
//
// Keying the wrapper on the pathname remounts it on every navigation, so the
// CSS `page-in` animation plays for each page (including back/forward).

import { usePathname } from 'next/navigation';

export default function PageTransition({ children }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="page-anim">
      {children}
    </div>
  );
}
