// MZAZI API — POST /api/auth/passkey/login/verify
// Checks the device's assertion signature against the stored public key, bumps
// the counter, and mints the same site JWT cookie the password login sets.
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { verifyAuthenticationResponse } from '@simplewebauthn/server';
import { ipRateLimit, clientIp } from '@/lib/ip-limiter';
import { recordLogin } from '@/lib/dashboard/logins';
import { rpInfo, readChallenge, parseTransports, PASSKEY_COOKIE } from '@/lib/passkeys';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
const JWT_SECRET = process.env.JWT_SECRET;

export async function POST(request) {
  try {
    const limit = ipRateLimit(clientIp(request), { max: 20, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const cookieStore = await cookies();
    const challenge = readChallenge(cookieStore.get(PASSKEY_COOKIE)?.value);
    if (!challenge || challenge.kind !== 'auth') {
      return NextResponse.json(
        { error: 'This sign-in attempt has expired. Please try again.' },
        { status: 400 }
      );
    }

    const { response } = await request.json().catch(() => ({}));
    if (!response || !response.id) {
      return NextResponse.json({ error: 'Missing passkey response.' }, { status: 400 });
    }

    const rows = await sql`
      SELECT * FROM passkeys WHERE credential_id = ${response.id} AND user_id = ${challenge.uid} LIMIT 1
    `;
    const passkey = rows[0];
    if (!passkey) {
      return NextResponse.json({ error: 'That passkey is not registered on this account.' }, { status: 401 });
    }

    const { origin, rpID } = rpInfo(request);
    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response,
        expectedChallenge: challenge.ch,
        expectedOrigin: origin,
        expectedRPID: rpID,
        credential: {
          id: passkey.credential_id,
          publicKey: Buffer.from(passkey.public_key, 'base64url'),
          counter: Number(passkey.counter) || 0,
          transports: parseTransports(passkey.transports),
        },
      });
    } catch (err) {
      console.error('Passkey login verify error:', err.message);
      return NextResponse.json({ error: 'That passkey could not be verified.' }, { status: 401 });
    }
    if (!verification.verified) {
      return NextResponse.json({ error: 'That passkey could not be verified.' }, { status: 401 });
    }

    await sql`
      UPDATE passkeys
      SET counter = ${verification.authenticationInfo.newCounter}, last_used_at = now()
      WHERE id = ${passkey.id}
    `;

    const users = await sql`
      SELECT id, firstname, lastname, fullname, email FROM users WHERE id = ${challenge.uid} LIMIT 1
    `;
    const user = users[0];
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    const store = await cookies();
    store.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });
    store.delete(PASSKEY_COOKIE);

    await recordLogin({
      userId: user.id,
      ip: clientIp(request),
      userAgent: request.headers.get('user-agent'),
      status: 'success',
    });

    return NextResponse.json({
      message: 'Login successful',
      user: { id: user.id, firstname: user.firstname, lastname: user.lastname, fullname: user.fullname, email: user.email },
    });
  } catch (e) {
    console.error('Passkey login verify error:', e.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
