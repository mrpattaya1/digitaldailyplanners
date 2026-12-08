import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public project values (safe to ship in the browser; access is enforced by
// Row Level Security). Env vars override them, e.g. for a staging project.
const DEFAULT_URL = "https://brxjlvqezodcvrvdmner.supabase.co";
const DEFAULT_KEY = "sb_publishable_mYQSs3-BSs2aLP227eCJag_WdsIX0Lp";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL;
const key = ((import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined) || DEFAULT_KEY;

/** True when no Supabase project is configured: the site runs on sample data. */
export const isDemo = !url || !key;

export const supabase: SupabaseClient | null = isDemo
  ? null
  : createClient(url!, key!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
    });
