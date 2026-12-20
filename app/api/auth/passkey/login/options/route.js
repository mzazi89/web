// MZAZI API — POST /api/auth/passkey/login/options
// Starts a passkey sign-in for an email: returns the assertion options and
// parks the challenge in an httpOnly cookie.
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { generateAuthenticationOptions } from '@simplewebauthn/server';
import { ipRateLimit, clientIp } from '@/lib/ip-limiter';
import { rpInfo, signChallenge, parseTransports, challengeCookie, PASSKEY_COOKIE } from '@/lib/passkeys';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

export async function POST(request) {
  try {
    const limit = ipRateLimit(clientIp(request), { max: 20, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const { email } = await request.json().catch(() => ({}));
    if (!email) return NextResponse.json({ error: 'Enter your email address first.' }, { status: 400 });

    const rows = await sql`SELECT id FROM users WHERE lower(email) = lower(${String(email).trim()}) LIMIT 1`;
    const user = rows[0];
    const pks = user
      ? await sql`SELECT credential_id, transports FROM passkeys WHERE user_id = ${user.id}`
      : [];

    if (!user || !pks.length) {
      return NextResponse.json(
        { error: 'No passkey is set up for that email. Sign in with your password and add one in Account.' },
        { status: 404 }
      );
    }

    const { rpID } = rpInfo(request);
    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: pks.map((p) => ({
        id: p.credential_id,
        transports: parseTransports(p.transports),
      })),
      userVerification: 'preferred',
    });

    const store = await cookies();
    store.set(
      PASSKEY_COOKIE,
      signChallenge({ kind: 'auth', uid: user.id, ch: options.challenge }),
      challengeCookie(request)
    );

    return NextResponse.json({ options });
  } catch (e) {
    console.error('Passkey login options error:', e.message);
    return NextResponse.json({ error: 'Could not start passkey sign-in.' }, { status: 500 });
  }
}
