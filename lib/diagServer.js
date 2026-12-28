// MZAZI TECH — server-side error capture.
//
// Server Component exceptions are stripped to a generic message in production,
// so the client boundary cannot tell us what broke. These helpers write the
// real message and stack into diag_errors before the render fails.
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

export async function reportServerError(scope, error) {
  try {
    const message = `[server:${scope}] ${(error && error.message) || String(error)}`;
    const stack = String((error && error.stack) || '').slice(0, 4000);
    await sql`
      INSERT INTO diag_errors (message, digest, stack, url)
      VALUES (${message.slice(0, 1000)}, ${'server'}, ${stack}, ${scope.slice(0, 500)})
    `;
  } catch {}
}
