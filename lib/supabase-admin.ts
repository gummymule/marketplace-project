import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only client that bypasses RLS. Used for sellers, orders and marking listings sold.
// Accepts the new secret key (sb_secret_...) or the legacy service_role key.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: SupabaseClient | null = null;

/**
 * fetch that retries network-level failures ("TypeError: fetch failed", connection resets).
 * Every write made with this client is idempotent (upserts on unique keys, conditional
 * updates), so repeating a request whose response was lost is safe.
 */
async function fetchWithRetry(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const attempts = 3;
  for (let i = 1; ; i++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      if (i >= attempts || init?.signal?.aborted) throw err;
      await new Promise((r) => setTimeout(r, 250 * i));
    }
  }
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!url || !secretKey) return null;
  client ??= createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithRetry },
  });
  return client;
}

export type Seller = {
  email: string;
  stripe_account_id: string;
  charges_enabled: boolean;
  payouts_enabled: boolean;
  details_submitted: boolean;
};

export async function getSellerByEmail(email: string): Promise<Seller | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin
    .from("sellers")
    .select("*")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return (data as Seller | null) ?? null;
}
