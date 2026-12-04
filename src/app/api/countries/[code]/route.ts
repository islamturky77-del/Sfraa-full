export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { CountryRow, ExperienceRow, PlaceRow, PhraseRow } from '@/lib/types';

// GET /api/countries/[code] — getcountry (default)
//   ?section=extras  → getcountryextras (seeded facts + static "my apps" list)
//   ?section=places  → getcountryplaces (seeded places_cache rows, honestly labelled)
//   ?section=phrases → getcountryphrases (top-voted phrases for the country's language)
// getcountry also accepts filters: trip_type / budget / season / author (nationality) / sort
export async function GET(req: Request, { params }: { params: { code: string } }) {
  try {
    const db = getServerClient();
    const code = params.code.toUpperCase();
    const url = new URL(req.url);
    const section = url.searchParams.get('section') ?? url.searchParams.get('view') ?? '';
    const { data: country, error } = await db.from('countries').select('*').eq('code', code).maybeSingle();
    if (error) throw new Error(error.message);
    if (!country) return Response.json({ ok: false, error: 'الدولة غير موجودة' }, { status: 404 });
    const c = country as CountryRow;

    if (section === 'extras') return Response.json({ ok: true, extras: buildExtras(c) });
    if (section === 'places') {
      const { data: places } = await db.from('places_cache').select('*').eq('country_code', code).eq('source', 'seed').order('rating', { ascending: false, nullsFirst: false });
      return Response.json({
        ok: true,
        source: 'seed',
        note: 'أماكن محفوظة — ليست نتائج حية من OpenStreetMap',
        places: (places ?? []) as PlaceRow[],
      });
    }
    if (section === 'phrases') {
      const phrases = await getCountryPhrases(db, c);
      return Response.json({ ok: true, phrases, language: c.languages?.[0] ?? null });
    }

    // getcountry: country + experiences with filters
    const tripType = url.searchParams.get('trip_type');
    const budget = url.searchParams.get('budget');
    const season = url.searchParams.get('season');
    const authorNationality = url.searchParams.get('author');
    const sort = url.searchParams.get('sort') ?? 'latest';
    let q = db.from('experiences').select('*, users:author_id(id,name,username,avatar_url,nationality)').eq('country_code', code);
    if (tripType) q = q.eq('trip_type', tripType);
    if (budget) q = q.eq('budget_tier', budget);
    if (season) q = q.eq('season', season);
    if (sort === 'popular') q = q.order('views_count', { ascending: false });
    else if (sort === 'top-rated') q = q.order('rating_avg', { ascending: false });
    else if (sort === 'cheapest') q = q.order('economy_total', { ascending: true, nullsFirst: false });
    else q = q.order('created_at', { ascending: false });
    const { data: exps, error: expErr } = await q;
    if (expErr) throw new Error(expErr.message);
    let experiences = (exps ?? []) as (ExperienceRow & { users: { nationality: string | null } | null })[];
    if (authorNationality) {
      experiences = experiences.filter((e) => e.users?.nationality === authorNationality.toUpperCase());
    }
    const me = await getSessionUser().catch(() => null);
    let following = false;
    let followersCount = 0;
    if (me) {
      const { data } = await db.from('country_follows').select('country_code').eq('user_id', me.id).eq('country_code', code).maybeSingle();
      following = Boolean(data);
    }
    const { count } = await db.from('country_follows').select('country_code', { count: 'exact', head: true }).eq('country_code', code);
    followersCount = count ?? 0;

    return Response.json({
      ok: true,
      country: c,
      experiences,
      extras: buildExtras(c),
      following,
      followersCount,
      user: me ? { id: me.id } : null,
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'getcountry failed' }, { status: 500 });
  }
}

// Seeded facts straight from the countries row + a static list of useful
// travel apps for the country (labelled static — not a live lookup).
function buildExtras(c: CountryRow) {
  return {
    facts: {
      capital_ar: c.capital_ar,
      capital_en: c.capital_en,
      currency: c.currency,
      currency_symbol: c.currency_symbol,
      population: c.population,
      population_year: c.population_year,
      languages: c.languages,
      region: c.region,
      area_km2: c.area_km2,
      calling_code: c.calling_code,
      lat: c.lat,
      lng: c.lng,
    },
    apps: [
      { name: 'Google Maps', purpose_ar: 'خرائط وملاحة وتنقّل', url: 'https://maps.google.com' },
      { name: 'Google Translate', purpose_ar: 'ترجمة فورية وكاميرا', url: 'https://translate.google.com' },
      { name: 'XE Currency', purpose_ar: 'أسعار العملات', url: 'https://www.xe.com' },
      { name: 'Booking.com', purpose_ar: 'حجز فنادق', url: 'https://www.booking.com' },
      { name: 'Tripadvisor', purpose_ar: 'تقييمات أماكن ومطاعم', url: 'https://www.tripadvisor.com' },
    ],
    appsNote: 'قائمة تطبيقات ثابتة — ليست نتائج بحث حية',
  };
}

async function getCountryPhrases(db: ReturnType<typeof getServerClient>, c: CountryRow): Promise<PhraseRow[]> {
  const langs = (c.languages ?? []).map((l) => String(l).trim()).filter(Boolean);
  // languages may be stored as names (e.g. "العربية") or codes (e.g. "ar").
  // Try exact matches first, then fall back to the top-voted phrases overall.
  for (const lang of langs) {
    const { data } = await db.from('phrases').select('*').eq('language', lang).order('votes', { ascending: false }).limit(20);
    if (data && data.length > 0) return data as PhraseRow[];
  }
  const { data } = await db.from('phrases').select('*').order('votes', { ascending: false }).limit(20);
  return (data ?? []) as PhraseRow[];
}
