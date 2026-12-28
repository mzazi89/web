// MZAZI TECH — plan catalog + entitlements for hosted bots.
//
// Prices are the source of truth for the site, the pairing guard and the bot
// cards. `devices` of null means unlimited. `days` of null means permanent.
import { neon } from '@neondatabase/serverless';

export const PLANS = [
  {
    id: 'day',
    name: '1 Day',
    tagline: 'Try it for a day',
    price: 50,
    devices: 2,
    days: 1,
  },
  {
    id: 'week',
    name: '1 Week',
    tagline: 'A week of full access',
    price: 200,
    devices: 2,
    days: 7,
  },
  {
    id: 'month',
    name: '1 Month',
    tagline: 'The usual choice',
    price: 300,
    devices: 2,
    days: 30,
    popular: true,
  },
  {
    id: 'unlimited_month',
    name: 'Unlimited — 1 Month',
    tagline: 'As many numbers as you need',
    price: 500,
    devices: null,
    days: 30,
  },
  {
    id: 'unlimited_forever',
    name: 'Unlimited — Permanent',
    tagline: 'Pay once, keep it',
    price: 1000,
    devices: null,
    days: null,
  },
];

export function planById(id) {
  return PLANS.find((p) => p.id === String(id || '').trim()) || null;
}

let ensured = false;

export async function ensureBotBillingSchema() {
  const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
  if (!ensured) {
    await sql`
      CREATE TABLE IF NOT EXISTS bot_subscriptions (
        id            serial PRIMARY KEY,
        account_id    integer NOT NULL,
        bot_id        text NOT NULL,
        plan_id       text NOT NULL,
        devices_limit integer,
        started_at    timestamptz NOT NULL DEFAULT NOW(),
        expires_at    timestamptz,
        status        text NOT NULL DEFAULT 'active',
        reference     text,
        created_at    timestamptz NOT NULL DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS bot_subscriptions_account_idx ON bot_subscriptions (account_id, bot_id, status)`;
    await sql`
      CREATE TABLE IF NOT EXISTS bot_devices (
        id         serial PRIMARY KEY,
        account_id integer NOT NULL,
        bot_id     text NOT NULL,
        number     text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT NOW(),
        UNIQUE (account_id, bot_id, number)
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS bot_orders (
        id         serial PRIMARY KEY,
        account_id integer NOT NULL,
        bot_id     text NOT NULL,
        plan_id    text NOT NULL,
        amount     integer NOT NULL,
        reference  text UNIQUE NOT NULL,
        status     text NOT NULL DEFAULT 'pending',
        created_at timestamptz NOT NULL DEFAULT NOW(),
        paid_at    timestamptz
      )
    `;
    ensured = true;
  }
  return sql;
}

/** Current entitlement for one account on one bot. */
export async function getEntitlement(accountId, botId = 'lucifer') {
  const sql = await ensureBotBillingSchema();
  const subs = await sql`
    SELECT plan_id, devices_limit, started_at, expires_at
    FROM bot_subscriptions
    WHERE account_id = ${accountId} AND bot_id = ${botId} AND status = 'active'
      AND (expires_at IS NULL OR expires_at > NOW())
    ORDER BY (expires_at IS NULL) DESC, expires_at DESC
    LIMIT 1
  `;
  const devices = await sql`
    SELECT number, created_at FROM bot_devices
    WHERE account_id = ${accountId} AND bot_id = ${botId}
    ORDER BY created_at
  `;
  const active = subs[0] || null;
  const plan = active ? planById(active.plan_id) : null;
  return {
    active: Boolean(active),
    plan,
    planId: active?.plan_id || null,
    devicesLimit: active ? active.devices_limit : 0,
    expiresAt: active?.expires_at || null,
    devices: devices.map((d) => d.number),
    devicesUsed: devices.length,
  };
}

/** True when this number may be linked under the current entitlement. */
export async function canPairNumber(accountId, botId, number) {
  const ent = await getEntitlement(accountId, botId);
  if (!ent.active) {
    return { ok: false, reason: 'no-plan', entitlement: ent };
  }
  if (ent.devicesLimit === null) return { ok: true, entitlement: ent };
  if (ent.devices.includes(number)) return { ok: true, already: true, entitlement: ent };
  if (ent.devicesUsed >= ent.devicesLimit) {
    return { ok: false, reason: 'device-limit', entitlement: ent };
  }
  return { ok: true, entitlement: ent };
}

export async function activatePlan({ accountId, botId = 'lucifer', planId, reference = null }) {
  const plan = planById(planId);
  if (!plan) throw new Error('Unknown plan');
  const sql = await ensureBotBillingSchema();
  const expiresAt = plan.days === null ? null : new Date(Date.now() + plan.days * 86400000);
  const [row] = await sql`
    INSERT INTO bot_subscriptions (account_id, bot_id, plan_id, devices_limit, expires_at, status, reference)
    VALUES (${accountId}, ${botId}, ${plan.id}, ${plan.devices}, ${expiresAt ? expiresAt.toISOString() : null}, 'active', ${reference})
    RETURNING id, expires_at
  `;
  return { id: row.id, plan, expiresAt: row.expires_at };
}

export async function registerDevice(accountId, botId, number) {
  const sql = await ensureBotBillingSchema();
  await sql`
    INSERT INTO bot_devices (account_id, bot_id, number)
    VALUES (${accountId}, ${botId}, ${number})
    ON CONFLICT (account_id, bot_id, number) DO NOTHING
  `;
}

export async function removeDevice(accountId, botId, number) {
  const sql = await ensureBotBillingSchema();
  await sql`DELETE FROM bot_devices WHERE account_id = ${accountId} AND bot_id = ${botId} AND number = ${number}`;
}

export function formatKes(n) {
  return `KES ${Number(n).toLocaleString('en-KE')}`;
}
