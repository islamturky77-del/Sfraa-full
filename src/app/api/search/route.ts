export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { getServerClient } from '@/lib/supabase';
import {
  TRIP_TYPE_AR_TO_EN, BUDGET_AR_TO_EN, SEASON_AR_TO_EN,
  mapFilterParam, normalizeSort,
} from '@/lib/travelFilters';

// GET /api/search — real search + browse, no login required.
//   q            free text (country / capital / experience title / traveler)
//   country      ISO code filter for experiences (e.g. EG)
//   trip_type    Arabic label or stored English key (family/city/beach/…)
//   budget       budget tier: اقتصادي/متوسط/فاخر or economy/mixed/luxury
//   budget_max   max total in USD (economy_total, or luxury_total when the
//                luxury tier is selected)
//   season       شتاء/ربيع/صيف/خريف or winter/spring/summer/autumn
//   sort         latest | top-rated | popular | cheapest
//   limit        experiences cap (1–60, default 30)
// With no q but with filters (or browse=1) it returns filtered experiences,
// so /search opens with real content instead of an empty screen.

// Strip PostgREST or()/ilike metacharacters so user text can't break the
// filter grammar or widen the match.
function cleanTerm(raw: string): string {
  return raw.replace(/[,()*%_\\"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = cleanTerm(url.searchParams.get('q') ?? '');
    const countryRaw = (url.searchParams.get('country') ?? '').trim().toUpperCase();
    const country = /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : null;
    const tripType = mapFilterParam(url.searchParams.get('trip_type'), TRIP_TYPE_AR_TO_EN);
    const budget = mapFilterParam(url.searchParams.get('budget'), BUDGET_AR_TO_EN);
    const season = mapFilterParam(url.searchParams.get('season'), SEASON_AR_TO_EN);
    const budgetMaxRaw = Number(url.searchParams.get('budget_max'));
    const budgetMax = Number.isFinite(budgetMaxRaw) && budgetMaxRaw > 0 ? budgetMaxRaw : null;
    const sort = normalizeSort(url.searchParams.get('sort'));
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') ?? '30', 10) || 30, 1), 60);
    const browse = url.searchParams.get('browse') === '1';
    const hasText = q.length >= 2;
    const hasFilters = Boolean(country || tripType || budget || season || budgetMax);

    if (!hasText && !hasFilters && !browse) {
      return Response.json({
        ok: true, q, browse: false, sort,
        filters: { country, trip_type: tripType, budget, budget_max: budgetMax, season },
        countries: [], cities: [], experiences: [], travelers: [], experiences_total: 0,
      });
    }

    const db = getServerClient();
    const like = `%${q}%`;

    // --- Experiences: text + every filter, deterministic sort --------------
    let expQ = db
      .from('experiences')
      .select(
        'id,title,title_en,country_code,city,trip_type,season,days,budget_tier,' +
          'economy_total,luxury_total,cover_image_url,views_count,likes_count,' +
          'rating_avg,rating_count,created_at,published_at,' +
          'users:author_id(id,name,username,avatar_url)',
        { count: 'exact' },
      );
    if (hasText) expQ = expQ.or(`title.ilike.${like},title_en.ilike.${like},city.ilike.${like}`);
    if (country) expQ = expQ.eq('country_code', country);
    if (tripType) expQ = expQ.eq('trip_type', tripType);
    if (budget) expQ = expQ.eq('budget_tier', budget);
    if (season) expQ = expQ.eq('season', season);
    if (budgetMax !== null) {
      expQ = expQ.lte(budget === 'luxury' ? 'luxury_total' : 'economy_total', budgetMax);
    }
    if (sort === 'top-rated') {
      expQ = expQ
        .order('rating_avg', { ascending: false })
        .order('rating_count', { ascending: false })
        .order('created_at', { ascending: false });
    } else if (sort === 'popular') {
      expQ = expQ.order('views_count', { ascending: false }).order('created_at', { ascending: false });
    } else if (sort === 'cheapest') {
      expQ = expQ
        .order('economy_total', { ascending: true, nullsFirst: false })
        .order('rating_avg', { ascending: false });
    } else {
      expQ = expQ.order('created_at', { ascending: false });
    }
    expQ = expQ.limit(limit);

    // --- Countries / cities / travelers: only meaningful with text or a
    // country filter; in pure browse mode the page lists experiences. ------
    const countriesPromise = hasText
      ? db.from('countries').select('code,name_ar,name_en,capital_ar,capital_en,region')
          .or(`name_ar.ilike.${like},name_en.ilike.${like},capital_ar.ilike.${like},capital_en.ilike.${like}`)
          .limit(12)
      : country
        ? db.from('countries').select('code,name_ar,name_en,capital_ar,capital_en,region').eq('code', country).limit(1)
        : Promise.resolve({ data: [], error: null });
    const travelersPromise = hasText
      ? db.from('users').select('id,name,username,avatar_url,nationality,role,points')
          .eq('role', 'traveler')
          .or(`name.ilike.${like},username.ilike.${like}`)
          .limit(10)
      : Promise.resolve({ data: [], error: null });

    const [countriesRes, experiencesRes, usersRes] = await Promise.all([
      countriesPromise, expQ, travelersPromise,
    ]);
    if (countriesRes.error) throw new Error(countriesRes.error.message);
    if (experiencesRes.error) throw new Error(experiencesRes.error.message);
    if (usersRes.error) throw new Error(usersRes.error.message);

    const countries = (countriesRes.data ?? []) as {
      code: string; name_ar: string; name_en: string;
      capital_ar: string | null; capital_en: string | null; region: string | null;
    }[];
    const cities = countries
      .filter((c) => c.capital_ar || c.capital_en)
      .map((c) => ({ country_code: c.code, country_ar: c.name_ar, name_ar: c.capital_ar, name_en: c.capital_en }));

    return Response.json({
      ok: true,
      q,
      browse: !hasText,
      sort,
      filters: { country, trip_type: tripType, budget, budget_max: budgetMax, season },
      countries,
      cities,
      experiences: experiencesRes.data ?? [],
      experiences_total: experiencesRes.count ?? (experiencesRes.data ?? []).length,
      travelers: usersRes.data ?? [],
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'search failed' }, { status: 500 });
  }
}
