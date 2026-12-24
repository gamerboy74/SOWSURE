-- Wallet secrets, encrypted with a key that only the server holds.
-- Kept apart from wallets because users can read and update their own wallets row.
CREATE TABLE IF NOT EXISTS wallet_keys (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL UNIQUE,
  key_version INTEGER NOT NULL,
  encrypted_private_key TEXT NOT NULL,
  encrypted_mnemonic TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- No policies on purpose: only the service role can reach this table.
ALTER TABLE wallet_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON wallet_keys FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON wallet_keys TO service_role;
