'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// MZAZI TECH — default sign-in: email + password.
//
// One POST to /api/auth/login, one cookie, straight to the dashboard — no
// third-party SDK, no handshake, no bridge roundtrip. Clerk stays available at
// /login/clerk for accounts that use it (passkeys, social, email codes).
export default function PasswordLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [next, setNext] = useState('/dashboard');
  const router = useRouter();

  // Start the dashboard payload while the visitor is still typing: the RSC fetch
  // is what makes the post-login wait feel long, and it is known up front.
  useEffect(() => {
    router.prefetch('/dashboard');
  }, [router]);

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get('next');
    if (n && n.startsWith('/') && !n.startsWith('//')) setNext(n);
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Sign in failed');
        setLoading(false);
        return;
      }
      router.replace(next);
    } catch {
      setError('Network error — please try again.');
      setLoading(false);
    }
  }

  const field = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 10,
    border: '1px solid #d4d4d8',
    fontSize: 15,
    background: '#fff',
    color: '#111',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 16px',
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: 380,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          padding: 24,
          borderRadius: 16,
          border: '1px solid #e4e4e7',
          background: '#fafafa',
        }}
      >
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Sign in</h1>
        <p style={{ fontSize: 13, opacity: 0.7, margin: 0 }}>
          For accounts created before Clerk.
        </p>

        <input
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={field}
        />
        <input
          type="password"
          required
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={field}
        />

        {error ? (
          <p style={{ color: '#dc2626', fontSize: 13, margin: 0 }}>{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            border: 0,
            background: '#2563EB',
            color: '#fff',
            fontSize: 15,
            fontWeight: 600,
            opacity: loading ? 0.6 : 1,
            cursor: loading ? 'default' : 'pointer',
          }}
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </button>

        <Link href="/login/clerk" style={{ fontSize: 13, color: '#3B82F6', textAlign: 'center' }}>
          Sign in with Clerk instead
        </Link>
      </form>
    </div>
  );
}
