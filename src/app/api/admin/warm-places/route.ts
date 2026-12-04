import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * warmplacescache — honest stub: this deployment has NO live fetching
 * from OpenStreetMap. It only counts the rows already stored in
 * places_cache (seeded data, source='seed') grouped by country and
 * reports them. It never claims a live fetch happened.
 */
export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user || !user.is_admin) {
      return Response.json({ ok: false, error: 'هذه الصفحة للمشرفين فقط' }, { status: 403 });
    }
    const db = getServerClient();
    const { data, error } = await db.from('places_cache').select('country_code, source');
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    const rows = (data ?? []) as { country_code: string; source: string }[];
    const byCountry: Record<string, number> = {};
    const bySource: Record<string, number> = {};
    for (const r of rows) {
      byCountry[r.country_code] = (byCountry[r.country_code] ?? 0) + 1;
      bySource[r.source] = (bySource[r.source] ?? 0) + 1;
    }
    return Response.json({
      ok: true,
      cached: rows.length,
      by_country: byCountry,
      by_source: bySource,
      note: 'الأماكن المحفوظة من seed.sql — لا يوجد جلب حي من OpenStreetMap في هذه النسخة',
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}

export async function GET() {
  // Read-only view of the same counts (admin only), for the dashboard.
  return POST();
}
