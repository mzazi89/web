// MZAZI API — GET /api/auth/clerk-sync
//
// The bridge between a Clerk identity and the existing Neon `users` row.
//
// Clerk owns credentials, sessions and verification. Everything else on the
// site (wallet, API keys, orders, bot subscriptions, dashboard) keys off
// `users.id`. So after a Clerk sign-in this route resolves that row once —
// matching an existing account by email, or creating one — and then issues the
// same `token` cookie every protected route already trusts.
//
// Result: Clerk is the front door, and no downstream route had to change.
import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';

const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
const JWT_SECRET = process.env.JWT_SECRET;

// Only same-site absolute paths may be used as a landing page.
function safePath(value) {
  const v = String(value || '').trim();
  if (!v.startsWith('/') || v.startsWith('//')) return '/dashboard';
  return v;
}

export async function GET(request) {
  const url = new URL(request.url);
  const next = safePath(url.searchParams.get('next'));

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.redirect(new URL('/login', url.origin));
  }

  try {
    const clerkUser = await currentUser();

    const primary = (clerkUser?.emailAddresses || []).find(
      (e) => e.id === clerkUser?.primaryEmailAddressId
    );
    const email = String(primary?.emailAddress || clerkUser?.emailAddresses?.[0]?.emailAddress || '')
      .toLowerCase()
      .trim();

    if (!email) {
      return NextResponse.redirect(new URL('/login?error=no-email', url.origin));
    }

    const firstname = clerkUser?.firstName || '';
    const lastname = clerkUser?.lastName || '';
    const fullname =
      [firstname, lastname].filter(Boolean).join(' ') ||
      clerkUser?.username ||
      email.split('@')[0];

    // Idempotent — the column may not exist on a database that predates Clerk.
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS clerk_id VARCHAR(255)`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id) WHERE clerk_id IS NOT NULL`;

    let rows = await sql`SELECT id, email FROM users WHERE clerk_id = ${userId} LIMIT 1`;

    if (rows.length === 0) {
      rows = await sql`SELECT id, email FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
      if (rows.length > 0) {
        await sql`UPDATE users SET clerk_id = ${userId} WHERE id = ${rows[0].id}`;
      }
    }

    if (rows.length === 0) {
      rows = await sql`
        INSERT INTO users (firstname, lastname, fullname, email, clerk_id)
        VALUES (${firstname}, ${lastname}, ${fullname}, ${email}, ${userId})
        RETURNING id, email
      `;
    }

    const user = rows[0];

    if (!JWT_SECRET) {
      console.error('[clerk-sync] JWT_SECRET is not set — cannot mint a site session');
      return NextResponse.redirect(new URL('/login?error=config', url.origin));
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: '7d',
    });

    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return NextResponse.redirect(new URL(next, url.origin));
  } catch (error) {
    console.error('[clerk-sync]', error?.message || error);
    return NextResponse.redirect(new URL('/login?error=sync', url.origin));
  }
}
