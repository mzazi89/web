'use client';

import Link from 'next/link';
import { SignUp } from '@clerk/nextjs';
import { useClerkAppearance } from '@/lib/clerkAppearance';

// MZAZI TECH — create an account.
//
// Same treatment as /login: Clerk owns the flow, this page owns the look.
export default function SignupPage() {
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
          Create your account
        </h1>

        <p style={{ margin: '0 0 26px', fontSize: 15, color: 'var(--muted, #4B5A73)' }}>
          One account for hosting, bots, your wallet and the developer API.
        </p>

        <SignUp
          routing="hash"
          signInUrl="/login"
          forceRedirectUrl="/api/auth/clerk-sync?next=/dashboard"
          appearance={appearance}
        />

        <p style={{ margin: '22px 0 0', fontSize: 14, color: 'var(--muted, #4B5A73)' }}>
          Already have an account?{' '}
          <Link
            href="/login"
            style={{ color: 'var(--brand, #1D4ED8)', fontWeight: 600, textDecoration: 'none' }}
          >
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
