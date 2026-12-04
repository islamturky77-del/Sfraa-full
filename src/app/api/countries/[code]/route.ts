export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { CountryRow, ExperienceRow, PlaceRow, PhraseRow } from '@/lib/types';
import { audioUrlForPhrase } from '@/lib/phraseAudio';
import { countryAppGroups } from '@/lib/countryApps';
import { emergencyFor } from '@/lib/emergencyData';
import { transportFor } from '@/lib/transportData';
import {
  placesForCountry,
  topUpPlaces,
  mapPlaceCategory,
  curatedDescForPlace,
  PLACE_CATEGORIES,
  type CuratedPlace,
} from '@/lib/placesData';

// The country page sends Arabic filter labels, but experiences store English
// keys (see supabase/seed.sql: trip_type city/beach/family/culture,
// budget_tier economy/mixed/luxury, season winter/spring/summer/autumn).
// An exact eq() on the Arabic label matched nothing, so every filter
// selection returned 0 experiences. Translate Arabic -> stored English here;
// already-English values pass through unchanged, so direct English API calls
// keep working. 'مغامرة'/'طعام'/'تاريخي' translate to adventure/food/history
// (accepted by the publish endpoint) but no seeded experience stores them,
// so the page does not offer them as options.
const TRIP_TYPE_AR_TO_EN: Record<string, string> = {
  'عائلي': 'family', 'مغامرة': 'adventure', 'ثقافي': 'culture',
  'شاطئ': 'beach', 'طعام': 'food', 'تاريخي': 'history', 'مدينة': 'city',
  'ثنائي': 'couple', 'شبابي': 'youth', 'أطفال': 'kids', 'فردي': 'solo',
};
const BUDGET_AR_TO_EN: Record<string, string> = {
  'اقتصادي': 'economy', 'متوسط': 'mixed', 'فاخر': 'luxury',
};
const SEASON_AR_TO_EN: Record<string, string> = {
  'شتاء': 'winter', 'ربيع': 'spring', 'صيف': 'summer', 'خريف': 'autumn',
};

function mapFilterParam(raw: string | null, map: Record<string, string>): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v) return null;
  return map[v] ?? map[v.toLowerCase()] ?? v;
}

// GET /api/countries/[code] — getcountry (default)
//   ?section=extras  → getcountryextras (seeded facts + static "my apps" list)
//   ?section=places  → getcountryplaces (places_cache rows when seeded,
//     otherwise the curated/static places for the country — 25 real places
//     for the 13 curated countries, 25 template-generated places elsewhere;
//     honestly labelled, never presented as live OpenStreetMap results)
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
      const dbPlaces = (places ?? []) as PlaceRow[];
      if (dbPlaces.length > 0) {
        const seeded = dbPlaces.map((p) => placeRowToCurated(p, c));
        // Top up to 25 with the shared helper (src/lib/placesData.ts) —
        // the same helper the home page uses for its atlas counts, so the
        // two can never drift apart. The old filter required `!g.real`,
        // which excluded ALL 25 real curated places for the 13 curated
        // countries, so e.g. EG stayed at its 5 seeded rows; the helper
        // drops that requirement and dedups robustly (EN + AR names,
        // same-category subset rule). Seeded rows first, capped at 25;
        // when the seeded rows already fill 25 (post-SQL world) the
        // helper returns [] and the seeded list is returned untouched.
        const topUp = topUpPlaces(seeded, code, {
          capitalAr: c.capital_ar ?? c.name_ar,
          capitalEn: c.capital_en ?? c.name_en,
          nameAr: c.name_ar,
          nameEn: c.name_en,
        });
        const all = [...seeded, ...topUp].slice(0, 25);
        return Response.json({
          ok: true,
          source: 'seed',
          note: 'أماكن محفوظة — ليست نتائج حية من OpenStreetMap',
          // Honest flag: true when the returned list contains ANY
          // non-real (template-generated) place — e.g. MV: 3 real + 22
          // generated. Was hardcoded false even while topping up with
          // generated places.
          generated: all.some((p) => !p.real),
          toppedUp: topUp.length > 0,
          places: all,
        });
      }
      // No seeded rows yet (or a country outside the 13 curated ones):
      // serve the static curated places — 25 real places for the 13
      // curated countries, 25 template-generated places elsewhere.
      const curated = placesForCountry(code, {
        capitalAr: c.capital_ar ?? c.name_ar,
        capitalEn: c.capital_en ?? c.name_en,
        nameAr: c.name_ar,
        nameEn: c.name_en,
      });
      return Response.json({
        ok: true,
        source: 'curated',
        note: 'أماكن مختارة من دليل sfraa — ليست نتائج حية من OpenStreetMap',
        generated: !curated.some((p) => p.real),
        places: curated,
      });
    }
    if (section === 'phrases') {
      const { phrases, language } = await getCountryPhrases(db, c);
      // Attach the natural-voice recording URL per phrase (null when the
      // phrase has no recording — client uses the labelled device fallback).
      return Response.json({
        ok: true,
        phrases: phrases.map((p) => ({ ...p, audio_url: audioUrlForPhrase(p.language, p.phrase) })),
        language,
      });
    }

    // getcountry: country + experiences with filters
    // Page sends Arabic labels; translate to the stored English keys first.
    const tripType = mapFilterParam(url.searchParams.get('trip_type'), TRIP_TYPE_AR_TO_EN);
    const budget = mapFilterParam(url.searchParams.get('budget'), BUDGET_AR_TO_EN);
    const season = mapFilterParam(url.searchParams.get('season'), SEASON_AR_TO_EN);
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

