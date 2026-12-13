import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/** Cookie-less anon client for cacheable catalogue reads. */
export const supabasePublic = () =>
  createClient(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false } });
