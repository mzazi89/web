'use client';

// MZAZI TECH — main navigation.
//
// A slim utility strip sits above a sticky header. The primary nav has five
// destinations; the four with a `columns` definition open a full-width mega
// sheet (hover on pointer devices, click or keyboard everywhere). Phones get a
// full-height drawer with large serif rows and accordions, plus the floating
// dock from BottomNav. Everything reads from lib/nav.js.

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Logo from './Logo';
import { fmtKes } from '@/lib/currency';
import { MENU, isActive } from '@/lib/nav';
import { ThemeToggle, Icons } from '@/components/ui';

const CONTACT = {
  whatsapp: '254743177847',
  whatsappDisplay: '+254 743 177 847',
  phone: '254741388986',
  phoneDisplay: '+254 741 388 986',
};

function groupIsActive(pathname, item) {
  if (item.href) return isActive(pathname, item.href);
  return (item.columns || []).some((col) => col.links.some((l) => isActive(pathname, l.href)));
}

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [ready, setReady] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openAcc, setOpenAcc] = useState(null);
  const navRef = useRef(null);
  const accountRef = useRef(null);
  const hoverTimer = useRef(null);
  const hoverOpened = useRef(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setDrawerOpen(false);
    setOpenMenu(null);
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
      if (navRef.current && !navRef.current.contains(e.target)) setOpenMenu(null);
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpenMenu(null); setAccountOpen(false); setDrawerOpen(false); }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, []);

  const hoverOpen = useCallback((label) => {
    if (typeof window === 'undefined' || !window.matchMedia('(hover: hover)').matches) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverOpened.current = label;
    setOpenMenu(label);
  }, []);

  const hoverClose = useCallback(() => {
    if (typeof window === 'undefined' || !window.matchMedia('(hover: hover)').matches) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => { setOpenMenu(null); hoverOpened.current = null; }, 160);
  }, []);

  const openDrawer = () => {
    const active = MENU.find((m) => m.columns && groupIsActive(pathname, m));
    setOpenAcc(active ? active.label : null);
    setDrawerOpen(true);
  };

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

  const activeMenu = openMenu ? MENU.find((m) => m.label === openMenu) : null;

  return (
    <>
      {/* Utility strip — scrolls away, header stays */}
      <div className="corp-utility no-print">
        <div className="corp-wrap corp-utility-inner">
          <span className="corp-utility-note">MZAZI TECH INC · Nairobi, Kenya</span>
          <div className="corp-utility-links">
            <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer">
              WhatsApp {CONTACT.whatsappDisplay}
            </a>
            <span className="corp-utility-hours">Mon–Fri 08:00–17:30 EAT</span>
            <Link href="/api/status">System status</Link>
            <Link href="/help">Help</Link>
          </div>
        </div>
      </div>

      <header className="corp-header no-print">
        <div className="corp-wrap corp-header-inner">
          <Link href="/" className="corp-brand" aria-label="MZAZI TECH — home">
            <Logo size={30} withText />
          </Link>

          <div className="corp-nav-wrap" ref={navRef} onMouseLeave={hoverClose}>
            <nav className="corp-nav" aria-label="Primary">
              {MENU.map((item) => {
                const active = groupIsActive(pathname, item);
                if (!item.columns) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={`corp-nav-link${active ? ' is-active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                      onMouseEnter={() => setOpenMenu(null)}
                    >
                      {item.label}
                    </Link>
                  );
                }
                const open = openMenu === item.label;
                return (
                  <div
                    key={item.label}
                    className={`corp-nav-item${open ? ' is-open' : ''}`}
                    onMouseEnter={() => hoverOpen(item.label)}
                  >
                    <button
                      type="button"
                      className={`corp-nav-link corp-nav-trigger${open ? ' is-open' : ''}${active ? ' is-active' : ''}`}
                      aria-expanded={open}
                      aria-controls="corp-mega"
                      onClick={() => {
                        // a click that follows a hover-open keeps the sheet open
                        if (hoverOpened.current === item.label) { hoverOpened.current = null; return; }
                        setOpenMenu((o) => (o === item.label ? null : item.label));
                      }}
                    >
                      {item.label}
                      <Icons.ChevronDown size={13} />
                    </button>
                  </div>
                );
              })}
            </nav>

            {activeMenu?.columns && (
              <div className="corp-mega" id="corp-mega" role="menu" aria-label={`${activeMenu.label} menu`}>
                <div className="corp-wrap corp-mega-inner">
                  {activeMenu.columns.map((col) => (
                    <div key={col.title} className="corp-mega-col">
                      <p className="corp-mega-title">{col.title}</p>
                      {col.links.map((l) => (
                        <Link key={l.href} href={l.href} className="corp-mega-link" role="menuitem">
                          <span>{l.label}</span>
                          {l.desc && <small>{l.desc}</small>}
                        </Link>
                      ))}
                    </div>
                  ))}
                  {activeMenu.aside && (
                    <aside className="corp-mega-aside">
                      <p className="corp-mega-kicker">{activeMenu.aside.kicker}</p>
                      <strong>{activeMenu.aside.title}</strong>
                      <p>{activeMenu.aside.text}</p>
                      <Link href={activeMenu.aside.href} className="corp-mega-cta" role="menuitem">
                        {activeMenu.aside.cta} <Icons.ArrowRight size={14} />
                      </Link>
                    </aside>
                  )}
                </div>
              </div>
            )}
          </div>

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
              onClick={openDrawer}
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
                {MENU.map((item) => {
                  if (!item.columns) {
                    const active = isActive(pathname, item.href);
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        className={`corp-drawer-link${active ? ' is-active' : ''}`}
                        onClick={() => setDrawerOpen(false)}
                      >
                        {item.label}
                        <Icons.ArrowRight size={17} />
                      </Link>
                    );
                  }
                  const open = openAcc === item.label;
                  return (
                    <div key={item.label} className={`corp-drawer-acc${open ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="corp-drawer-acc-btn"
                        aria-expanded={open}
                        onClick={() => setOpenAcc((o) => (o === item.label ? null : item.label))}
                      >
                        <span>{item.label}</span>
                        <i aria-hidden="true">{open ? '−' : '+'}</i>
                      </button>
                      {open && (
                        <div className="corp-drawer-acc-panel">
                          {item.columns.map((col) => (
                            <div key={col.title}>
                              <p className="corp-drawer-label">{col.title}</p>
                              {col.links.map((l) => (
                                <Link
                                  key={l.href}
                                  href={l.href}
                                  className={`corp-drawer-sublink${isActive(pathname, l.href) ? ' is-active' : ''}`}
                                  onClick={() => setDrawerOpen(false)}
                                >
                                  {l.label}
                                </Link>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              <div className="corp-drawer-contact">
                <p className="corp-drawer-label">Talk to us</p>
                <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer">
                  WhatsApp {CONTACT.whatsappDisplay}
                </a>
                <a href={`tel:+${CONTACT.phone}`}>Calls &amp; SMS {CONTACT.phoneDisplay}</a>
                <span>Mon–Fri 08:00–17:30 · Sat 08:00–13:00 EAT</span>
              </div>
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
