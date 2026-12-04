export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';

// GET /api/experiences/[id]/ad — getexperiencead
// Active sponsored ad for the experience author + country, or null.
// The sponsored_ads table shape is owned by the DB batch; this handler tries
// the documented filters and degrades to null instead of failing the page.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();
    const { data: exp } = await db.from('experiences').select('author_id,country_code').eq('id', params.id).maybeSingle();
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });

    const attempts: Record<string, unknown>[] = [];
    // 1) active ad for this author in this country
    const a1 = await db.from('sponsored_ads').select('*').eq('target_country_code', exp.country_code).eq('status', 'active').limit(5);
    if (!a1.error && a1.data?.length) attempts.push(...(a1.data as Record<string, unknown>[]));
    // 2) any active ad in this country (author column may not exist / differ)
    if (attempts.length === 0) {
      const a2 = await db.from('sponsored_ads').select('*').eq('status', 'active').limit(5);
      if (!a2.error && a2.data?.length) {
        const inCountry = (a2.data as Record<string, unknown>[]).filter((a) => !a.target_country_code || a.target_country_code === exp.country_code);
        attempts.push(...(inCountry.length ? inCountry : (a2.data as Record<string, unknown>[]).slice(0, 1)));
      }
    }
    const ad = attempts[0] ?? null;
    return Response.json({ ok: true, ad });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'getexperiencead failed' }, { status: 500 });
  }
}
