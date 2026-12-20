// MZAZI API — POST /api/auth/passkey/register/options
// Signed in: starts adding a passkey. Returns WebAuthn creation options and
// parks the challenge in an httpOnly cookie for the verify step.
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { generateRegistrationOptions } from '@simplewebauthn/server';
import { rpInfo, signChallenge, parseTransports, challengeCookie, PASSKEY_COOKIE } from '@/lib/passkeys';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
const JWT_SECRET = process.env.JWT_SECRET;

export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    let session;
    try {
      session = jwt.verify(token.value, JWT_SECRET);
    } catch {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const rows = await sql`
      SELECT id, firstname, lastname, fullname, email FROM users WHERE id = ${session.userId} LIMIT 1
    `;
    const user = rows[0];
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const existing = await sql`SELECT credential_id, transports FROM passkeys WHERE user_id = ${user.id}`;
    const { rpID, rpName } = rpInfo(request);

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: user.email,
      userDisplayName: user.fullname || `${user.firstname || ''} ${user.lastname || ''}`.trim() || user.email,
      userID: new TextEncoder().encode(String(user.id)),
      attestationType: 'none',
      excludeCredentials: existing.map((p) => ({
        id: p.credential_id,
        transports: parseTransports(p.transports),
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
    });

    const store = await cookies();
    store.set(
      PASSKEY_COOKIE,
      signChallenge({ kind: 'reg', uid: user.id, ch: options.challenge }),
      challengeCookie(request)
    );

    return NextResponse.json({ options });
  } catch (e) {
    console.error('Passkey register options error:', e.message);
    return NextResponse.json({ error: 'Could not start passkey setup.' }, { status: 500 });
  }
}
