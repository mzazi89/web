'use client';

import Link from 'next/link';
import { SignUp } from '@clerk/nextjs';
import { useClerkAppearance } from '@/lib/clerkAppearance';
import ClerkAuthShell from '@/components/ClerkAuthShell';

// MZAZI TECH — create an account. Same frame as /login, so the two match.
export default function SignupPage() {
  const appearance = useClerkAppearance();

  return (
    <ClerkAuthShell
      title="Create your account"
      subtitle="One account for hosting, bots, your wallet and the API."
      footer={
        <span style={{ fontSize: 13.5, color: 'var(--muted, #4B5A73)' }}>
          Already have an account?{' '}
          <Link
            href="/login"
            style={{ color: 'var(--brand, #1D4ED8)', fontWeight: 600, textDecoration: 'none' }}
          >
            Sign in
          </Link>
        </span>
      }
    >
      <SignUp
        routing="hash"
        signInUrl="/login"
        forceRedirectUrl="/api/auth/clerk-sync?next=/dashboard"
        appearance={appearance}
      />
    </ClerkAuthShell>
  );
}
