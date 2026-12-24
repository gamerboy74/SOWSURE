// AES-256-GCM encryption for wallet secrets. Server only.
// Used by the wallet Edge Function and supabase/scripts/reencrypt-wallets.ts.
import { Wallet } from "npm:ethers@6.13.5";

// To rotate: add WALLET_ENCRYPTION_KEY_V2, then raise this number.
export const CURRENT_KEY_VERSION = 1;

export interface WalletKeyRow {
  user_id: string;
  wallet_address: string;
  key_version: number;
  encrypted_private_key: string;
  encrypted_mnemonic: string | null;
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function loadKey(version: number): Promise<CryptoKey> {
  const name = `WALLET_ENCRYPTION_KEY_V${version}`;
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  const raw = fromBase64(value);
  if (raw.length !== 32) throw new Error(`${name} must be 32 bytes, base64-encoded`);
  return await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

// Ties a ciphertext to its owner, wallet and field, so it can't be moved to another row.
const context = (userId: string, address: string, field: string) =>
  new TextEncoder().encode(`${userId}:${address.toLowerCase()}:${field}`);

async function encrypt(key: CryptoKey, text: string, additionalData: BufferSource) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData },
    key,
    new TextEncoder().encode(text),
  );
  return `${toBase64(iv)}.${toBase64(new Uint8Array(data))}`;
}

async function decrypt(key: CryptoKey, text: string, additionalData: BufferSource) {
  const [iv, data] = text.split(".").map(fromBase64);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData },
    key,
    data,
  );
  return new TextDecoder().decode(plain);
}

export async function sealWallet(
  userId: string,
  address: string,
  privateKey: string,
  mnemonic: string,
): Promise<WalletKeyRow> {
  const key = await loadKey(CURRENT_KEY_VERSION);
  return {
    user_id: userId,
    wallet_address: address,
    key_version: CURRENT_KEY_VERSION,
    encrypted_private_key: await encrypt(key, privateKey, context(userId, address, "private_key")),
    encrypted_mnemonic: mnemonic
      ? await encrypt(key, mnemonic, context(userId, address, "mnemonic"))
      : null,
  };
}

export async function openWallet(row: WalletKeyRow) {
  const key = await loadKey(row.key_version);
  const { user_id, wallet_address } = row;
  const privateKey = await decrypt(
    key,
    row.encrypted_private_key,
    context(user_id, wallet_address, "private_key"),
  );
  const mnemonic = row.encrypted_mnemonic
    ? await decrypt(key, row.encrypted_mnemonic, context(user_id, wallet_address, "mnemonic"))
    : "";
  if (new Wallet(privateKey).address.toLowerCase() !== wallet_address.toLowerCase()) {
    throw new Error("Decrypted key does not match the wallet address");
  }
  return { address: wallet_address, privateKey, mnemonic };
}
