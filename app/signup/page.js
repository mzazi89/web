'use client';

import Link from 'next/link';
import { SignUp } from '@clerk/nextjs';

// MZAZI TECH — create an account (Clerk).
//
// Email verification, password rules and the session are Clerk's. The account
// row the rest of the site uses is created by /api/auth/clerk-sync on arrival.
export default function SignupPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: '40px 16px',
      }}
    >
      <SignUp
        routing="hash"
        signInUrl="/login"
        forceRedirectUrl="/api/auth/clerk-sync?next=/dashboard"
        appearance={{
          variables: { colorPrimary: '#2563EB', borderRadius: '12px' },
        }}
      />
      <p style={{ fontSize: 14, opacity: 0.75, textAlign: 'center', maxWidth: 360 }}>
        Already registered with a password?{' '}
        <Link href="/login/password" style={{ color: '#3B82F6', fontWeight: 600 }}>
          Sign in here
        </Link>
      </p>
    </div>
  );
}
