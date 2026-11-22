// sitemap.xml — SEO
export default function sitemap() {
  const base = 'https://www.mzazi.shop';
  const now = new Date().toISOString().split('T')[0];
  const routes = [
    '', '/products', '/pair', '/pair/quartz', '/pair/mzazi', '/whatsapp-bot',
    '/temp-number', '/ludo', '/api', '/api/docs',
    '/api/explorer', '/api/status', '/testimonials', '/about', '/company', '/contact',
    '/signup', '/login', '/terms', '/privacy', '/download',
  ];
  return routes.map(r => ({
    url: `${base}${r}`,
    lastModified: now,
    changeFrequency: r === '' ? 'weekly' : 'monthly',
    priority: r === '' ? 1 : (r === '/company' || r === '/about') ? 0.9 : r.startsWith('/api') ? 0.8 : 0.6,
  }));
}
