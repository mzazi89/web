'use client';

// MZAZI TECH — renders its children only for visitors who are not signed in.
//
// The pages that carry these calls to action are prerendered and served from the
// same cache to everyone, so "is this person signed in?" can only be answered in
// the browser. Until /api/auth/me answers, a placeholder of the same size is shown
// so the button beside it does not jump.

import { useEffect, useState } from 'react';

const TTL = 60_000;
let cached = { at: 0, promise: null };

function signedIn() {
  const now = Date.now();
  if (!cached.promise || now - cached.at > TTL) {
    cached = {
      at: now,
      promise: fetch('/api/auth/me', { cache: 'no-store' })
        .then((res) => res.json().then((json) => Boolean(json?.user)).catch(() => false))
        .catch(() => null),
    };
  }
  return cached.promise;
}

export default function GuestOnly({ children, placeholder = null }) {
  const [state, setState] = useState(null); // null = still asking

  useEffect(() => {
    let alive = true;
    signedIn().then((v) => {
      if (alive) setState(v === true);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (state === null) return placeholder;
  return state ? null : children;
}
