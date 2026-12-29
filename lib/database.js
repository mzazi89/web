import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';

// Next.js patches global fetch; without cache: 'no-store' the driver's HTTP
// responses are cached and a route can serve a frozen result set.
// The HTTP driver occasionally loses its connection to Neon under a burst of
// parallel queries — "Error connecting to database: TypeError: fetch failed".
// A page that awaited three queries then dropped its whole render into the error
// boundary. Reads are retried twice, which is enough to ride out the blip; writes
// are never retried, so nothing can be applied twice.
const TRANSIENT = /fetch failed|error connecting to database|econnreset|etimedout|socket hang up|network/i;

function withRetry(getDriver) {
  const run = async (strings, ...values) => {
    const text = Array.isArray(strings) ? strings.join('') : String(strings);
    const isRead = /^\s*(select|with)\b/i.test(text);
    const attempts = isRead ? 3 : 1;
    for (let i = 0; ; i++) {
      try {
        return await getDriver()(strings, ...values);
      } catch (err) {
        const msg = String((err && err.message) || err);
        if (i + 1 >= attempts || !TRANSIENT.test(msg)) throw err;
        await new Promise((r) => setTimeout(r, 120 * (i + 1)));
      }
    }
  };
  return Object.assign(run, {
    transaction: (...a) => getDriver().transaction(...a),
    query: (...a) => getDriver().query(...a),
  });
}

// Built on first use, not at import. Constructing the client at module scope made
// every page that imported this file do driver setup during a server render,
// which is where the deployment was failing.
let _driver = null;
function getDriver() {
  if (!_driver) _driver = neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } });
  return _driver;
}

const sql = process.env.DATABASE_URL
  ? withRetry(getDriver)
  : (() => {
      const dummy = async () => {
        console.warn('DB: DATABASE_URL is missing. Query skipped.');
        return [];
      };
      // Minimal tagged template support for the dummy
      return Object.assign(dummy, { 
        transaction: async (cb) => cb(dummy) 
      });
    })();

