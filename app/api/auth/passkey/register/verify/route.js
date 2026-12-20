// MZAZI API — POST /api/auth/passkey/register/verify
// Signed in: checks the browser's attestation against the parked challenge and
// stores the new credential (public key only).
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { rpInfo, readChallenge, PASSKEY_COOKIE } from '@/lib/passkeys';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
const JWT_SECRET = process.env.JWT_SECRET;

function cleanName(name) {
  const n = String(name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
  return n || 'Passkey';
}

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

    const challenge = readChallenge(cookieStore.get(PASSKEY_COOKIE)?.value);
    if (!challenge || challenge.kind !== 'reg' || challenge.uid !== session.userId) {
      return NextResponse.json(
        { error: 'This passkey request has expired. Press “Add a passkey” again.' },
        { status: 400 }
      );
    }

    const { response, name } = await request.json();
    if (!response || !response.id) {
      return NextResponse.json({ error: 'Missing passkey response.' }, { status: 400 });
    }

    const { origin, rpID } = rpInfo(request);
    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response,
        expectedChallenge: challenge.ch,
        expectedOrigin: origin,
        expectedRPID: rpID,
      });
    } catch (err) {
      console.error('Passkey registration verify error:', err.message);
      return NextResponse.json(
        { error: 'That passkey could not be verified. Please try again.' },
        { status: 400 }
      );
    }
    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json({ error: 'That passkey could not be verified.' }, { status: 400 });
    }

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
    const transports = Array.isArray(credential.transports)
      ? credential.transports
      : Array.isArray(response.response?.transports)
        ? response.response.transports
        : [];

    await sql`
      INSERT INTO passkeys (user_id, credential_id, public_key, counter, transports, name, device_type, backed_up)
      VALUES (
        ${session.userId},
        ${credential.id},
        ${Buffer.from(credential.publicKey).toString('base64url')},
        ${credential.counter || 0},
        ${JSON.stringify(transports)},
        ${cleanName(name)},
        ${credentialDeviceType || null},
        ${!!credentialBackedUp}
      )
      ON CONFLICT (credential_id) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        public_key = EXCLUDED.public_key,
        counter = EXCLUDED.counter,
        transports = EXCLUDED.transports,
        name = EXCLUDED.name,
        device_type = EXCLUDED.device_type,
        backed_up = EXCLUDED.backed_up
    `;

    const store = await cookies();
    store.delete(PASSKEY_COOKIE);

    return NextResponse.json({ ok: true, message: 'Passkey added.' });
  } catch (e) {
    console.error('Passkey register verify error:', e.message);
    return NextResponse.json({ error: 'Could not save the passkey.' }, { status: 500 });
  }
}
