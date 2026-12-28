// MZAZI TECH — every server-side failure lands in diag_errors with whatever the
// error object actually carries. Next strips RSC error text in production, so the
// only way to read the real cause is to record the object's own shape here:
// digest, name, cause chain and enumerable properties.
import { neon } from '@neondatabase/serverless';

let sql = null;
function db() {
  if (!sql && process.env.DATABASE_URL) {
    sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
  }
  return sql;
}

function describe(err, depth = 0) {
  if (!err || depth > 3) return null;
  const out = {
    name: err.name,
    message: String(err.message || '').slice(0, 500),
    digest: err.digest || null,
    keys: Object.keys(err),
    stack: String(err.stack || '').slice(0, 1200),
  };
  if (err.cause) out.cause = describe(err.cause, depth + 1);
  return out;
}

export async function onRequestError(error, request, context) {
  try {
    const client = db();
    if (!client) return;
    const detail = describe(error);
    const message = `[${context?.routerKind || 'server'}:${context?.routePath || request?.path || '?'}] ${detail?.message || String(error)}`;
    const stack = JSON.stringify(detail, null, 1).slice(0, 4000);
    const url = String(request?.path || context?.routePath || '').slice(0, 500);
    const ctx = JSON.stringify({
      routerKind: context?.routerKind,
      routePath: context?.routePath,
      routeType: context?.routeType,
      renderSource: context?.renderSource,
      revalidateReason: context?.revalidateReason,
      method: request?.method,
      nextUrl: request?.headers?.['next-url'],
      secFetchMode: request?.headers?.['sec-fetch-mode'],
    }).slice(0, 700);
    const headers = request?.headers || {};
    const flags = [
      headers['rsc'] ? 'rsc' : '',
      headers['next-router-prefetch'] ? 'prefetch' : '',
      headers['next-router-state-tree'] ? 'tree' : '',
      headers['user-agent'] ? 'ua' : '',
    ].filter(Boolean).join(',');
    await client`
      INSERT INTO diag_errors (message, digest, stack, url)
      VALUES (${`${message} {${flags}} ${ctx}`.slice(0, 1000)}, ${String((error && error.digest) || '').slice(0, 100)}, ${stack}, ${url})
    `;
  } catch { /* diagnostics must never break a request */ }
}
