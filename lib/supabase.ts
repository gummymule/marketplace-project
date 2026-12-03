import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const LISTING_IMAGES_BUCKET = "listing-images";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Accept the new publishable key (sb_publishable_...) or the legacy anon key.
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/** Shared Supabase client (anon key). Returns null when env vars are missing. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export type Listing = {
  id: string;
  created_at: string;
  title: string;
  description: string;
  price: number;
  email: string;
  category: string;
  location: string | null;
  image_url: string;
  sold: boolean;
  sold_at: string | null;
};
