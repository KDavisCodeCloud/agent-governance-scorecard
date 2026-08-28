import { createClient } from "@supabase/supabase-js";

// Server-side only -- uses the service role key, never exposed to the
// client. This is a public lead-gen tool with no per-visitor auth, so
// there's no anon-key/RLS-scoped browser client at all; every write goes
// through this service-role client from an API route.
export function getSupabaseServerClient() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}
