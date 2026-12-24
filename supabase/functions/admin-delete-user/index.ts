import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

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

  const isAdmin = async (id: string) => {
    const { data, error } = await admin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", id)
      .limit(1);
    if (error) throw error;
    return data.length > 0;
  };

  try {
    if (!(await isAdmin(user.id))) return reply(403, { error: "Admins only" });

    const body = await req.json().catch(() => null);
    const userId = body?.userId;
    if (typeof userId !== "string" || !UUID.test(userId)) {
      return reply(400, { error: "A valid userId is required" });
    }
    if (await isAdmin(userId)) {
      return reply(403, { error: "Admin accounts cannot be deleted here" });
    }

    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
    return reply(200, { success: true });
  } catch (err) {
    console.error("admin-delete-user failed:", err);
    return reply(500, { error: "Failed to delete user" });
  }
});
