'use client';

// MZAZI TECH — main navigation (corporate dark).
//
// Seven primary links + a grouped "More" panel, sign-in / account controls,
// and a slide-in drawer on phones. Reads the directory from lib/nav.js.

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Logo from './Logo';
import { fmtKes } from '@/lib/currency';
import { PRIMARY, NAV_GROUPS, isActive } from '@/lib/nav';
import { ThemeToggle, Icons } from '@/components/ui';

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [ready, setReady] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const moreRef = useRef(null);
  const accountRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setDrawerOpen(false);
    setMoreOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [drawerOpen]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = res.ok ? await res.json() : null;
        if (cancelled) return;
        if (data?.user) {
          setUser(data.user);
          const wr = await fetch('/api/wallet/balance');
          const wd = wr.ok ? await wr.json() : null;
          if (!cancelled && wd) setWallet(wd.balance);
        } else {
          setUser(null);
          setWallet(null);
        }
      } catch {
        if (!cancelled) { setUser(null); setWallet(null); }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, [pathname]);

  useEffect(() => {
    const onDown = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setWallet(null);
      setDrawerOpen(false);
      router.push('/');
      router.refresh();
    } catch { /* the button simply stays usable */ }
  };

  const name = user
    ? (user.firstname ? `${user.firstname} ${user.lastname || ''}`.trim() : user.email)
    : '';

  return (
    <>
      <header className="corp-header no-print">
        <div className="corp-wrap corp-header-inner">
          <Link href="/" className="corp-brand" aria-label="MZAZI TECH — home">
            <Logo size={30} withText />
          </Link>

          <nav className="corp-nav" aria-label="Primary">
            {PRIMARY.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`corp-nav-link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {l.label}
                </Link>
              );
            })}

            <div className="corp-more" ref={moreRef}>
              <button
                type="button"
                className={`corp-nav-link corp-more-btn${moreOpen ? ' is-open' : ''}`}
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((o) => !o)}
              >
                More
                <Icons.ChevronDown size={13} />
              </button>
              {moreOpen && (
                <div className="corp-mega" role="menu">
                  {NAV_GROUPS.map((group) => (
                    <div key={group.title} className="corp-mega-col">
                      <p className="corp-mega-title">{group.title}</p>
                      {group.links.map((l) => (
                        <Link key={l.href} href={l.href} className="corp-mega-link" role="menuitem">
                          <span>{l.label}</span>
                          <small>{l.desc}</small>
                        </Link>
                      ))}
                    </div>
                  ))}
                  <div className="corp-mega-foot">
                    <Link href="/company">Company &amp; ownership</Link>
                    <span>Nairobi, Kenya</span>
                  </div>
                </div>
              )}
            </div>
          </nav>

          <div className="corp-header-right">
            <ThemeToggle />
            {!ready ? (
              <span className="corp-header-skel" aria-hidden="true" />
            ) : user ? (
              <div className="corp-account" ref={accountRef}>
                <Link href="/dashboard" className="corp-btn corp-btn-solid corp-btn-sm">Dashboard</Link>
                <button
                  type="button"
                  className="corp-account-btn"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((o) => !o)}
                >
                  <span className="corp-avatar">{(user.firstname || user.email || 'M')[0].toUpperCase()}</span>
                  <span className="corp-account-name">{user.firstname || 'Account'}</span>
                  <Icons.ChevronDown size={13} />
                </button>
                {accountOpen && (
                  <div className="corp-menu" role="menu">
                    <div className="corp-menu-head">
                      <strong>{name}</strong>
                      <span>{user.email}</span>
                      {wallet !== null && <em>{fmtKes(wallet)} balance</em>}
                    </div>
                    <Link href="/dashboard" className="corp-menu-item" role="menuitem">Overview</Link>
                    <Link href="/dashboard/wallet" className="corp-menu-item" role="menuitem">Wallet &amp; payments</Link>
                    <Link href="/dashboard/services" className="corp-menu-item" role="menuitem">My services</Link>
                    <Link href="/account" className="corp-menu-item" role="menuitem">Account settings</Link>
                    <button type="button" className="corp-menu-item is-danger" role="menuitem" onClick={logout}>
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="corp-btn corp-btn-ghost corp-btn-sm">Sign in</Link>
                <Link href="/signup" className="corp-btn corp-btn-solid corp-btn-sm">Create account</Link>
              </>
            )}
            <button
              type="button"
              className="corp-burger"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
            >
              <Icons.Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div className="corp-drawer-layer">
          <button
            type="button"
            className="corp-drawer-scrim"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="corp-drawer" role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="corp-drawer-head">
              <Link href="/" onClick={() => setDrawerOpen(false)} aria-label="MZAZI TECH — home">
                <Logo size={28} withText />
              </Link>
              <button type="button" className="corp-icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
                <Icons.X size={16} />
              </button>
            </div>

            <div className="corp-drawer-body">
              {user && (
                <div className="corp-drawer-user">
                  <span className="corp-avatar">{name[0]?.toUpperCase()}</span>
                  <span>
                    <strong>{name}</strong>
                    <small>{wallet !== null ? fmtKes(wallet) : user.email}</small>
                  </span>
                </div>
              )}

              <nav aria-label="Mobile">
                <p className="corp-drawer-label">Navigate</p>
                {PRIMARY.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`corp-drawer-link${isActive(pathname, l.href) ? ' is-active' : ''}`}
                    onClick={() => setDrawerOpen(false)}
                  >
                    {l.label}
                  </Link>
                ))}
                {NAV_GROUPS.map((group) => (
                  <div key={group.title} className="corp-drawer-group">
                    <p className="corp-drawer-label">{group.title}</p>
                    {group.links.map((l) => (
                      <Link key={l.href} href={l.href} className="corp-drawer-link" onClick={() => setDrawerOpen(false)}>
                        {l.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </nav>
            </div>

            <div className="corp-drawer-foot">
              {user ? (
                <>
                  <Link href="/dashboard" className="corp-btn corp-btn-solid" onClick={() => setDrawerOpen(false)}>Dashboard</Link>
                  <button type="button" className="corp-btn corp-btn-ghost" onClick={logout}>Sign out</button>
                </>
              ) : (
                <>
                  <Link href="/login" className="corp-btn corp-btn-ghost" onClick={() => setDrawerOpen(false)}>Sign in</Link>
                  <Link href="/signup" className="corp-btn corp-btn-solid" onClick={() => setDrawerOpen(false)}>Create account</Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
