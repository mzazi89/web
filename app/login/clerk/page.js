'use client';

import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';
import { useClerkAppearance } from '@/lib/clerkAppearance';
import ClerkAuthShell from '@/components/ClerkAuthShell';

// MZAZI TECH — sign in. Clerk owns the flow; the page owns the look.
export default function LoginPage() {
  const appearance = useClerkAppearance();

  return (
    <ClerkAuthShell
      title="Welcome back"
      subtitle="Sign in to your dashboard, wallet and API keys."
      footer={
        <>
          <span style={{ fontSize: 13.5, color: 'var(--muted, #4B5A73)' }}>
            New to MZAZI?{' '}
            <Link href="/signup" style={linkStyle}>
              Create an account
            </Link>
          </span>
          <Link href="/login" style={quietLinkStyle}>
            Use email &amp; password (faster)
          </Link>
        </>
      }
    >
      <SignIn
        routing="hash"
        signUpUrl="/signup"
        forceRedirectUrl="/api/auth/clerk-sync?next=/dashboard"
        appearance={appearance}
      />
    </ClerkAuthShell>
  );
}

const linkStyle = {
  color: 'var(--brand, #1D4ED8)',
  fontWeight: 600,
  textDecoration: 'none',
};

const quietLinkStyle = {
  fontSize: 12.5,
  color: 'var(--dim, #5A6880)',
  textDecoration: 'none',
  opacity: 0.9,
};
