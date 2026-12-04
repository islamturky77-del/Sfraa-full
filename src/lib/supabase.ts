import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Browser client: only the public anon key. RLS is enabled on every
// table with NO public policies, so the browser client alone cannot
// read or write user data. All writes go through /api/* routes.
export function getBrowserClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  return createClient(url, anonKey);
}

// Server client: service_role key — SERVER ONLY, never in the browser.
// Used by API routes (src/app/api/*) for all reads/writes, mirroring the
// original sfraa server actions.
export function getServerClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (server only)');
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

// Storage bucket for image uploads (Supabase Storage, free 1 GB).
export function getStorageBucket(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'sfraa-uploads';
}
