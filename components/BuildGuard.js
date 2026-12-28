'use client';

// MZAZI TECH — keeps a long-lived tab (installed PWA, restored bfcache page) on
// the build the server is actually serving.
//
// The document carries the commit it was rendered from. If the deployment has
// moved on, one reload puts the tab back in step. Without this, an idle tab keeps
// asking the router for routes that only existed in its own build, and every page
// lands on the error boundary instead.

import { useEffect } from 'react';

export default function BuildGuard({ build }) {
  useEffect(() => {
    if (!build) return;
    let done = false;

    const check = async () => {
      if (done) return;
      try {
        const res = await fetch('/api/build', { cache: 'no-store' });
        if (!res.ok) return;
        const { sha } = await res.json();
        if (sha && sha !== build) {
          done = true;
          try {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          } catch { /* no caches to clear */ }
          window.location.reload();
        }
      } catch { /* offline: try again on the next check */ }
    };

    check();
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [build]);

  return null;
}
