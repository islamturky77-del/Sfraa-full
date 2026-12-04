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
//
// IMPORTANT — cache: 'no-store' on every request (2026-12-04, plans paradox):
// Next.js 14 patches the global fetch and caches GETs in its Data Cache by
// default (revalidate: false = forever). `export const dynamic =
// 'force-dynamic'` does NOT stop this: in Next 14.2.5 it only sets
// forceDynamic on the route, while the patched fetch still defaults to
// "auto cache" (the Authorization-header auto-no-cache only kicks in when
// the route's revalidate is 0, which force-dynamic does not set). The result
// was that /api/experiences/[id] served the pre-COMBINED_LIVE_DB_FIXES.sql
// row (costs-only plans, stale views_count) for ids first requested before
// the SQL fix, indefinitely — and the Vercel Data Cache persists across
// deployments, so a plain redeploy cannot clear it. Forcing no-store here,
// at the single choke point every server route uses, makes every Supabase
// read go live to PostgREST.
function noStoreFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, { ...init, cache: 'no-store' });
}

export function getServerClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (server only)');
  }
  return createClient(url, serviceKey, { auth: { persistSession: false }, global: { fetch: noStoreFetch } });
}

// Storage bucket for image uploads (Supabase Storage, free 1 GB).
export function getStorageBucket(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'sfraa-uploads';
}
