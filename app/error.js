'use client';

import { useEffect } from 'react';

// Global error boundary — professional error state instead of a white screen.
// While the dashboard fault is being diagnosed, the message is also posted to
// /api/diag-report so it can be read server-side. Remove that effect together
// with that route once the cause is fixed.
export default function GlobalError({ error, reset }) {
  useEffect(() => {
    // A deploy replaces every hashed chunk. A tab still running the previous
    // build asks for files that no longer exist, the dynamic import rejects and
    // the whole route falls into this boundary. Reloading once pulls the new
    // build and clears it, which is what the visitor would do anyway.
    try {
      const text = `${error?.message || ''} ${error?.stack || ''}`.toLowerCase();
      const staleChunk =
        error?.name === 'ChunkLoadError' ||
        text.includes('loading chunk') ||
        text.includes('failed to fetch dynamically imported module') ||
        text.includes('importing a module script failed') ||
        text.includes('error loading dynamically imported module');
      const KEY = 'mzazi-chunk-reload';
      if (staleChunk && !sessionStorage.getItem(KEY)) {
        sessionStorage.setItem(KEY, '1');
        window.location.reload();
        return;
      }
      if (!staleChunk) sessionStorage.removeItem(KEY);
    } catch {}

    try {
      fetch('/api/diag-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: error?.message || String(error),
          digest: error?.digest || '',
          stack: error?.stack || '',
          url: typeof window !== 'undefined' ? window.location.href : '',
        }),
      }).catch(() => {});
    } catch {}
  }, [error]);

  return (
    <div className="container-site py-6 sm:py-36 text-center" style={{ minHeight: '70vh' }}>
      <p className="mono text-[11px] uppercase tracking-[0.2em] mb-4" style={{ color: 'var(--bad)' }}>
        System fault
      </p>
      <h1 className="headline" style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)' }}>
        Something went wrong<span className="accent">.</span>
      </h1>
      <p className="lede max-w-md mx-auto mt-5">
        An unexpected error occurred. Please try again — if it keeps happening, contact our support team.
      </p>
      <div className="flex flex-wrap justify-center gap-3 mt-9">
        <button onClick={() => reset()}
          className="btn btn-primary" style={{ cursor: 'pointer' }}>
          Try again
        </button>
        <a href="/" className="btn btn-ghost" style={{ textDecoration: 'none' }}>Back to home</a>
      </div>
    </div>
  );
}
