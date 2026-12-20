// MZAZI API — passkey (WebAuthn) helpers shared by the passkey routes.
//
// A passkey is a device-held credential (fingerprint, face, screen lock or a
// password manager). The server keeps only the public key, so a leak of the
// database cannot be replayed as a login.
//
// Relying-party values are derived from the request: the site answers on both
// www.mzazi.shop and mzazi.shop, and the RP ID is the parent domain so a
// passkey made on one works on the other. Preview deploys (*.vercel.app) get
// their own host as RP ID.
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export const PASSKEY_COOKIE = 'pk_chal';
const RP_NAME = 'MZAZI TECH';
const CHALLENGE_TTL = '10m';

export function rpInfo(request) {
  const hostHeader = request.headers.get('host') || 'www.mzazi.shop';
  const host = hostHeader.split(':')[0].toLowerCase();
  const proto = (request.headers.get('x-forwarded-proto') || 'https').split(',')[0].trim();
  const origin = `${proto}://${host}`;
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  const rpID = isLocal
    ? host
    : host === 'mzazi.shop' || host.endsWith('.mzazi.shop')
      ? 'mzazi.shop'
      : host;
  return { host, origin, rpID, rpName: RP_NAME };
}

export function signChallenge(payload) {
  return jwt.sign({ ...payload, n: crypto.randomBytes(8).toString('hex') }, process.env.JWT_SECRET, {
    expiresIn: CHALLENGE_TTL,
  });
}

export function readChallenge(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export function parseTransports(value) {
  if (!value) return undefined;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function challengeCookie(request, token) {
  return {
    httpOnly: true,
    secure: (request.headers.get('x-forwarded-proto') || 'https').split(',')[0].trim() === 'https',
    sameSite: 'lax',
    maxAge: 10 * 60,
    path: '/',
  };
}
