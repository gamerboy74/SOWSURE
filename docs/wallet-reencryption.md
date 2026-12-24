# Wallet re-encryption plan

Wallet secrets used to be encrypted in the browser with `VITE_WALLET_ENCRYPTION_KEY`, which was
public. They now live in `wallet_keys`, encrypted with `WALLET_ENCRYPTION_KEY_V1`, which only the
server holds. This plan moves existing wallets across without changing any address.

## What this does not fix

Re-encrypting protects the stored copy from now on. It does not make existing wallets safe: the old
encryption key and the Supabase service role key were both public, so anyone may already have
copied and decrypted them. Treat every existing private key as known to others.

The app only runs on Sepolia, a test network, so no real money should be involved. Before using
mainnet or storing anything of value, give every user a **new** wallet. Finish or cancel their open
contracts first, because those are tied to the old address.

## Before you start

- Replace the exposed Supabase service role key. Otherwise anyone holding it can read
  `wallet_keys` and the old data, and call admin APIs.
- Take a database backup and check that you can restore it.
- Create the new key and store it in a password manager. **If it is lost, every wallet is lost.**

  ```powershell
  $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
  ```

- Fill in `.env.migration` (git-ignored). The old key is already there. Add `SUPABASE_URL`, the new
  `SUPABASE_SERVICE_ROLE_KEY` and `WALLET_ENCRYPTION_KEY_V1`.
  Keep the two `WS_NO_...` lines: they stop unrelated packages on your computer from breaking the script.

## Steps

1. **Create the table.** Run `supabase/migrations/20261224000100_wallet_keys.sql`.
2. **Set the server secret.** Add `WALLET_ENCRYPTION_KEY_V1` under Edge Functions → Secrets in the
   Supabase dashboard. It must be the same value as in `.env.migration`.
3. **Deploy the function.**

   ```powershell
   supabase functions deploy wallet
   ```

4. **Dry run.** Decrypts and checks every wallet, writes nothing.

   ```powershell
   deno run --no-lock --node-modules-dir=none --env-file=.env.migration --allow-env --allow-net supabase/scripts/reencrypt-wallets.ts
   ```

   Continue only when `failed` is 0. Each failure is listed by wallet ID with a reason.
5. **Copy the wallets.** Each one is written, read back and compared. The old data is untouched.

   ```powershell
   deno run --no-lock --node-modules-dir=none --env-file=.env.migration --allow-env --allow-net supabase/scripts/reencrypt-wallets.ts --apply
   ```

6. **Release the new website**, straight after step 5. Until then, the old site keeps working.
7. **Run step 5 again** to pick up wallets created on the old site in the meantime. Until this is
   done, those users see "No wallet found". Their wallet is not replaced.
8. **Test** with an existing user (send a small transfer) and a new user (create a wallet).
9. **Wait a few days**, then run step 5 once more. It should report `copied: 0` and `failed: 0`.
10. **Remove the old data.** Run `supabase/scripts/drop-legacy-wallet-columns.sql`. It refuses to run
    if any wallet has not been copied. Then delete `.env.migration`, and old backups when you no
    longer need them, since they still contain the old ciphertext.

## Going back

Up to step 9 the old data is intact, so you can return to the old website for wallets that existed
before step 6. Wallets created on the new site exist only in `wallet_keys`, and the old site can't
open them. After step 10, the only way back is the backup.

## Still in the browser

Transactions are signed in the browser, so a signed-in user's own private key is sent to their
browser when they sign. A malicious script on the page, or a stolen session, could take that user's
key. It no longer exposes anyone else's. Signing on the server would close this gap too.
