-- MZAZI TECH — passkeys (WebAuthn). Applied to Neon 2026-12-21.
-- One row per registered passkey; the private key never leaves the device.
CREATE TABLE IF NOT EXISTS passkeys (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id text NOT NULL UNIQUE,
  public_key text NOT NULL,               -- base64url COSE public key
  counter bigint NOT NULL DEFAULT 0,      -- signature counter (replay protection)
  transports text,                        -- JSON array: ["internal"], ["hybrid"] …
  name text,                              -- user label, e.g. "My phone"
  device_type text,                       -- 'singleDevice' | 'multiDevice'
  backed_up boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
CREATE INDEX IF NOT EXISTS passkeys_user_id_idx ON passkeys(user_id);