// Map a seeded places_cache row to the same enriched shape the static
// curated data uses, so the country page renders one card shape either way.
// Extra fields live in tags (see LIVE_DB_PLACES_*.sql); old rows without
// tags get sensible defaults instead of breaking the card.
function placeRowToCurated(p: PlaceRow, c: CountryRow): CuratedPlace {
  const tags = (p.tags ?? {}) as Record<string, unknown>;
  // Same mapping the home page uses (src/lib/placesData.ts) so the
  // category fed to the shared dedup is identical in both places.
  const cat = mapPlaceCategory(p.category);
  const meta = PLACE_CATEGORIES[cat];
  const str = (v: unknown): string => (typeof v === 'string' ? v : '');
  const num = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);
  const cityEn = str(tags.city_en) || p.address || '';
  // Old seed rows carry no desc/tip in tags (only {"type": ...}), so their
  // cards showed metadata only while the 20 generated places on the same
  // page showed descriptions (round 4.2). Fill from the preview's verbatim
  // curated data by name match — DB values always win: once
  // LIVE_DB_PLACES_*.sql has run, tags carry desc_ar/tip_ar and the
  // fallback below never fires.
  const curated = curatedDescForPlace(c.code, {
    nameAr: p.name,
    nameEn: p.name_en ?? p.name,
    category: cat,
  });
  return {
    category: cat,
    nameAr: p.name,
    nameEn: p.name_en ?? p.name,
    cityAr: p.address ?? '',
    cityEn,
    rating: p.rating ?? 0,
    price: num(tags.price, 1) as 0 | 1 | 2 | 3,
    descAr: str(tags.desc_ar) || curated?.descAr || '',
    descEn: str(tags.desc_en) || curated?.descEn || '',
    tipAr: str(tags.tip_ar) || curated?.tipAr || '',
    tipEn: str(tags.tip_en) || curated?.tipEn || '',
    hoursAr: str(tags.hours_ar) || meta.hoursAr,
    hoursEn: str(tags.hours_en) || meta.hoursEn,
    durationAr: str(tags.dur_ar) || meta.durationAr,
    durationEn: str(tags.dur_en) || meta.durationEn,
    bestAr: str(tags.best_ar) || meta.bestAr,
    bestEn: str(tags.best_en) || meta.bestEn,
    reviewsK: num(tags.reviews_k, 0),
    // DB rows are real seeded places by definition (legacy rows carry no
    // `real` flag in tags); only an explicit false means generated.
    real: tags.real !== false,
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(`${p.name_en ?? p.name} ${cityEn} ${c.name_en}`),
  };
}

