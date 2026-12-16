export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Belt-and-braces with lib/supabase.ts (no-store fetch): force-no-store
// disables the Next.js Data Cache for every fetch in this route, so rows
// updated after first request are never served stale.
export const fetchCache = 'force-no-store';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import { notifyCountryFollowers } from '@/lib/notifications';
import type { ExperienceRow } from '@/lib/types';
import { TRIP_TYPE_AR_TO_EN, BUDGET_AR_TO_EN, SEASON_AR_TO_EN, mapFilterParam, normalizeSort } from '@/lib/travelFilters';

// GET /api/experiences — list with filters country/trip_type/budget/season/sort
// POST /api/experiences — publishexperience (traveler role only)
export async function GET(req: Request) {
  try {
    const db = getServerClient();
    const url = new URL(req.url);
    const country = url.searchParams.get('country');
    // UI sends Arabic labels; experiences store English keys — translate
    // (exact eq on the Arabic label matched nothing). English passes through.
    const tripType = mapFilterParam(url.searchParams.get('trip_type'), TRIP_TYPE_AR_TO_EN);
    const budget = mapFilterParam(url.searchParams.get('budget'), BUDGET_AR_TO_EN);
    const season = mapFilterParam(url.searchParams.get('season'), SEASON_AR_TO_EN);
    const sort = normalizeSort(url.searchParams.get('sort'));
    const budgetMaxRaw = Number(url.searchParams.get('budget_max'));
    const budgetMax = Number.isFinite(budgetMaxRaw) && budgetMaxRaw > 0 ? budgetMaxRaw : null;
    const text = (url.searchParams.get('q') ?? '').replace(/[,()*%_\\"]/g, ' ').trim().slice(0, 80);
    const authorId = url.searchParams.get('author_id');
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') ?? '30', 10) || 30, 1), 100);

    let q = db.from('experiences').select('*, users:author_id(id,name,username,avatar_url,nationality)');
    if (country) q = q.eq('country_code', country.toUpperCase());
    if (tripType) q = q.eq('trip_type', tripType);
    if (budget) q = q.eq('budget_tier', budget);
    if (season) q = q.eq('season', season);
    if (authorId) q = q.eq('author_id', authorId);
    if (budgetMax !== null) q = q.lte(budget === 'luxury' ? 'luxury_total' : 'economy_total', budgetMax);
    if (text.length >= 2) q = q.or(`title.ilike.%${text}%,title_en.ilike.%${text}%,city.ilike.%${text}%`);
    if (sort === 'popular') q = q.order('views_count', { ascending: false }).order('created_at', { ascending: false });
    else if (sort === 'top-rated') q = q.order('rating_avg', { ascending: false }).order('rating_count', { ascending: false }).order('created_at', { ascending: false });
    else if (sort === 'cheapest') q = q.order('economy_total', { ascending: true, nullsFirst: false }).order('rating_avg', { ascending: false });
    else q = q.order('created_at', { ascending: false });
    q = q.limit(limit);

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    const me = await getSessionUser().catch(() => null);
    return Response.json({ ok: true, experiences: data ?? [], user: me ? { id: me.id, role: me.role } : null });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'list failed' }, { status: 500 });
  }
}

const TRIP_TYPES = ['عائلي', 'مغامرة', 'ثقافي', 'شاطئ', 'طعام', 'تاريخي', 'رومانسي', 'اقتصادي', 'فاخر', 'solo', 'family', 'adventure', 'culture', 'beach', 'food', 'history', 'romantic', 'budget', 'luxury', 'couple', 'youth', 'kids'];
const SEASONS = ['شتاء', 'ربيع', 'صيف', 'خريف', 'winter', 'spring', 'summer', 'autumn'];
const BUDGET_TIERS = ['اقتصادي', 'متوسط', 'فاخر', 'budget', 'mid', 'luxury'];

export async function POST(req: Request) {
  try {
    const me = await requireUser();
    if (me.role !== 'traveler') {
      return Response.json({ ok: false, error: 'النشر متاح لحسابات المسافرين فقط — بدّل دور حسابك إلى مسافر' }, { status: 403 });
    }
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return Response.json({ ok: false, error: 'بيانات غير صالحة' }, { status: 400 });
    const title = String(body.title ?? '').trim();
    const text = String(body.body ?? '').trim();
    const countryCode = String(body.country_code ?? '').trim().toUpperCase();
    if (!title) return Response.json({ ok: false, error: 'العنوان مطلوب' }, { status: 400 });
    if (!text) return Response.json({ ok: false, error: 'نص التجربة مطلوب' }, { status: 400 });
    if (!/^[A-Z]{2}$/.test(countryCode)) return Response.json({ ok: false, error: 'رمز الدولة غير صالح (حرفان)' }, { status: 400 });

    const num = (v: unknown): number | null => {
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : null;
    };
    const plan = (v: unknown): Record<string, unknown> | null => {
      if (v === null || v === undefined || v === '') return null;
      if (typeof v === 'object') return v as Record<string, unknown>;
      if (typeof v === 'string') {
        try { return JSON.parse(v) as Record<string, unknown>; } catch { return null; }
      }
      return null;
    };
    const images = Array.isArray(body.images)
      ? (body.images as unknown[]).map((x) => String(x)).filter(Boolean).slice(0, 30)
      : [];
    const str = (v: unknown, max: number): string | null => {
      const t = typeof v === 'string' ? v.trim() : '';
      return t ? t.slice(0, max) : null;
    };

    const insert: Record<string, unknown> = {
      author_id: me.id,
      country_code: countryCode,
      city: str(body.city, 40),
      title,
      title_en: body.title_en ? String(body.title_en) : null,
      body: text,
      body_en: body.body_en ? String(body.body_en) : null,
      tip: str(body.tip, 110),
      best_time: str(body.best_time, 60),
      avoid: str(body.avoid, 110),
      trip_type: body.trip_type && TRIP_TYPES.includes(String(body.trip_type)) ? String(body.trip_type) : null,
      season: body.season && SEASONS.includes(String(body.season)) ? String(body.season) : null,
      days: num(body.days),
      budget_tier: body.budget_tier && BUDGET_TIERS.includes(String(body.budget_tier)) ? String(body.budget_tier) : null,
      economy_total: num(body.economy_total),
      luxury_total: num(body.luxury_total),
      economy_plan: plan(body.economy_plan),
      luxury_plan: plan(body.luxury_plan),
      cover_image_url: body.cover_image_url ? String(body.cover_image_url) : (images[0] ?? null),
      images,
      views_count: 0,
      likes_count: 0,
      rating_avg: 0,
      rating_count: 0,
    };
    const db = getServerClient();
    const { data, error } = await db.from('experiences').insert(insert).select().single();
    if (error) throw new Error(error.message);
    // Best-effort: notify followers of this country (never blocks publishing;
    // the notifications center also backfills/dedupes on open).
    await notifyCountryFollowers(
      db,
      { id: (data as ExperienceRow).id, author_id: me.id, country_code: countryCode, title },
      me.name,
    );
    return Response.json({ ok: true, experience: data as ExperienceRow });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'publish failed' }, { status: 500 });
  }
}
