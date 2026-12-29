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

// MZAZI TECH — create an account.
//
// Posts to the site's own /api/auth/signup (bcrypt + users + wallet + referral),
// then signs the new account in and drops the visitor on the dashboard, so nobody
// has to type the same password twice to get in.
const QUESTIONS = [
  'What was the name of your first school?',
  'What is your mother’s maiden name?',
  'What was your first phone’s brand?',
  'What town were you born in?',
  'What is your favourite football team?',
];

export default function SignupPage() {
  const [form, setForm] = useState({
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    securityQuestion: QUESTIONS[0],
    securityAnswer: '',
    referral_code: '',
  });
  const [showReferral, setShowReferral] = useState(false);
  const [error, setError] = useState('');
  const [duplicate, setDuplicate] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    router.prefetch('/dashboard');
  }, [router]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setDuplicate(false);

    if (form.password.length < 6) {
      setError('Use at least 6 characters for your password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstname: form.firstname.trim(),
          lastname: form.lastname.trim(),
          email: form.email.trim(),
          password: form.password,
          securityQuestion: form.securityQuestion,
          securityAnswer: form.securityAnswer.trim(),
          referral_code: form.referral_code.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 400 && /already exists/i.test(data.error || '')) setDuplicate(true);
        setError(data.error || 'We could not create the account. Please try again.');
        setLoading(false);
        return;
      }

      // Account exists — sign in with the same credentials so the visitor lands
      // signed in rather than being sent back to a login form.
      const login = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      });

      if (!login.ok) {
        router.replace('/login?next=/dashboard');
        return;
      }

      router.replace('/dashboard');
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="MZAZI TECH"
      title="Create your account"
      subtitle="One account for your wallet, hosting, bots and API keys."
      wide
      footer={
        <>
          <span>Already have an account?</span>
          <AuthLink href="/login" strong>
            Sign in
          </AuthLink>
        </>
      }
    >
      <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="auth-row">
          <Field label="First name" id="firstname">
            <TextInput
              id="firstname"
              autoComplete="given-name"
              placeholder="Dominic"
              value={form.firstname}
              onChange={set('firstname')}
              required
            />
          </Field>
          <Field label="Last name" id="lastname">
            <TextInput
              id="lastname"
              autoComplete="family-name"
              placeholder="Mokua"
              value={form.lastname}
              onChange={set('lastname')}
              required
            />
          </Field>
        </div>

        <Field label="Email" id="signup-email">
          <TextInput
            id="signup-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            value={form.email}
            onChange={set('email')}
            required
          />
        </Field>

        <Field label="Password" hint="6 characters or more" id="signup-password">
          <PasswordInput
            id="signup-password"
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
            minLength={6}
          />
        </Field>

        <Field
          label="Security question"
          hint="Used if you forget your password"
          id="security-question"
        >
          <select
            id="security-question"
            className="auth-input"
            value={form.securityQuestion}
            onChange={set('securityQuestion')}
          >
            {QUESTIONS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Your answer" id="security-answer">
          <TextInput
            id="security-answer"
            placeholder="The word or phrase you will remember"
            value={form.securityAnswer}
            onChange={set('securityAnswer')}
            required
          />
        </Field>

        {showReferral ? (
          <Field label="Referral code" hint="Optional" id="referral">
            <TextInput
              id="referral"
              placeholder="e.g. MZAZI-4821"
              value={form.referral_code}
              onChange={set('referral_code')}
              autoCapitalize="characters"
            />
          </Field>
        ) : (
          <button
            type="button"
            className="auth-link"
            style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', fontSize: 12.5 }}
            onClick={() => setShowReferral(true)}
          >
            I have a referral code
          </button>
        )}

        <AuthError>
          {error}
          {duplicate ? (
            <>
              {' '}
              <AuthLink href="/login" strong>
                Sign in instead
              </AuthLink>
            </>
          ) : null}
        </AuthError>

        <AuthButton loading={loading} busyLabel="Creating your account…">
          Create account
        </AuthButton>
      </form>
    </AuthShell>
  );
}
