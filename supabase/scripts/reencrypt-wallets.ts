// Copies wallet secrets from the old browser-side encryption into wallet_keys.
// Dry run by default; add --apply to write. Safe to run again at any time.
// Never changes or deletes the old data, and never prints a secret.
// See docs/wallet-reencryption.md for when to run it.
import { createClient } from "npm:@supabase/supabase-js@2";
import CryptoJS from "npm:crypto-js@4.2.0";
import { Wallet } from "npm:ethers@6.13.5";
import { openWallet, sealWallet } from "../functions/_shared/walletCrypto.ts";

const PAGE = 500;
const apply = Deno.args.includes("--apply");

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) {
    console.error(`${name} is not set`);
    Deno.exit(1);
  }
  return value;
};

const legacyKey = env("LEGACY_WALLET_ENCRYPTION_KEY");
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const decryptLegacy = (text: string) =>
  CryptoJS.AES.decrypt(text, legacyKey).toString(CryptoJS.enc.Utf8);

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const counts = { ready: 0, copied: 0, alreadyDone: 0, noWallet: 0, failed: 0 };

async function loadKey(userId: string) {
  const { data, error } = await db
    .from("wallet_keys")
    .select("user_id, wallet_address, key_version, encrypted_private_key, encrypted_mnemonic")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// deno-lint-ignore no-explicit-any
async function migrate(row: any) {
  const existing = await loadKey(row.user_id);
  if (existing) {
    await openWallet(existing);
    if (!row.wallet_address || !same(existing.wallet_address, row.wallet_address)) {
      throw new Error("wallets and wallet_keys have different addresses");
    }
    counts.alreadyDone++;
    return;
  }
  if (!row.wallet_address && !row.encrypted_private_key) {
    counts.noWallet++;
    return;
  }
  if (!row.wallet_address || !row.encrypted_private_key) {
    throw new Error("address or encrypted key is missing");
  }

  let privateKey = "";
  let address = "";
  try {
    privateKey = decryptLegacy(row.encrypted_private_key);
    address = new Wallet(privateKey).address;
  } catch {
    // Don't surface the original error: it could contain key material.
    throw new Error("the old key does not decrypt this wallet");
  }
  if (!same(address, row.wallet_address)) {
    throw new Error("decrypted key belongs to a different address");
  }

  let mnemonic = "";
  if (row.encrypted_mnemonic) {
    let mnemonicAddress = "";
    try {
      mnemonic = decryptLegacy(row.encrypted_mnemonic);
      if (mnemonic) mnemonicAddress = Wallet.fromPhrase(mnemonic).address;
    } catch {
      throw new Error("the recovery phrase does not decrypt");
    }
    if (mnemonic && !same(mnemonicAddress, address)) {
      throw new Error("the recovery phrase belongs to a different address");
    }
  }

  const sealed = await sealWallet(row.user_id, address, privateKey, mnemonic);
  if (!apply) {
    await openWallet(sealed);
    counts.ready++;
    return;
  }

  const { error } = await db.from("wallet_keys").insert(sealed);
  if (error) throw new Error(error.message);
  const saved = await loadKey(row.user_id);
  const opened = saved && await openWallet(saved);
  if (!opened || opened.privateKey !== privateKey || opened.mnemonic !== mnemonic) {
    throw new Error("saved copy does not match the original");
  }
  counts.copied++;
}

let lastId = "00000000-0000-0000-0000-000000000000";
while (true) {
  const { data, error } = await db
    .from("wallets")
    .select("id, user_id, wallet_address, encrypted_private_key, encrypted_mnemonic")
    .gt("id", lastId)
    .order("id")
    .limit(PAGE);
  if (error) {
    console.error("Could not read wallets:", error.message);
    Deno.exit(1);
  }
  if (data.length === 0) break;
  for (const row of data) {
    try {
      await migrate(row);
    } catch (err) {
      counts.failed++;
      console.error(`FAILED wallet ${row.id}: ${(err as Error).message}`);
    }
  }
  lastId = data[data.length - 1].id;
}

console.log(apply ? "Applied:" : "Dry run, nothing written:", counts);
if (counts.failed) Deno.exit(1);
