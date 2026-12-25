import "server-only";
import { createClient } from "@supabase/supabase-js";

// Uses the service role key, which bypasses RLS. Only call this after
// requireAdmin().
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
