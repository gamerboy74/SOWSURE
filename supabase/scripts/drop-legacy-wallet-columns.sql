-- LAST STEP of docs/wallet-reencryption.md. Cannot be undone without a backup.
-- Kept out of supabase/migrations so `supabase db push` can't run it early.
BEGIN;
LOCK TABLE wallets IN ACCESS EXCLUSIVE MODE;

DO $$
DECLARE
  pending INTEGER;
BEGIN
  SELECT COUNT(*) INTO pending
  FROM wallets w
  LEFT JOIN wallet_keys k
    ON k.user_id = w.user_id AND LOWER(k.wallet_address) = LOWER(w.wallet_address)
  WHERE (w.wallet_address IS NOT NULL
      OR w.encrypted_private_key IS NOT NULL
      OR w.encrypted_mnemonic IS NOT NULL)
    AND k.user_id IS NULL;
  IF pending > 0 THEN
    RAISE EXCEPTION '% wallet(s) are not migrated yet; nothing was dropped', pending;
  END IF;
END $$;

ALTER TABLE wallets
  DROP COLUMN encrypted_private_key,
  DROP COLUMN encrypted_mnemonic;

COMMIT;
