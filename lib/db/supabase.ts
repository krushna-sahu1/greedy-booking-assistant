import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Server-only Supabase client using the secret key (sb_secret_...). It bypasses RLS, which is why
 * it lives here and is only imported by route handlers. The browser never gets a Supabase key:
 * the tables have RLS on and no grants for anon/authenticated.
 */
let client: SupabaseClient<Database> | null | undefined;

export function db(): SupabaseClient<Database> | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  client = url && key ? createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}
