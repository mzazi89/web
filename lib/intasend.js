// ─────────────────────────────────────────────────────────────────────────────
// IntaSend server-side client — wallet deposits (KES)
// SERVER ONLY. Never import this module from a client component.
//
// Verified against developers.intasend.com (2026):
//  - Checkout:  POST https://api.intasend.com/api/v1/checkout/
//      header: X-IntaSend-Public-API-Key: ISPubKey_…
//      body:   { amount, currency:'KES', email, first_name, last_name,
//                phone_number, api_ref, redirect_url }
//      reply:  { id, url, signature, amount, currency, paid }
//      The CUSTOMER picks the method on that page — `method` is ignored — so one
//      checkout covers card, M-PESA, Apple Pay and Google Pay.
//  - Status:    POST https://api.intasend.com/api/v1/payment/status/
//      header:  Authorization: Bearer <secret>   (a publishable key is accepted
//               too, which is why the status route can run without the secret)
//      body:    { invoice_id }
//      reply:   { invoice: { invoice_id, state, value, currency, api_ref,
//                provider_ref, failed_reason, failed_code } }
//  - Webhook:  POST with { topic:'collection_event', challenge, invoice_id,
//      state, value, currency, api_ref, provider_ref }. The challenge is a
//      string you choose in the dashboard; anything else must be rejected.
//  - State: PENDING → PROCESSING → (RETRY) → COMPLETE | FAILED | CANCELED.
//      Only COMPLETE means paid. PARTIAL is not a success.
// ─────────────────────────────────────────────────────────────────────────────
import https from 'https';
import { setting } from '@/lib/appSettings';

const HOST = 'api.intasend.com';
export const INTASEND_CURRENCY = 'KES';
export const INTASEND_MIN_KES = 10;
export const INTASEND_MAX_KES = 150000; // matches the wallet's other rails

// Admin panel (settings table) first, environment second.
const publicKey = () => setting('intasend_publishable_key', 'INTASEND_PUBLISHABLE_KEY');
const secretKey = () => setting('intasend_secret_key', 'INTASEND_SECRET_KEY');

export const isIntaSendConfigured = async () => Boolean(await publicKey());

async function request(path, { method = 'POST', body, auth = 'public' } = {}) {
  const key = auth === 'secret' ? ((await secretKey()) || (await publicKey())) : await publicKey();
  if (!key) {
    return Promise.reject(new Error('INTASEND_PUBLISHABLE_KEY is not configured on the server'));
  }

  const payload = body ? JSON.stringify(body) : null;

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: HOST,
        port: 443,
        path,
        method,
        headers: {
          ...(auth === 'secret'
            ? { Authorization: `Bearer ${key}` }
            : { 'X-IntaSend-Public-API-Key': key }),
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
        timeout: 20000,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => { data += c; });
        res.on('end', () => {
          let json = null;
          try { json = data ? JSON.parse(data) : null; } catch { json = null; }
          if (res.statusCode >= 200 && res.statusCode < 300) return resolve(json);
          const message =
            json?.detail ||
            json?.message ||
            json?.errors?.[0]?.detail ||
            `IntaSend returned HTTP ${res.statusCode}`;
          const err = new Error(message);
          err.status = res.statusCode;
          err.body = json;
          reject(err);
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('IntaSend request timed out')));
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

/**
 * Create a hosted checkout. Returns { id, url } — redirect the customer to `url`.
 * `api_ref` is our own wallet reference, which is how the webhook finds the row.
 */
export async function createCheckout({ amount, email, firstName, lastName, phone, reference, redirectUrl }) {
  const json = await request('/api/v1/checkout/', {
    body: {
      amount: Number(amount),
      currency: INTASEND_CURRENCY,
      email,
      ...(firstName ? { first_name: String(firstName).slice(0, 45) } : {}),
      ...(lastName ? { last_name: String(lastName).slice(0, 45) } : {}),
      ...(phone ? { phone_number: String(phone) } : {}),
      api_ref: reference,
      ...(redirectUrl ? { redirect_url: redirectUrl } : {}),
    },
  });

  if (!json?.url) throw new Error('IntaSend did not return a checkout URL');
  return { id: json.id || null, url: json.url, paid: Boolean(json.paid) };
}

/** Ask IntaSend what actually happened to an invoice. Never trust the redirect. */
export async function invoiceStatus(invoiceId) {
  const json = await request('/api/v1/payment/status/', {
    body: { invoice_id: invoiceId },
    auth: 'secret',
  });
  return json?.invoice || null;
}
