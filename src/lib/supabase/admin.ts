import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";
import { getSupabasePublicEnv } from "./env";

/** Bypasses row-level security: call only after the caller's role has been checked. */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY must be set (see .env.example)");
  }
  return createClient<Database>(getSupabasePublicEnv().url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
