// sitemap.xml — SEO
export default function sitemap() {
  const base = 'https://www.mzazi.shop';
  const now = new Date().toISOString().split('T')[0];

  const routes = [
    ['', 1.0, 'weekly'],
    ['/services', 0.9, 'monthly'],
    ['/websites', 0.95, 'monthly'],
    ['/products', 0.9, 'weekly'],
    ['/vps', 0.9, 'weekly'],
    ['/whatsapp-bot', 0.8, 'monthly'],
    ['/subscription', 0.7, 'monthly'],
    ['/pair', 0.6, 'monthly'],
    ['/pair/quartz', 0.5, 'monthly'],
    ['/pair/mzazi', 0.5, 'monthly'],
    ['/api', 0.9, 'weekly'],
    ['/api/docs', 0.8, 'weekly'],
    ['/api/explorer', 0.7, 'weekly'],
    ['/api/status', 0.6, 'daily'],
    ['/about', 0.8, 'monthly'],
    ['/company', 0.9, 'monthly'],
    ['/contact', 0.7, 'monthly'],
    ['/help', 0.6, 'monthly'],
    ['/testimonials', 0.6, 'monthly'],
    ['/community', 0.5, 'weekly'],
    ['/download', 0.6, 'monthly'],
    ['/data', 0.5, 'weekly'],
    ['/download-center', 0.4, 'monthly'],
    ['/temp-number', 0.4, 'monthly'],
    ['/temp-mail', 0.4, 'monthly'],
    ['/wallpapers', 0.4, 'monthly'],
    ['/ludo', 0.3, 'monthly'],
    ['/terms', 0.3, 'yearly'],
    ['/privacy', 0.3, 'yearly'],
  ];

  return routes.map(([r, priority, changeFrequency]) => ({
    url: `${base}${r}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
