import { supabase } from "./supabase";

// Deleting an auth user needs the service role key, which must never reach the
// browser. The admin-delete-user Edge Function holds it and checks the caller.
export async function deleteAuthUser(userId: string): Promise<void> {
  const { error } = await supabase.functions.invoke("admin-delete-user", {
    body: { userId },
  });
  if (error) throw error;
}
