// Shared HTTP helpers: strict CORS, JSON responses, auth, Supabase clients.
import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2.120.0";

const SITE_URL = (Deno.env.get("SITE_URL") ?? "https://digitaldailyplanners.com").replace(/\/$/, "");
const ALLOWED = new Set(
  [SITE_URL, "https://www.digitaldailyplanners.com", ...(Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",")]
    .map((s) => s.trim())
    .filter(Boolean),
);

export function siteUrl() {
  return SITE_URL;
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed = ALLOWED.has(origin) || /^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(origin) ? origin : SITE_URL;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

/** Use when the request came from a browser origin; returns the origin to send people back to. */
export function returnBase(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  return ALLOWED.has(origin) || /^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(origin) ? origin : SITE_URL;
}

export function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function admin(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireUser(req: Request): Promise<User> {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) throw new HttpError(401, "Please sign in.");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
  const client = createClient(Deno.env.get("SUPABASE_URL")!, anonKey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new HttpError(401, "Your session has expired. Please sign in again.");
  return data.user;
}

export async function readJson<T>(req: Request, max = 10_000): Promise<T> {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, "Request too large.");
  try {
    return (text ? JSON.parse(text) : {}) as T;
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function assertUuid(v: unknown, name: string): string {
  if (typeof v !== "string" || !UUID.test(v)) throw new HttpError(400, `Invalid ${name}.`);
  return v;
}

/** Wraps a handler with CORS preflight, method check and error handling. */
export function handler(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
    if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof HttpError) return json(req, { error: e.message }, e.status);
      console.error(e);
      return json(req, { error: "Something went wrong. Please try again." }, 500);
    }
  };
}
