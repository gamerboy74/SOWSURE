// Creates wallets and hands a signed-in user their own signing key.
// The encryption key stays here; signing still happens in the user's browser.
import { createClient } from "npm:@supabase/supabase-js@2";
import { Wallet } from "npm:ethers@6.13.5";
import { openWallet, sealWallet, type WalletKeyRow } from "../_shared/walletCrypto.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

const UNIQUE_VIOLATION = "23505";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

  // Supabase provides both variables to deployed functions.
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /i, "");
  if (!token) return reply(401, { error: "Not signed in" });
  const { data: { user }, error: userError } = await admin.auth.getUser(token);
  if (userError || !user) return reply(401, { error: "Not signed in" });

  const findKey = async (): Promise<WalletKeyRow | null> => {
    const { data, error } = await admin
      .from("wallet_keys")
      .select("user_id, wallet_address, key_version, encrypted_private_key, encrypted_mnemonic")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    return data;
  };

  try {
    const body = await req.json().catch(() => null);
    const action = body?.action;
    if (action !== "create" && action !== "signing-key") {
      return reply(400, { error: "Unknown action" });
    }

    const { data: wallet, error: walletError } = await admin
      .from("wallets")
      .select("wallet_address")
      .eq("user_id", user.id)
      .maybeSingle();
    if (walletError) throw walletError;

    let row = await findKey();

    // An address without a server-side key is a wallet that has not been
    // re-encrypted yet. Never replace it: that would orphan the old key.
    if (!row && wallet?.wallet_address) {
      return reply(409, { error: "This wallet is waiting to be migrated" });
    }

    if (action === "signing-key") {
      if (!row) return reply(404, { error: "No wallet found" });
      const { address, privateKey } = await openWallet(row);
      return reply(200, { address, privateKey });
    }

    if (!row) {
      const fresh = Wallet.createRandom();
      const sealed = await sealWallet(
        user.id,
        fresh.address,
        fresh.privateKey,
        fresh.mnemonic?.phrase ?? "",
      );
      const { error } = await admin.from("wallet_keys").insert(sealed);
      // A parallel request may have created the wallet first; use that one.
      if (error && error.code !== UNIQUE_VIOLATION) throw error;
      row = await findKey();
      if (!row) throw new Error("Wallet key was not saved");
    }

    const opened = await openWallet(row);

    if (!wallet?.wallet_address) {
      const { error } = await admin.from("wallets").upsert(
        { user_id: user.id, wallet_address: row.wallet_address, network: "sepolia" },
        { onConflict: "user_id" },
      );
      if (error) throw error;
    }

    return reply(200, opened);
  } catch (err) {
    console.error("wallet function failed:", err instanceof Error ? err.message : err);
    return reply(500, { error: "Wallet request failed" });
  }
});
