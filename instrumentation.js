// MZAZI TECH — every server-side failure lands in diag_errors with its real
// message. Next strips RSC error text in production, so without this hook the
// client boundary can only report "An error occurred in the Server Components
// render" and the actual cause is never recorded anywhere we can read.
import { neon } from '@neondatabase/serverless';

let sql = null;
function db() {
  if (!sql && process.env.DATABASE_URL) {
    sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
  }
  return sql;
}

export async function onRequestError(error, request, context) {
  try {
    const client = db();
    if (!client) return;
    const message = `[${context?.routerKind || 'server'}:${context?.routePath || request?.path || '?'}] ${(error && error.message) || String(error)}`;
    const stack = String((error && error.stack) || '').slice(0, 4000);
    const url = String(request?.path || context?.routePath || '').slice(0, 500);
    await client`
      INSERT INTO diag_errors (message, digest, stack, url)
      VALUES (${message.slice(0, 1000)}, ${String((error && error.digest) || '').slice(0, 100)}, ${stack}, ${url})
    `;
  } catch {}
}
