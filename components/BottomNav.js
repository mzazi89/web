'use client';

// MZAZI TECH — phone bottom bar.
//
// Replaces the old 19-chip scrolling rail. Five destinations, fixed, no
// horizontal scroll. Hidden on sign-in screens and on desktop.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icons } from '@/components/ui';
import { DOCK } from '@/lib/nav';

const ICONS = {
  home: Icons.Home,
  server: Icons.Server,
  code: Icons.Code,
  cloud: Icons.Cloud,
  dashboard: Icons.Dashboard,
};

const HIDDEN = ['/login', '/signup', '/forgot-password'];

export default function BottomNav() {
  const pathname = usePathname();
  if (HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  const isActive = (href) => {
    if (href === '/') return pathname === '/';
    if (href === '/dashboard') return pathname.startsWith('/dashboard') || pathname === '/account';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="corp-mobbar no-print" aria-label="Quick navigation">
      {DOCK.map((item) => {
        const Icon = ICONS[item.icon] || Icons.Home;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`corp-mobbar-link${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={17} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
