'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  AuthShell,
  Field,
  TextInput,
  PasswordInput,
  AuthError,
  AuthButton,
  AuthLink,
} from '@/components/AuthShell';
import '../auth.css';

// MZAZI TECH — sign in.
//
// One POST to /api/auth/login, one cookie, straight to the dashboard. No SDK, no
// handshake. Clerk remains at /login/clerk for accounts that prefer it.
export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [next, setNext] = useState('/dashboard');
  const router = useRouter();

  // Warm the dashboard payload while the visitor is still typing; the RSC fetch is
  // most of the wait after sign-in and the destination is known up front.
  useEffect(() => {
    router.prefetch('/dashboard');
  }, [router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const n = params.get('next');
    if (n && n.startsWith('/') && !n.startsWith('//')) setNext(n);
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || 'That email and password did not match. Try again.');
        setLoading(false);
        return;
      }

      router.replace(next);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="MZAZI TECH"
      title="Welcome back"
      subtitle="Sign in for your wallet, hosting, bots and API keys."
      footer={
        <>
          <span>New here?</span>
          <AuthLink href="/signup" strong>
            Create an account
          </AuthLink>
        </>
      }
    >
      <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Field label="Email" id="email">
          <TextInput
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field label="Password" id="password">
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </Field>

        <div className="auth-aside">
          <AuthLink href="/forgot-password">Forgot password?</AuthLink>
          <AuthLink href="/login/clerk">Use Clerk</AuthLink>
        </div>

        <AuthError>{error}</AuthError>

        <AuthButton loading={loading} busyLabel="Signing in…">
          Sign in
        </AuthButton>
      </form>
    </AuthShell>
  );
}