export async function initializeDatabase() {
  if (!process.env.DATABASE_URL) {
    console.warn('initializeDatabase: Skipping initialization (DATABASE_URL missing)');
    return;
  }
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        firstname VARCHAR(255) NOT NULL,
        lastname VARCHAR(255) NOT NULL,
        fullname VARCHAR(255),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255),
        google_id VARCHAR(255),
        security_question VARCHAR(255),
        security_answer VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS firstname VARCHAR(255) DEFAULT ''`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS lastname VARCHAR(255) DEFAULT ''`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id VARCHAR(255)`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS security_question VARCHAR(255)`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS security_answer VARCHAR(255)`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS supabase_id VARCHAR(255)`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_supabase_id ON users(supabase_id) WHERE supabase_id IS NOT NULL`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS clerk_id VARCHAR(255)`;
    // Profile photo, stored as a base64 data URL (see app/api/account/avatar).
    // bot files already live in the database the same way, so this needs no
    // object store; avatar_at is the cache-busting stamp for the image URL.
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_at TIMESTAMP`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id) WHERE clerk_id IS NOT NULL`;

    // Legacy column migrations — non-fatal: if the table doesn't exist yet
    // (fresh database), skip and let the CREATE TABLE below handle it.
    try {
      await sql`ALTER TABLE packages ADD COLUMN IF NOT EXISTS expires_after_hours INTEGER DEFAULT NULL`;
    } catch (e) {
      console.warn('init: packages ALTER skipped —', e.message);
    }
    try {
      await sql`ALTER TABLE panels ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP DEFAULT NULL`;
    } catch (e) {
      console.warn('init: panels ALTER skipped —', e.message);
    }

    await sql`
      CREATE TABLE IF NOT EXISTS wallet (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) UNIQUE NOT NULL,
        balance DECIMAL(10, 2) DEFAULT 0.00,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        type VARCHAR(50) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        reference VARCHAR(255),
        description TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Multi-method deposit support (additive — safe on re-run).
    // currency/payment_method/phone_number/provider/paystack_id/paid_at track
    // Paystack Charge API deposits (M-PESA, Airtel Money, M-PESA Till, Card).
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'KES'`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50)`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20)`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS provider VARCHAR(50) DEFAULT 'paystack'`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS paystack_id BIGINT`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS failure_reason TEXT`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP`;
    await sql`ALTER TABLE wallet_transactions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`;
    await sql`CREATE INDEX IF NOT EXISTS idx_wallet_transactions_reference ON wallet_transactions(reference)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user_created ON wallet_transactions(user_id, created_at DESC)`;

    // Ludo multiplayer games (server-authoritative JSONB state)
    await sql`
      CREATE TABLE IF NOT EXISTS ludo_games (
        id VARCHAR(64) PRIMARY KEY,
        room_code VARCHAR(10) UNIQUE NOT NULL,
        state JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_ludo_games_room ON ludo_games(room_code)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_ludo_games_updated ON ludo_games(updated_at)`;

    await sql`
      CREATE TABLE IF NOT EXISTS panels (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        ptero_server_id INTEGER,
        ptero_user_id INTEGER,
        ptero_username VARCHAR(255),
        package_name VARCHAR(255),
        package_price DECIMAL(10, 2),
        nest_id INTEGER,
        egg_id INTEGER,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        product_id INTEGER,
        package_name VARCHAR(255),
        amount DECIMAL(10, 2),
        status VARCHAR(50) DEFAULT 'pending',
        reference VARCHAR(255) UNIQUE,
        pterodactyl_credentials TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS testimonials (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        message TEXT NOT NULL,
        approved BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS inquiries (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        user_email VARCHAR(255),
        user_name VARCHAR(255),
        subject VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        status VARCHAR(50) DEFAULT 'open',
        admin_reply TEXT,
        replied_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Does this deployment already own a catalogue? Asked BEFORE the CREATE
    // below, because CREATE TABLE IF NOT EXISTS cannot tell a brand-new database
    // from a table the admin has deliberately emptied. Only a genuinely new
    // database gets the shipped defaults; an existing one is never re-seeded.
    let packagesTableExisted = true;
    try {
      const t = await sql`
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'packages'
        LIMIT 1`;
      packagesTableExisted = t.length > 0;
    } catch {
      // information_schema unreadable: assume it existed, so seed nothing.
    }

    // Packages table — replaces the hardcoded PACKAGES array
    await sql`
      CREATE TABLE IF NOT EXISTS packages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        cpu INTEGER NOT NULL DEFAULT 0,
        ram INTEGER NOT NULL DEFAULT 0,
        disk INTEGER NOT NULL DEFAULT 0,
        description TEXT,
        popular BOOLEAN DEFAULT false,
        accent VARCHAR(20) DEFAULT '#2563eb',
        active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        -- Declared here as well as in the ALTER at the top of this function:
        -- on a brand-new database the ALTER runs before the table exists, so
        -- without this the seed insert below would reference a missing column.
        expires_after_hours INTEGER DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // ── Package catalogue: seeded once, then owned entirely by the admin ──────
    //
    // This used to re-seed on every boot: the four defaults whenever the table
    // happened to be empty, and "Testing Server" whenever that name was missing.
    // initializeDatabase runs again on every serverless cold start, so a package
    // deleted in admin reappeared on the next request — and because the web and
    // the admin share one database, the admin's own delete looked like it had
    // been ignored.
    //
    // app_seed_state records that seeding has happened. From then on the table
    // belongs to the admin: nothing here inserts, re-inserts or removes a row.
    await sql`
      CREATE TABLE IF NOT EXISTS app_seed_state (
        name TEXT PRIMARY KEY,
        seeded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const seedState = await sql`SELECT 1 FROM app_seed_state WHERE name = 'packages' LIMIT 1`;
    if (seedState.length === 0) {
      if (!packagesTableExisted) {
        await sql`
          INSERT INTO packages (name, price, cpu, ram, disk, description, popular, accent, active, sort_order, expires_after_hours)
          VALUES
            ('Starter',  50,  20,  512,   2048,  'Perfect for small bots and lightweight servers',           false, '#1e3a8a', true, 1, NULL),
            ('Standard', 75,  50,  1024,  5120,  'Great for Minecraft, Discord bots & medium workloads',    true,  '#2563eb', true, 2, NULL),
            ('Premium',  100, 100, 5120,  10240, 'Full power for high-performance game servers',             false, '#1d4ed8', true, 3, NULL),
            ('Ultimate', 120, 0,   0,     0,     'No limits. Maximum performance for any workload.',         false, '#4f46e5', true, 4, NULL),
            ('Testing Server', 5, 20, 512, 1024, 'Try our platform risk-free. Server is automatically removed after 6 hours.', false, '#7c3aed', true, 0, 6)
        `;
      }
      // Marked either way. A catalogue that already existed counts as seeded, so
      // deleting it afterwards never resurrects the shipped defaults.
      await sql`INSERT INTO app_seed_state (name) VALUES ('packages') ON CONFLICT (name) DO NOTHING`;
    }

    await sql`
      CREATE TABLE IF NOT EXISTS voucher_codes (
        id SERIAL PRIMARY KEY,
        code VARCHAR(10) UNIQUE NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        created_by VARCHAR(255),
        used_by INTEGER REFERENCES users(id),
        used_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    /* ═══════════════════════════════════════════════════════════════
       MZAZI API PLATFORM — additive schema (safe on re-run)
       ═══════════════════════════════════════════════════════════════ */

    // users: role + status (safe on re-run)
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user'`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active'`;

    // users: referral system (safe on re-run)
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code VARCHAR(20)`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by INTEGER REFERENCES users(id)`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code)`;

    // referral_commissions — one commission per referred order (idempotent)
    await sql`
      CREATE TABLE IF NOT EXISTS referral_commissions (
        id SERIAL PRIMARY KEY,
        referrer_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        referred_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        order_id INTEGER NOT NULL UNIQUE,
        amount NUMERIC(10, 2) NOT NULL DEFAULT 20.00,
        status VARCHAR(20) DEFAULT 'paid',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_referral_commissions_referrer ON referral_commissions(referrer_user_id, created_at DESC)`;

    // api_keys — only the SHA-256 hash is stored, never the raw key
    await sql`
      CREATE TABLE IF NOT EXISTS api_keys (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL DEFAULT 'Default Key',
        key_hash VARCHAR(64) NOT NULL UNIQUE,
        key_prefix VARCHAR(32) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        plan VARCHAR(20) NOT NULL DEFAULT 'FREE',
        expires_at TIMESTAMP,
        last_used_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        revoked_at TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_keys_status ON api_keys(status)`;

    // api_requests — one row per API call (request log)
    await sql`
      CREATE TABLE IF NOT EXISTS api_requests (
        id SERIAL PRIMARY KEY,
        request_id VARCHAR(64) NOT NULL UNIQUE,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        api_key_id INTEGER REFERENCES api_keys(id) ON DELETE SET NULL,
        endpoint VARCHAR(255) NOT NULL,
        method VARCHAR(10) NOT NULL,
        status_code INTEGER NOT NULL,
        response_time_ms INTEGER NOT NULL,
        provider VARCHAR(100),
        ip VARCHAR(45),
        user_agent VARCHAR(255),
        error_code VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_requests_user ON api_requests(user_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_requests_key ON api_requests(api_key_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_requests_endpoint ON api_requests(endpoint, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_requests_created ON api_requests(created_at DESC)`;
    await sql`ALTER TABLE api_requests ADD COLUMN IF NOT EXISTS category VARCHAR(50)`;

    // api_usage — daily rollup per key (rate-limit counter + analytics)
    await sql`
      CREATE TABLE IF NOT EXISTS api_usage (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        api_key_id INTEGER NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        requests INTEGER NOT NULL DEFAULT 0,
        success INTEGER NOT NULL DEFAULT 0,
        failed INTEGER NOT NULL DEFAULT 0,
        provider_failures INTEGER NOT NULL DEFAULT 0,
        total_response_time_ms BIGINT NOT NULL DEFAULT 0,
        UNIQUE (api_key_id, date)
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_usage_user ON api_usage(user_id, date DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_usage_date ON api_usage(date DESC)`;

    // subscriptions — one active plan per user (upsert on change)
    await sql`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        plan VARCHAR(20) NOT NULL DEFAULT 'FREE',
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        starts_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_subscriptions_plan ON subscriptions(plan)`;

    // endpoints — registry of all platform endpoints (future-proof)
    await sql`
      CREATE TABLE IF NOT EXISTS endpoints (
        id SERIAL PRIMARY KEY,
        path VARCHAR(255) NOT NULL UNIQUE,
        method VARCHAR(10) NOT NULL DEFAULT 'GET',
        category VARCHAR(50) NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        provider VARCHAR(100),
        upstream VARCHAR(255),
        parameters JSONB DEFAULT '[]'::jsonb,
        example_response JSONB,
        requires_query BOOLEAN DEFAULT true,
        is_active BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_endpoints_category ON endpoints(category)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_endpoints_active ON endpoints(is_active)`;
    // columns added after initial deploy — safe on re-run
    await sql`ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS upstream VARCHAR(255)`;
    await sql`ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS parameters JSONB DEFAULT '[]'::jsonb`;
    await sql`ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS example_response JSONB`;
    // multi-provider failover chains: [{ provider, upstream }, ...] tried in order
    await sql`ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS fallbacks JSONB DEFAULT '[]'::jsonb`;

    // api_settings — key/value config (rate limits etc.), admin-editable
    await sql`
      CREATE TABLE IF NOT EXISTS api_settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // providers — upstream service registry + aggregated health
    await sql`
      CREATE TABLE IF NOT EXISTS providers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        base_url VARCHAR(255) NOT NULL,
        api_key_configured BOOLEAN DEFAULT false,
        status VARCHAR(20) DEFAULT 'active',
        avg_response_ms NUMERIC(10,1),
        failure_rate NUMERIC(6,2),
        total_requests INTEGER DEFAULT 0,
        total_failures INTEGER DEFAULT 0,
        last_success_at TIMESTAMP,
        last_failure_at TIMESTAMP,
        last_error VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_providers_status ON providers(status)`;
    await sql`ALTER TABLE providers ADD COLUMN IF NOT EXISTS display_name VARCHAR(100)`;

    // provider_health — per-check health log
    await sql`
      CREATE TABLE IF NOT EXISTS provider_health (
        id SERIAL PRIMARY KEY,
        provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
        ok BOOLEAN NOT NULL,
        response_time_ms INTEGER,
        error VARCHAR(255),
        checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_provider_health_provider ON provider_health(provider_id, checked_at DESC)`;

    // endpoint_usage — daily rollup per endpoint (analytics)
    await sql`
      CREATE TABLE IF NOT EXISTS endpoint_usage (
        id SERIAL PRIMARY KEY,
        endpoint VARCHAR(255) NOT NULL,
        category VARCHAR(50),
        date DATE NOT NULL,
        requests INTEGER NOT NULL DEFAULT 0,
        success INTEGER NOT NULL DEFAULT 0,
        failed INTEGER NOT NULL DEFAULT 0,
        provider_failures INTEGER NOT NULL DEFAULT 0,
        total_response_time_ms BIGINT NOT NULL DEFAULT 0,
        UNIQUE (endpoint, date)
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_endpoint_usage_date ON endpoint_usage(date DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_endpoint_usage_category ON endpoint_usage(category, date DESC)`;

    // Seed upstream provider row (base URL overridable via env)
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('davidcyril', 'Mzazi Tech Inc', ${process.env.DAVIDCYRIL_API_URL || 'https://apis.davidcyril.name.ng'},
              ${Boolean(process.env.DAVIDCYRIL_API_KEY)}, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'Mzazi Tech Inc',
        base_url = EXCLUDED.base_url,
        api_key_configured = EXCLUDED.api_key_configured
    `;

    // Seed provider rows (base URLs overridable via env)
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('drexapp', 'Mzazi Tech Inc', ${process.env.DREXAPP_API_URL || 'https://apis-17ad50309099.herokuapp.com'},
              ${Boolean(process.env.DREXAPP_API_KEY)}, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'Mzazi Tech Inc',
        base_url = EXCLUDED.base_url,
        api_key_configured = EXCLUDED.api_key_configured
    `;

    // Keyless providers — no API keys required (added to keep the platform
    // healthy when the keyed upstreams are unavailable)
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('pollinations', 'Pollinations AI', ${process.env.POLLINATIONS_API_URL || 'https://text.pollinations.ai'},
              false, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'Pollinations AI',
        base_url = EXCLUDED.base_url,
        api_key_configured = false
    `;
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('keyless', 'Keyless Free APIs', 'https://', false, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'Keyless Free APIs',
        api_key_configured = false
    `;
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('ytdl', 'YouTube Multi-Instance', 'https://', false, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'YouTube Multi-Instance',
        api_key_configured = false
    `;
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('social', 'Social Media (FixVX)', 'https://', false, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'Social Media (FixVX)',
        api_key_configured = false
    `;
    // Your own API — base URL + key come from env (MYAPI_*)
    await sql`
      INSERT INTO providers (name, display_name, base_url, api_key_configured, status)
      VALUES ('myapi', 'My Own API', ${process.env.MYAPI_API_URL || ''}, ${Boolean(process.env.MYAPI_API_KEY)}, 'active')
      ON CONFLICT (name) DO UPDATE SET
        display_name = 'My Own API',
        base_url = EXCLUDED.base_url,
        api_key_configured = EXCLUDED.api_key_configured
    `;

    // Seed endpoint registry from provider inventories (DavidCyril + DrexApp).
    // Only endpoints verified against the live upstream are marked active.
    // is_active is intentionally NOT overwritten on re-runs (admin toggles survive).
    const REGISTRY_DIR = path.join(process.cwd(), 'lib', 'api', 'registry');
    const REGISTRIES = [
      { file: 'davidcyril.json', provider: 'davidcyril' },
      { file: 'drexapp.json', provider: 'drexapp' },
      { file: 'pollinations.json', provider: 'pollinations' },
      { file: 'keyless.json', provider: 'keyless' },
      { file: 'ytdl.json', provider: 'ytdl' },
      { file: 'social.json', provider: 'social' },
      { file: 'myapi.json', provider: 'myapi' },
    ];
    // Deterministic precedence for shared paths. During a deploy, many
    // serverless instances seed concurrently; the last writer would win for
    // paths present in BOTH a legacy registry (davidcyril/drexapp) and an
    // override registry (keyless/ytdl/social/myapi/pollinations), which could
    // resurrect a dead provider (e.g. /api/download/play → davidcyril).
    // Override registries therefore own their paths exclusively — enforced
    // both here (legacy registries skip override paths) and in the upsert's
    // WHERE clause (legacy rows may only be replaced by override providers).
    const legacyProviders = ['davidcyril', 'drexapp'];
    const overrideProviders = REGISTRIES.filter(r => !legacyProviders.includes(r.provider)).map(r => r.provider);
    const overridePaths = new Set();
    for (const { file, provider } of REGISTRIES) {
      if (legacyProviders.includes(provider)) continue;
      const overridePath = path.join(REGISTRY_DIR, file);
      if (!fs.existsSync(overridePath)) continue;
      for (const ep of JSON.parse(fs.readFileSync(overridePath, 'utf8'))) {
        overridePaths.add(ep.path);
      }
    }

    for (const { file, provider } of REGISTRIES) {
      const registryPath = path.join(REGISTRY_DIR, file);
      if (!fs.existsSync(registryPath)) continue;
      const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
      for (const ep of registry) {
        // Legacy registries must not overwrite override-owned paths
        if (legacyProviders.includes(provider) && overridePaths.has(ep.path)) continue;
        const paramsDef = {
          required: ep.params.required.map(n => ({ name: n, example: ep.examples?.[n] || null })),
          optional: ep.params.optional.map(n => ({ name: n, example: ep.examples?.[n] || null })),
        };
        await sql`
          INSERT INTO endpoints (path, method, category, name, description, provider, upstream, parameters, requires_query, is_active, fallbacks)
          VALUES (${ep.path}, ${ep.method}, ${ep.category}, ${ep.name}, ${ep.name}, ${provider},
                  ${ep.upstream}, ${JSON.stringify(paramsDef)}, ${ep.params.required.length > 0}, ${ep.active},
                  ${JSON.stringify(ep.fallbacks || [])})
          ON CONFLICT (path) DO UPDATE SET
            method = EXCLUDED.method,
            category = EXCLUDED.category,
            name = EXCLUDED.name,
            provider = EXCLUDED.provider,
            upstream = EXCLUDED.upstream,
            parameters = EXCLUDED.parameters,
            requires_query = EXCLUDED.requires_query,
            fallbacks = EXCLUDED.fallbacks
          WHERE endpoints.provider = ANY(${legacyProviders})
             OR EXCLUDED.provider = ANY(${overrideProviders})
        `;
      }
      console.log(`Seeded ${registry.length} endpoints from ${file}`);
    }

    // Seed configurable rate-limit settings (only if missing)
    await sql`
      INSERT INTO api_settings (key, value) VALUES
        ('rate_limit.FREE', '100'),
        ('rate_limit.PREMIUM', '10000'),
        ('rate_limit.BUSINESS', '100000'),
        ('rate_limit.ADMIN', '-1'),
        ('default_plan', 'FREE')
      ON CONFLICT (key) DO NOTHING
    `;

    // Ensure every existing user has a subscription row
    await sql`
      INSERT INTO subscriptions (user_id, plan, status)
      SELECT id, 'FREE', 'active' FROM users
      WHERE NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = users.id)
    `;

    /* ═══════════════════════════════════════════════════════════════
       BOT — command registry, status + control (mzazi.shop bot)
       ═══════════════════════════════════════════════════════════════ */

    // bot_commands — the WhatsApp bot command registry (admin-editable)
    await sql`
      CREATE TABLE IF NOT EXISTS bot_commands (
        id SERIAL PRIMARY KEY,
        name VARCHAR(64) UNIQUE NOT NULL,
        aliases JSONB DEFAULT '[]'::jsonb,
        description TEXT DEFAULT '',
        category VARCHAR(64) DEFAULT 'General',
        usage TEXT DEFAULT '',
        owner_only BOOLEAN DEFAULT false,
        admin_only BOOLEAN DEFAULT false,
        group_only BOOLEAN DEFAULT false,
        enabled BOOLEAN DEFAULT true,
        code TEXT DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    // Which bot a command belongs to. The bots add this themselves, but the
    // website now serves per-bot registries (GET /api/xmd-command filters on
    // it), so the website must be able to guarantee it exists rather than
    // depending on a bot having run first. '' means the row predates bot
    // profiles and belongs to the primary bot, so nothing disappears here.
    await sql`ALTER TABLE bot_commands ADD COLUMN IF NOT EXISTS profile VARCHAR(64) DEFAULT ''`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bot_commands_name ON bot_commands(name)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bot_commands_enabled ON bot_commands(enabled)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bot_commands_profile ON bot_commands(profile)`;

    // Per-profile uniqueness. `name` was UNIQUE globally, so the two bots could
    // not both own a command called `menu` — the second bot's INSERT failed on
    // the other bot's row. Uniqueness is now scoped to (profile, name): the
    // same command name may exist once per bot, but never twice for one bot.
    // Both statements are idempotent and additive, so this is safe to run
    // against the live database on every boot.
    await sql`ALTER TABLE bot_commands DROP CONSTRAINT IF EXISTS bot_commands_name_key`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS bot_commands_profile_name_key ON bot_commands(profile, name)`;

    // bot_status — heartbeat reported by the running bot
    await sql`
      CREATE TABLE IF NOT EXISTS bot_status (
        bot_id VARCHAR(64) PRIMARY KEY,
        online BOOLEAN DEFAULT false,
        version VARCHAR(32),
        uptime_seconds BIGINT DEFAULT 0,
        telegram_online BOOLEAN DEFAULT false,
        whatsapp_sessions INTEGER DEFAULT 0,
        command_count INTEGER DEFAULT 0,
        last_sync_at TIMESTAMP,
        last_sync_error TEXT,
        last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // bot_control — admin-issued control commands consumed by the bot
    await sql`
      CREATE TABLE IF NOT EXISTS bot_control (
        id SERIAL PRIMARY KEY,
        action VARCHAR(64) NOT NULL,
        payload JSONB DEFAULT '{}'::jsonb,
        status VARCHAR(20) DEFAULT 'pending',
        result TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        claimed_at TIMESTAMP,
        done_at TIMESTAMP
      );
    `;

    // ── Bot-side Prisma tables ────────────────────────────────────────────────
    // The MZAZI XMD bot is a Prisma app with no @@map directives, so it addresses
    // quoted PascalCase tables. mzazi.shop writes to them directly as well
    // (/api/pair, /api/pair/plan, /api/pair/devices) — those routes used to fail
    // with `relation "User" does not exist` on any database where the bot had
    // never run. Created here so the website works before the bot's first boot.
    // Kept in sync with mzazi-xmd/prisma/schema.prisma.
    await sql`
      CREATE TABLE IF NOT EXISTS "User" (
        "id" SERIAL PRIMARY KEY,
        "telegramId" BIGINT NOT NULL,
        "username" TEXT,
        "firstName" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS "User_telegramId_key" ON "User"("telegramId")`;

    await sql`
      CREATE TABLE IF NOT EXISTS "Subscription" (
        "id" SERIAL PRIMARY KEY,
        "userId" INTEGER NOT NULL REFERENCES "User"("id"),
        "plan" TEXT NOT NULL DEFAULT 'FREE',
        "maxDevices" INTEGER NOT NULL DEFAULT 1,
        "startDate" TIMESTAMP(3),
        "endDate" TIMESTAMP(3),
        "status" TEXT NOT NULL DEFAULT 'ACTIVE',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS "Subscription_userId_key" ON "Subscription"("userId")`;

    await sql`
      CREATE TABLE IF NOT EXISTS "WhatsAppSession" (
        "id" SERIAL PRIMARY KEY,
        "userId" INTEGER NOT NULL REFERENCES "User"("id"),
        "phoneNumber" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'ACTIVE',
        "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS "WhatsAppSession_phoneNumber_key" ON "WhatsAppSession"("phoneNumber")`;

    await sql`
      CREATE TABLE IF NOT EXISTS "Payment" (
        "id" SERIAL PRIMARY KEY,
        "userId" INTEGER NOT NULL REFERENCES "User"("id"),
        "reference" TEXT NOT NULL,
        "amount" DOUBLE PRECISION NOT NULL,
        "plan" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "paystackRef" TEXT,
        "couponUsed" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS "Payment_reference_key" ON "Payment"("reference")`;

    await sql`
      CREATE TABLE IF NOT EXISTS "Transaction" (
        "id" SERIAL PRIMARY KEY,
        "userId" INTEGER NOT NULL REFERENCES "User"("id"),
        "type" TEXT NOT NULL,
        "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "description" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS "Coupon" (
        "id" SERIAL PRIMARY KEY,
        "code" TEXT NOT NULL,
        "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "maxUses" INTEGER NOT NULL DEFAULT 1,
        "usesCount" INTEGER NOT NULL DEFAULT 0,
        "expiresAt" TIMESTAMP(3),
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS "Coupon_code_key" ON "Coupon"("code")`;

    await sql`
      CREATE TABLE IF NOT EXISTS "Log" (
        "id" SERIAL PRIMARY KEY,
        "userId" INTEGER REFERENCES "User"("id") ON DELETE SET NULL,
        "action" TEXT NOT NULL,
        "details" TEXT,
        "level" TEXT NOT NULL DEFAULT 'INFO',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // ── payments — written by /api/payment/verify after a Paystack charge ────
    await sql`
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        reference VARCHAR(255) NOT NULL,
        amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'success',
        paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference)`;
    // bot_control.bot_id — the bot a control row is addressed to. The bot adds
    // this to itself on boot, but the admin can enqueue a targeted control (and
    // must be able to address one bot when two are running) before any bot has
    // ever run against this database, so the column has to exist here too.
    await sql`ALTER TABLE bot_control ADD COLUMN IF NOT EXISTS bot_id VARCHAR(64) DEFAULT ''`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bot_control_bot_id ON bot_control(bot_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bot_control_status ON bot_control(status, id)`;

    // bot_config — key/value settings for the bot platform (e.g. bot_api_key)
    await sql`
      CREATE TABLE IF NOT EXISTS bot_config (
        key VARCHAR(64) PRIMARY KEY,
        value TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Seed the command registry from data/bot-commands.json
    // Runs whenever the DB holds fewer commands than the shipped registry file
    // (covers first run + partial-fill recovery). Aliases are passed as an
    // explicit JSON string + ::jsonb cast — neon serializes non-empty JS arrays
    // as Postgres array literals, which jsonb columns reject.
    const botCommandsPath = path.join(process.cwd(), 'data', 'bot-commands.json');
    if (fs.existsSync(botCommandsPath)) {
      const botCount = await sql`SELECT COUNT(*) AS cnt FROM bot_commands`;
      const seedRegistry = JSON.parse(fs.readFileSync(botCommandsPath, 'utf8'));
      const seedList = seedRegistry.commands || [];
      if (parseInt(botCount[0].cnt) < seedList.length) {
        let seeded = 0;
        for (const cmd of seedList) {
          try {
            const r = await sql`
              INSERT INTO bot_commands (name, aliases, description, category, usage, owner_only, admin_only, group_only, enabled, code)
              VALUES (${cmd.name}, ${JSON.stringify(cmd.aliases || [])}::jsonb, ${cmd.description || ''}, ${cmd.category || 'General'},
                      ${cmd.usage || ''}, ${!!cmd.ownerOnly}, ${!!cmd.adminOnly}, ${!!cmd.groupOnly},
                      ${cmd.enabled !== false}, ${cmd.code || ''})
              ON CONFLICT (profile, name) DO NOTHING
              RETURNING id
            `;
            if (r.length) seeded++;
          } catch (e) {
            console.error(`Seed skipped command "${cmd.name}": ${e.message}`);
          }
        }
        console.log(`Seeded ${seeded} bot commands from registry (${seedList.length} in file)`);
      }
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

export { sql };
export default sql;
// This content is patched below in initializeDatabase — see voucher_codes addition


// ─── ensureDatabase ───────────────────────────────────────────────────────────
// Idempotent, memoized schema bootstrap. Every API route that touches the DB
// should `await ensureDatabase()` once before querying. Runs initializeDatabase
// a single time per serverless warm instance; retries on failure.
// Self-healing: if bot_commands disappears after init (e.g. an external
// "prisma db push" dropped it), the next call re-runs the full init.
let _dbInitPromise = null;
export async function ensureDatabase() {
  if (!_dbInitPromise) {
    _dbInitPromise = initializeDatabase().catch((e) => {
      _dbInitPromise = null; // allow a later retry
      throw e;
    });
  }
  await _dbInitPromise;

  try {
    await sql`SELECT 1 FROM bot_commands LIMIT 1`;
  } catch {
    _dbInitPromise = null;
    _dbInitPromise = initializeDatabase().catch((e) => {
      _dbInitPromise = null;
      throw e;
    });
    await _dbInitPromise;
  }
}
