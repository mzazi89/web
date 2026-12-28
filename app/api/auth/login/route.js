// MZAZI API — POST /api/auth/login
// Manual login: verifies the bcrypt password hash stored in the Neon `users`
// table and mints the site JWT session cookie.
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { ipRateLimit, clientIp } from '@/lib/ip-limiter';
import { recordLogin } from '@/lib/dashboard/logins';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
const JWT_SECRET = process.env.JWT_SECRET;

export async function POST(request) {
  try {
    // Brute-force protection: 10 attempts per minute per IP.
    const limit = ipRateLimit(clientIp(request), { max: 10, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const rows = await sql`SELECT * FROM users WHERE email = ${email}`;
    const user = rows[0];

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (!user.password) {
      return NextResponse.json(
        { error: 'No password set on this account. Please use "Forgot password" to set one.' },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      // Audit write is not worth a slower reply — fire and forget.
      recordLogin({
        userId: user.id,
        ip: clientIp(request),
        userAgent: request.headers.get('user-agent'),
        status: 'failed',
      }).catch(() => {});
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    recordLogin({
      userId: user.id,
      ip: clientIp(request),
      userAgent: request.headers.get('user-agent'),
      status: 'success',
    }).catch(() => {});

    return NextResponse.json({
      message: 'Login successful',
      user: { id: user.id, firstname: user.firstname, lastname: user.lastname, fullname: user.fullname, email: user.email },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
