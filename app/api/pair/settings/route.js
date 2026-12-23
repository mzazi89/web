// MZAZI API — /api/pair/settings
// Per-number bot settings, edited from Dashboard → Devices → click a number.
//
// The bot owns the switches (they live in its session folder, the same files
// `.chatbot on`, `.autoread on`, `.setprefix !` write), so this route never
// stores a copy: it queues a `settings` control row and the bot applies it on
// its next poll (≤15s), then reports the result back into the row.
//
//   GET  ?number=2547…  → { number, bot, settings }  (latest heartbeat from
//                          bot_status.devices_meta, so the dialog opens with
//                          what is really on right now)
//   POST { number, settings: { prefix?, chatbot?, autoread?, autotyping?,
//          autorecording?, autoreact?, autostatus?, autolike?,
//          alwaysonline? } } → { ok, requestId, number, settings }
//
// Ownership is checked against "WhatsAppSession" (the same row the Devices
// page lists), so a signed-in user can only edit their own numbers.
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { ensureDatabase } from '@/lib/database';
import { auth, normalizeNumber, getAccount } from '@/lib/pairApi';
import { deviceBotMap, statusFor } from '@/lib/bots';

export const dynamic = 'force-dynamic';
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });

// Exactly the switches the bot accepts. Anything else in the body is dropped.
const TOGGLES = ['chatbot', 'autoread', 'autotyping', 'autorecording', 'autoreact', 'autostatus', 'autolike', 'alwaysonline'];

const DEFAULTS = {
  prefix: '.',
  chatbot: false,
  autoread: false,
  autotyping: false,
  autorecording: false,
  autoreact: false,
  autostatus: false,
  autolike: false,
  alwaysonline: false,
};

function cleanSettings(input) {
  const src = input && typeof input === 'object' ? input : {};
  const out = {};
  let touched = 0;

  if (Object.prototype.hasOwnProperty.call(src, 'prefix')) {
    const p = String(src.prefix == null ? '' : src.prefix).trim();
    if (/\s/.test(p)) return { error: 'Prefix cannot contain spaces.' };
    if (Array.from(p).length > 4) return { error: 'Prefix must be 1–4 characters.' };
    out.prefix = p;
    touched++;
  }

  for (const name of TOGGLES) {
    if (!Object.prototype.hasOwnProperty.call(src, name)) continue;
    out[name] = src[name] === true || src[name] === 'true' || src[name] === 'on' || src[name] === 1;
    touched++;
  }

  if (!touched) return { error: 'Nothing to save.' };
  return { settings: out };
}

async function ownedNumber(user, number) {
  const account = await getAccount(sql, user.userId);
  if (!account) return null;
  const rows = await sql`
    SELECT "phoneNumber" FROM "WhatsAppSession"
    WHERE "userId" = ${account.id} AND "phoneNumber" = ${number} AND status = 'ACTIVE'
    LIMIT 1
  `;
  return rows.length ? account : null;
}

// number → { settings, updatedAt } from every bot's heartbeat
async function publishedSettings() {
  const out = {};
  try {
    const rows = await sql`
      SELECT bot_id, devices_meta, last_seen_at FROM bot_status
      WHERE last_seen_at > NOW() - INTERVAL '24 hours'
      ORDER BY last_seen_at ASC
    `;
    for (const r of rows) {
      let meta = r.devices_meta;
      if (typeof meta === 'string') {
        try { meta = JSON.parse(meta); } catch { meta = null; }
      }
      if (!meta || typeof meta !== 'object') continue;
      for (const [num, data] of Object.entries(meta)) {
        if (data && data.settings) out[num] = { settings: data.settings, bot: r.bot_id, seenAt: r.last_seen_at };
      }
    }
  } catch (e) {
    console.warn('[pair/settings] devices_meta read failed:', e.message);
  }
  return out;
}

export async function GET(request) {
  try {
    const user = await auth();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    await ensureDatabase();

    const number = normalizeNumber(new URL(request.url).searchParams.get('number'));
    if (!number) return NextResponse.json({ error: 'Invalid phone number.' }, { status: 400 });
    if (!(await ownedNumber(user, number))) {
      return NextResponse.json({ error: 'That number is not linked to your account.' }, { status: 404 });
    }

    const published = await publishedSettings();
    const live = published[number];
    const settings = { ...DEFAULTS, ...(live?.settings || {}) };
    return NextResponse.json({ number, bot: live?.bot || null, settings });
  } catch (e) {
    console.error('pair/settings GET error:', e.message);
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await auth();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    await ensureDatabase();

    let body;
    try { body = await request.json(); } catch { body = {}; }
    const number = normalizeNumber(body.number);
    if (!number) return NextResponse.json({ error: 'Invalid phone number.' }, { status: 400 });
    if (!(await ownedNumber(user, number))) {
      return NextResponse.json({ error: 'That number is not linked to your account.' }, { status: 404 });
    }

    const cleaned = cleanSettings(body.settings);
    if (cleaned.error) return NextResponse.json({ error: cleaned.error }, { status: 400 });

    // Which bot holds this number — same telemetry map the Devices page uses.
    const map = await deviceBotMap();
    const botId = map[number] || '';
    if (botId) {
      const st = await statusFor(botId);
      if (!st || !st.online) {
        return NextResponse.json({ error: 'The bot running this number is offline. Try again shortly.' }, { status: 503 });
      }
    }

    // A newer save replaces anything still waiting for this number, so the bot
    // can never apply an older toggle after a newer one.
    await sql`
      UPDATE bot_control SET status = 'expired'
      WHERE action = 'settings' AND status = 'pending' AND payload->>'number' = ${number}
    `;

    const rows = await sql`
      INSERT INTO bot_control (action, payload, status, bot_id)
      VALUES ('settings', ${JSON.stringify({ number, accountId: user.userId, settings: cleaned.settings })}::jsonb, 'pending', ${botId})
      RETURNING id
    `;

    return NextResponse.json({ ok: true, requestId: rows[0].id, number, bot: botId || null, settings: cleaned.settings });
  } catch (e) {
    console.error('pair/settings POST error:', e.message);
    return NextResponse.json({ error: 'Failed to save settings. Try again.' }, { status: 500 });
  }
}
