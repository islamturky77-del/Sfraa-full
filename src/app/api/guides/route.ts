export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import type { GuideRow, UserRow } from '@/lib/types';

type GuideWithUser = GuideRow & {
  user: Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url' | 'is_verified'> | null;
  rating_avg: number;
  rating_count: number;
};

async function enrichGuides(db: ReturnType<typeof getServerClient>, guides: GuideRow[]): Promise<GuideWithUser[]> {
  if (guides.length === 0) return [];
  const ids = guides.map((g) => g.user_id);
  const { data: users } = await db
    .from('users')
    .select('id, name, username, avatar_url, is_verified')
    .in('id', ids);
  const byId = new Map<string, Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url' | 'is_verified'>>(
    ((users ?? []) as Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url' | 'is_verified'>[]).map((u) => [u.id, u]),
  );
  const { data: reviews } = await db.from('guide_reviews').select('guide_id, stars').in('guide_id', ids);
  const sums = new Map<string, { sum: number; n: number }>();
  for (const r of (reviews ?? []) as { guide_id: string; stars: number }[]) {
    const cur = sums.get(r.guide_id) ?? { sum: 0, n: 0 };
    cur.sum += Number(r.stars) || 0;
    cur.n += 1;
    sums.set(r.guide_id, cur);
  }
  return guides.map((g) => {
    const s = sums.get(g.user_id);
    // Blend the preview rating baseline with real reviews: the baseline is
    // the guide's published history (e.g. 4.9 from 132 reviews); the seeded
    // + new written reviews add on top of it.
    const baseN = Number(g.rating_base_count ?? 0) || 0;
    const baseAvg = Number(g.rating_base_avg ?? 0) || 0;
    const n = (s?.n ?? 0) + baseN;
    const total = (s?.sum ?? 0) + baseAvg * baseN;
    return {
      ...g,
      user: byId.get(g.user_id) ?? null,
      rating_avg: n > 0 ? total / n : 0,
      rating_count: n,
    };
  });
}

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

// GET getguides — list guides with filters: ?country=EG&tour_type=food&language=ar&max_rate=20
export async function GET(req: Request) {
  try {
    const db = getServerClient();
    const url = new URL(req.url);
    const country = url.searchParams.get('country') || '';
    const tourType = url.searchParams.get('tour_type') || '';
    const language = url.searchParams.get('language') || '';
    const maxRate = url.searchParams.get('max_rate') || '';

    let q = db.from('guides').select('*').eq('is_active', true).order('created_at', { ascending: true });
    if (country) q = q.eq('country_code', country.toUpperCase());
    if (tourType) q = q.contains('tour_types', [tourType]);
    if (language) q = q.contains('languages', [language]);
    if (maxRate) {
      const m = Number(maxRate);
      if (!Number.isNaN(m)) q = q.lte('hourly_rate', m);
    }
    const { data, error } = await q;
    if (error) return bad(error.message, 500);
    const guides = await enrichGuides(db, (data ?? []) as GuideRow[]);
    return Response.json({ ok: true, guides });
  } catch (e) {
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST upsertguideprofile — traveler only, one profile per member (upsert on user_id)
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    if (me.role !== 'traveler') return bad('ملف المرشد متاح للمسافرين (traveler) فقط', 403);
    const body = await req.json().catch(() => ({}));
    const city = String(body.city ?? '').trim();
    const countryCode = String(body.country_code ?? '').trim().toUpperCase();
    const tourTypes = Array.isArray(body.tour_types) ? body.tour_types.map(String).filter(Boolean) : [];
    const languages = Array.isArray(body.languages) ? body.languages.map(String).filter(Boolean) : [];
    const hourlyRate = Number(body.hourly_rate);
    const yearsResidence = Number(body.years_residence ?? 0);
    const maxGroup = Number(body.max_group ?? 1);
    const bio = body.bio == null ? null : String(body.bio);
    const isActive = body.is_active !== false;
    if (!city) return bad('المدينة مطلوبة');
    if (!/^[A-Z]{2}$/.test(countryCode)) return bad('رمز الدولة مطلوب (حرفان، مثال EG)');
    if (tourTypes.length === 0) return bad('اختر نوع جولة واحدًا على الأقل');
    if (languages.length === 0) return bad('اختر لغة واحدة على الأقل');
    if (!Number.isFinite(hourlyRate) || hourlyRate <= 0) return bad('السعر بالساعة يجب أن يكون أكبر من صفر');
    if (!Number.isFinite(yearsResidence) || yearsResidence < 0) return bad('سنوات الإقامة غير صحيحة');
    if (!Number.isInteger(maxGroup) || maxGroup < 1) return bad('الحد الأقصى للمجموعة يجب أن يكون 1 على الأقل');

    const db = getServerClient();
    const row = {
      user_id: me.id,
      city,
      country_code: countryCode,
      tour_types: tourTypes,
      languages,
      hourly_rate: hourlyRate,
      years_residence: Math.floor(yearsResidence),
      max_group: maxGroup,
      is_active: isActive,
      bio,
    };
    const { data, error } = await db.from('guides').upsert(row, { onConflict: 'user_id' }).select('*').single();
    if (error) return bad(error.message, 500);
    return Response.json({ ok: true, guide: data });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
