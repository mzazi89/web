// PWA manifest — served at /manifest.webmanifest
export default function manifest() {
  return {
    name: 'MZAZI TECH — Panels, Bots & API',
    short_name: 'MZAZI',
    description: 'Websites, Pterodactyl panel hosting, WhatsApp automation, wallet and the MZAZI API platform — one account for everything.',
    id: 'mzazi-tech',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F8FAFD',
    theme_color: '#2563EB',
    categories: ['productivity', 'utilities', 'business'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Dashboard', url: '/dashboard', icons: [{ src: '/icon.png', sizes: '512x512' }] },
      { name: 'Connected Devices', url: '/devices', icons: [{ src: '/icon.png', sizes: '512x512' }] },
      { name: 'Subscription', url: '/subscription', icons: [{ src: '/icon.png', sizes: '512x512' }] },
      { name: 'Help', url: '/help', icons: [{ src: '/icon.png', sizes: '512x512' }] },
    ],
  };
}
