// MZAZI API — /api/auth/passkey
// GET    → the logged-in user's passkeys (never the public key itself)
// DELETE → ?id=… removes one of the user's passkeys
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
const JWT_SECRET = process.env.JWT_SECRET;

async function auth() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token');
  if (!token) return null;
  try {
    return jwt.verify(token.value, JWT_SECRET);
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await auth();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    const rows = await sql`
      SELECT id, name, device_type, backed_up, created_at, last_used_at
      FROM passkeys WHERE user_id = ${user.userId} ORDER BY created_at DESC
    `;
    return NextResponse.json({ passkeys: rows });
  } catch (e) {
    console.error('Passkey list error:', e.message);
    return NextResponse.json({ error: 'Failed to load passkeys' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const user = await auth();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'A passkey id is required.' }, { status: 400 });
    }

    const rows = await sql`
      DELETE FROM passkeys WHERE id = ${id} AND user_id = ${user.userId} RETURNING id
    `;
    if (!rows.length) return NextResponse.json({ error: 'Passkey not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('Passkey delete error:', e.message);
    return NextResponse.json({ error: 'Failed to remove passkey' }, { status: 500 });
  }
}
