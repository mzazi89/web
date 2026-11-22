// MZAZI — the three payment rails, and how the site decides which one to use.
// SERVER ONLY: it reads credentials. The client sees `serverStatus()`, never this.
//
// "Server one/two/three" is the owner's language, so the ids are stable and the
// labels keep the numbering: the site must say the same words the person running
// it says. Each rail is independent — a missing key on one must never make the
// others look broken, which is why readiness is computed per server and returned
// as data instead of thrown.
import { isConfigured as darajaConfigured } from '@/lib/mpesa';

export const PAY_SERVER_IDS = ['daraja', 'paystack', 'intasend'];

// `methods` is the contract with the deposit routes: a method may only be used
// through the server that owns it. `mpesa_stk` is Safaricom direct; everything
// else in the wallet goes through Paystack today; IntaSend has one method
// because its hosted checkout chooses the rail for the customer.
export const PAY_SERVERS = [
  {
    id: 'daraja',
    order: 1,
    label: 'Server One — M-PESA (Daraja)',
    short: 'Daraja',
    blurb: 'Safaricom STK push straight to your phone',
    methods: ['mpesa_stk'],
  },
  {
    id: 'paystack',
    order: 2,
    label: 'Server Two — Paystack',
    short: 'Paystack',
    blurb: 'Card, M-PESA, Airtel Money and Till',
    methods: ['card', 'mpesa', 'airtel', 'mpesa_till'],
  },
  {
    id: 'intasend',
    order: 3,
    label: 'Server Three — IntaSend',
    short: 'IntaSend',
    blurb: 'Hosted checkout: card, M-PESA, Apple Pay, Google Pay',
    methods: ['intasend'],
  },
];

export const findServer = (id) =>
  PAY_SERVERS.find((s) => s.id === String(id || '').toLowerCase()) || null;

export const serverForMethod = (method) =>
  PAY_SERVERS.find((s) => s.methods.includes(String(method || '').toLowerCase())) || null;

const has = (name) => Boolean(String(process.env[name] || '').trim());

// One rail, one question: can this server take a payment right now?
async function readiness(server) {
  switch (server.id) {
    case 'daraja':
      // Daraja keys may live in the admin settings table rather than the
      // environment, so the same check the deposit tile uses answers this one.
      try {
        return { ready: await darajaConfigured() };
      } catch {
        return { ready: false };
      }
    case 'paystack':
      return {
        ready: has('PAYSTACK_SECRET_KEY'),
        missing: has('PAYSTACK_SECRET_KEY') ? [] : ['PAYSTACK_SECRET_KEY'],
      };
    case 'intasend': {
      // Checkout is authenticated with the PUBLISHABLE key. The secret one is
      // optional (status checks accept either), so it is not required to turn
      // this server on.
      const missing = [];
      if (!has('INTASEND_PUBLISHABLE_KEY')) missing.push('INTASEND_PUBLISHABLE_KEY');
      return { ready: missing.length === 0, missing };
    }
    default:
      return { ready: false };
  }
}

// Public shape for the deposit page. No secrets, no environment names on the
// happy path — only `missing` names, which is what an operator needs to fix it.
export async function serverStatus() {
  const rows = await Promise.all(
    PAY_SERVERS.map(async (server) => {
      const state = await readiness(server);
      return {
        id: server.id,
        order: server.order,
        label: server.label,
        short: server.short,
        blurb: server.blurb,
        methods: server.methods,
        ready: Boolean(state.ready),
        missing: state.ready ? [] : (state.missing || []),
      };
    })
  );
  return rows.sort((a, b) => a.order - b.order);
}
