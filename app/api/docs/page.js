import { neon } from '@neondatabase/serverless';
import DocsApp from '@/components/api/DocsApp';

// MITIGATION, not a fix: prerendering keeps visitors off the render path that is
// failing with an unread digest. The exception itself is still open.
// fetchCache lets the driver's uncached fetch stay inside a prerendered render.
export const revalidate = 120;
export const fetchCache = 'force-cache';

// Registry-driven documentation — every endpoint below comes from the database
async function getEndpoints() {
  // disable request-level caching so registry changes are always reflected
  try {
    const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
    const [rows, prov] = await Promise.all([
      sql`
        SELECT path, method, category, name, description, provider, upstream, parameters, is_active
        FROM endpoints ORDER BY category ASC, path ASC
      `,
      sql`SELECT name, display_name FROM providers`,
    ]);
    const providerNames = {};
    prov.forEach(p => { providerNames[p.name] = p.display_name || p.name; });
    return rows.map(r => ({
      ...r,
      provider: providerNames[r.provider] || r.provider,
      parameters: typeof r.parameters === 'object' ? r.parameters : { required: [], optional: [] },
    }));
  } catch {
    return [];
  }
}

export const metadata = {
  title: 'API Documentation',
  description: 'Reference for every MZAZI TECH endpoint, with request and response examples.',
};

export default async function ApiDocs() {
  const endpoints = await getEndpoints();
  return <DocsApp endpoints={endpoints} />;
}
