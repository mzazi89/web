// MZAZI TECH — service worker
// Minimal PWA worker: caches static build assets for offline-capable installs.
const CACHE = 'mzazi-v4';
const OFFLINE_KEY = '/__offline-shell';

// Only immutable, content-hashed build output is worth keeping. Everything the
// router asks for — documents, RSC payloads, prefetches — goes straight to the
// network and is never stored.
//
// This used to cache every same-origin GET. A cached RSC payload outlives the
// build that produced it, and once the router replayed one it marked the route
// broken: every page then rendered the error boundary with "An error occurred in
// the Server Components render", the same digest, and survived redeploys because
// the poisoned copy never left the phone's cache.
const IMMUTABLE = [/^\/_next\/static\//, /^\/icons\//];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    try {
      // One snapshot for offline use, stored under its own key so it can never
      // be served in place of a live page.
      const res = await fetch('/', { cache: 'reload' });
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        await c.put(OFFLINE_KEY, res.clone());
      }
    } catch { /* offline at install time is fine */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (url.pathname === '/sw.js') return;

  // Never touch a router request. The Cache API is keyed by URL, and a flight
  // payload stored under a page's URL is what broke rendering in the first place.
  if (
    request.headers.get('rsc') === '1' ||
    request.headers.get('next-router-prefetch') ||
    request.headers.get('next-router-state-tree') ||
    request.headers.get('next-router-segment-prefetch')
  ) return;

  // Documents: live copy only; the offline snapshot is the last resort.
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request).catch(async () => {
        const snap = await caches.match(OFFLINE_KEY);
        return snap || Response.error();
      })
    );
    return;
  }

  const cacheable =
    IMMUTABLE.some((re) => re.test(url.pathname)) ||
    url.pathname === '/icon.png' ||
    url.pathname === '/apple-icon.png';
  if (!cacheable) return;

  e.respondWith((async () => {
    const hit = await caches.match(request);
    if (hit) return hit;
    try {
      const res = await fetch(request);
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        c.put(request, res.clone());
      }
      return res;
    } catch (err) {
      return Response.error();
    }
  })());
});

// ─── Push notifications ──────────────────────────────────────────────────────
// The point of this worker is the notification a phone shows when the app is
// closed: icon, title, one line, and buttons that do something. Android only
// renders `actions` on notifications shown *from* a service worker, which is why
// this lives here and not in page code.
//
// Action titles are the only thing the Notification API understands; the URL for
// each button travels in `data.urls` and is resolved on click.

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'MZAZI TECH', body: event.data ? event.data.text() : '' };
  }

  const actions = [];
  const urls = {};
  for (const a of payload.actions || []) {
    if (!a || !a.action || !a.title) continue;
    actions.push({ action: a.action, title: a.title });
    if (a.url) urls[a.action] = a.url;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || 'MZAZI TECH', {
      body: payload.body || '',
      icon: payload.icon || '/icons/icon-192.png',
      badge: payload.badge || '/icons/icon-192.png',
      tag: payload.tag || undefined,
      renotify: Boolean(payload.tag),
      vibrate: [90, 50, 90],
      data: { url: payload.url || '/dashboard', urls },
      actions,
    })
  );
});

// Tapping the body opens the app; tapping a button opens that button's page.
// An existing tab is reused (and navigated) rather than piling up new ones.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  const data = event.notification.data || {};
  const target = (data.urls && data.urls[event.action]) || data.url || '/dashboard';

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      try {
        if (new URL(client.url).origin !== self.location.origin) continue;
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      } catch { /* keep looking */ }
    }
    await self.clients.openWindow(target);
  })());
});
