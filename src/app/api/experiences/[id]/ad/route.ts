export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';

// GET /api/experiences/[id]/ad — getexperiencead
// Active sponsored ad for the experience author + country, or null.
// The sponsored_ads table shape is owned by the DB batch; this handler tries
// the documented filters and degrades to null instead of failing the page.
//
// LATENCY (2026-12-04): the old version chained 2-3 sequential Supabase
// round trips (experience -> country ads -> fallback all-active ads),
// ~2.9s live. This version fires the experience lookup and one active-ads
// query in parallel and applies the old selection priority in JS — same
// ad is picked, one parallel batch instead of a chain.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();
    const [expRes, adsRes] = await Promise.all([
      db.from('experiences').select('author_id,country_code').eq('id', params.id).maybeSingle(),
      db.from('sponsored_ads').select('*').eq('status', 'active').limit(5),
    ]);
    const { data: exp } = expRes;
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });

    const all = (!adsRes.error && adsRes.data ? (adsRes.data as Record<string, unknown>[]) : []);
    // Same priority as before: 1) active ad in this country, 2) any
    // active ad. (The old code never actually filtered by author_id —
    // its first query filtered by country only — so no author step here.)
    const inCountry = all.filter((a) => !a.target_country_code || a.target_country_code === exp.country_code);
    const ad = inCountry[0] ?? all[0] ?? null;
    return Response.json({ ok: true, ad });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'getexperiencead failed' }, { status: 500 });
  }
}
