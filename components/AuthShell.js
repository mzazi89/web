'use client';

// MZAZI TECH — shared frame for /login and /signup.
//
// Both pages are the same object: one card, a heading, the fields, one primary
// button, one line to the other page. Keeping them in one component is what stops
// them drifting apart, which is how sign-in ended up looking like a legacy
// fallback while sign-up looked like a different product.

import { useState } from 'react';
import Link from 'next/link';

export function AuthShell({ eyebrow, title, subtitle, children, footer, wide = false }) {
  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: wide ? 460 : 400 }}>
        {eyebrow ? <p className="auth-eyebrow">{eyebrow}</p> : null}
        <h1 className="auth-title">{title}</h1>
        {subtitle ? <p className="auth-sub">{subtitle}</p> : null}

        {children}

        {footer ? <div className="auth-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children, id }) {
  return (
    <label className="auth-field" htmlFor={id}>
      <span className="auth-label">
        {label}
        {hint ? <span className="auth-hint">{hint}</span> : null}
      </span>
      {children}
      {error ? <span className="auth-field-error">{error}</span> : null}
    </label>
  );
}

export function TextInput({ id, ...rest }) {
  return <input id={id} className="auth-input" {...rest} />;
}

export function PasswordInput({ id, value, onChange, autoComplete, invalid, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="auth-pass">
      <input
        id={id}
        className="auth-input"
        style={invalid ? { borderColor: 'var(--danger, #dc2626)' } : undefined}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        required
      />
      <button
        type="button"
        className="auth-pass-toggle"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <p className="auth-error" role="alert">
      {children}
    </p>
  );
}

export function AuthButton({ loading, children, busyLabel }) {
  return (
    <button type="submit" className="auth-submit" disabled={loading}>
      {loading ? busyLabel || 'Working…' : children}
    </button>
  );
}

export function AuthLink({ href, children, strong }) {
  return (
    <Link href={href} className={strong ? 'auth-link auth-link-strong' : 'auth-link'}>
      {children}
    </Link>
  );
}