// Seeded facts straight from the countries row + the full curated per-country
// apps system (grouped by category). `apps` stays as the flat legacy list so
// old clients keep working; `appGroups` is the grouped shape the country page
// renders. `appsCurated` is false when the country has no preview entry and
// the regional/global fallback is served instead.
// `emergency` / `transport` are the preview's static guides (55 / 18
// countries, verbatim); null when the country has no preview entry — the
// page then shows the generic fallback (112 + safety tips / generic warning).
function buildExtras(c: CountryRow) {
  const apps = countryAppGroups(c.code, c.region);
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
    apps: apps.apps,
    appGroups: apps.groups,
    appsCurated: apps.curated,
    appsTotal: apps.total,
    appsNote: 'قائمة تطبيقات مختارة حسب الدولة — ليست نتائج بحث حية',
    emergency: emergencyFor(c.code),
    transport: transportFor(c.code),
  };
}

// countries.languages stores Arabic language NAMES (e.g. 'العربية') while
// phrases.language stores ISO codes ('ar'). The old code compared them
// directly, matched nothing, and always fell back to the global top-voted
// phrases — so /country/EG showed generic Yes/No/Oui/Hello phrases.
// Normalise every stored language to its ISO code first, then return that
// country's own-language phrases; only fall back to the global top phrases
// when the country has none.
const LANGUAGE_NAME_TO_CODE: Record<string, string> = {
  'العربية': 'ar', arabic: 'ar', 'الإنجليزية': 'en', english: 'en',
  'الفرنسية': 'fr', french: 'fr', 'الإسبانية': 'es', spanish: 'es',
  'التركية': 'tr', turkish: 'tr', 'اليونانية': 'el', greek: 'el',
  'اليابانية': 'ja', japanese: 'ja', 'الصينية': 'zh', chinese: 'zh',
  'الكورية': 'ko', korean: 'ko', 'الألمانية': 'de', german: 'de',
  'الإيطالية': 'it', italian: 'it', 'البرتغالية': 'pt', portuguese: 'pt',
  'الروسية': 'ru', russian: 'ru', 'الهندية': 'hi', hindi: 'hi',
  'الأردية': 'ur', urdu: 'ur', 'الفارسية': 'fa', persian: 'fa',
  'الهولندية': 'nl', dutch: 'nl', 'السويدية': 'sv', swedish: 'sv',
  'النرويجية': 'no', norwegian: 'no', 'الدنماركية': 'da', danish: 'da',
  'الفنلندية': 'fi', finnish: 'fi', 'البولندية': 'pl', polish: 'pl',
  'التشيكية': 'cs', czech: 'cs', 'الهنغارية': 'hu', hungarian: 'hu',
  'الرومانية': 'ro', romanian: 'ro', 'الأوكرانية': 'uk', ukrainian: 'uk',
  'العبرية': 'he', hebrew: 'he', 'التايلاندية': 'th', thai: 'th',
  'الفيتنامية': 'vi', vietnamese: 'vi', 'الإندونيسية': 'id', indonesian: 'id',
  'الملايوية': 'ms', malay: 'ms', 'السواحلية': 'sw', swahili: 'sw',
  'الأمهرية': 'am', amharic: 'am', 'النيبالية': 'ne', nepali: 'ne',
  'البنغالية': 'bn', bengali: 'bn',
};

function languageToCode(lang: string): string | null {
  const raw = String(lang ?? '').trim();
  if (!raw) return null;
  if (/^[a-z]{2,3}$/.test(raw.toLowerCase())) return raw.toLowerCase();
  return LANGUAGE_NAME_TO_CODE[raw] ?? LANGUAGE_NAME_TO_CODE[raw.toLowerCase()] ?? null;
}

async function getCountryPhrases(db: ReturnType<typeof getServerClient>, c: CountryRow): Promise<{ phrases: PhraseRow[]; language: string | null }> {
  const codes = Array.from(
    new Set((c.languages ?? []).map(languageToCode).filter((x): x is string => Boolean(x))),
  );
  // The country's own language(s) first, in the order stored on the row.
  for (const code of codes) {
    const { data } = await db.from('phrases').select('*').eq('language', code).order('votes', { ascending: false }).limit(20);
    if (data && data.length > 0) return { phrases: data as PhraseRow[], language: code };
  }
  const { data } = await db.from('phrases').select('*').order('votes', { ascending: false }).limit(20);
  return { phrases: (data ?? []) as PhraseRow[], language: null };
}
