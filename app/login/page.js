'use client';

import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';
import { useClerkAppearance } from '@/lib/clerkAppearance';

// MZAZI TECH — sign in.
//
// Clerk handles credentials, verification and the session, but none of its
// stock UI is rendered: the card is stripped to nothing, the header is replaced
// by this page's own copy, and every control is themed from the site palette so
// light and dark mode both look native.
export default function LoginPage() {
  const appearance = useClerkAppearance();

  return (
    <section className="corp-section" style={{ paddingBlock: 'clamp(28px, 6vw, 64px)' }}>
      <div style={{ width: '100%', maxWidth: 440, margin: '0 auto', padding: '0 20px' }}>
        <p
          style={{
            margin: 0,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: 'var(--brand, #1D4ED8)',
          }}
        >
          MZAZI TECH
        </p>

        <h1
          style={{
            margin: '10px 0 6px',
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(28px, 6vw, 34px)',
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--ink, #070B14)',
          }}
        >
          Welcome back
        </h1>

        <p style={{ margin: '0 0 26px', fontSize: 15, color: 'var(--muted, #4B5A73)' }}>
          Sign in to your dashboard, wallet and API keys.
        </p>

        <SignIn
          routing="hash"
          signUpUrl="/signup"
          forceRedirectUrl="/api/auth/clerk-sync?next=/dashboard"
          appearance={appearance}
        />

        <p style={{ margin: '22px 0 0', fontSize: 14, color: 'var(--muted, #4B5A73)' }}>
          New to MZAZI?{' '}
          <Link
            href="/signup"
            style={{ color: 'var(--brand, #1D4ED8)', fontWeight: 600, textDecoration: 'none' }}
          >
            Create an account
          </Link>
        </p>

        <p
          style={{
            margin: '12px 0 0',
            fontSize: 13,
            color: 'var(--dim, var(--muted, #4B5A73))',
            opacity: 0.85,
          }}
        >
          Signed up before 2026?{' '}
          <Link href="/login/password" style={{ color: 'inherit', textDecoration: 'underline' }}>
            Use your email &amp; password
          </Link>
        </p>
      </div>
    </section>
  );
}
