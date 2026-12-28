// MZAZI API — POST /api/diag-report
// Temporary: records a client-side render error so it can be read server-side.
// Drop this route together with the reporting block in app/error.js.
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    await sql`
      CREATE TABLE IF NOT EXISTS diag_errors (
        id SERIAL PRIMARY KEY,
        message TEXT,
        digest TEXT,
        stack TEXT,
        url TEXT,
        build TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await sql`ALTER TABLE diag_errors ADD COLUMN IF NOT EXISTS build TEXT`;
    await sql`
      INSERT INTO diag_errors (message, digest, stack, url, build)
      VALUES (
        ${String(body.message || '').slice(0, 1000)},
        ${String(body.digest || '').slice(0, 200)},
        ${String(body.stack || '').slice(0, 4000)},
        ${String(body.url || '').slice(0, 500)},
        ${String(body.build || '').slice(0, 100)}
      )
    `;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e && e.message) }, { status: 500 });
  }
}
