'use client';

import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';

// MZAZI TECH — sign in (Clerk).
//
// Clerk handles credentials, verification, MFA and the session. As soon as the
// session exists, /api/auth/clerk-sync maps it onto the site's own account row
// and drops the visitor where they were headed.
export default function LoginPage() {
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
      <SignIn
        routing="hash"
        signUpUrl="/signup"
        forceRedirectUrl="/api/auth/clerk-sync?next=/dashboard"
        appearance={{
          variables: { colorPrimary: '#2563EB', borderRadius: '12px' },
        }}
      />
      <p style={{ fontSize: 14, opacity: 0.75, textAlign: 'center', maxWidth: 360 }}>
        Have an older MZAZI password?{' '}
        <Link href="/login/password" style={{ color: '#3B82F6', fontWeight: 600 }}>
          Sign in with email &amp; password
        </Link>
      </p>
    </div>
  );
}
