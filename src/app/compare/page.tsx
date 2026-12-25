import { Shell } from '@/components/ui';
import { getServerClient } from '@/lib/supabase';
import { countryFallbackImage } from '@/lib/countryFallbackImages';
import { REAL_PLACES } from '@/lib/placesData';
import { CULTURES } from '@/lib/cultures';
import { SCAM_ALERTS, visaFor } from '@/lib/travelSafety';
import { transportFor } from '@/lib/transportData';
import { countryAppsFor } from '@/lib/countryApps';
import CompareClient, { type CompareCountry } from './CompareClient';
import { countryFactsFor } from '@/lib/countryFacts';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'دولة ضد دولة | Sfraa',
  description: 'قارن بين أي دولتين: التكلفة الحقيقية من تجارب المسافرين، الأماكن، الريلز، التأشيرة، وأفضل وقت للزيارة.',
};

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const mode = (xs: (string | null)[]) => {
  const m = new Map<string, number>();
  for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const sp = await searchParams;
  const db = getServerClient();
  const [countriesRes, expRes, reelsRes] = await Promise.all([
    db.from('countries').select('*').order('name_ar', { ascending: true }),
    db.from('experiences').select('id,country_code,title,trip_type,season,days,budget_tier,city,tip,best_time,economy_total,luxury_total,cover_image_url,views_count,likes_count,rating_avg,rating_count'),
    db.from('reels').select('id,country_code,caption,category,video_url,poster_url,views_count,likes_count').eq('status', 'approved').order('views_count', { ascending: false }).limit(300),
  ]);
  const countries = countriesRes.data ?? [];
  const experiences = expRes.data ?? [];
  const reels = reelsRes.error ? [] : (reelsRes.data ?? []);

  const data: CompareCountry[] = countries.map((c: any) => {
    const exps = experiences.filter((e: any) => e.country_code === c.code);
    const dailyEco = exps.filter((e: any) => e.economy_total && e.days).map((e: any) => e.economy_total / e.days);
    const dailyLux = exps.filter((e: any) => e.luxury_total && e.days).map((e: any) => e.luxury_total / e.days);
    const curated = REAL_PLACES[c.code] ?? null;
    const culture = CULTURES.filter((x) => x.code === c.code);
    const scams = SCAM_ALERTS.filter((x) => x.country === c.name_ar);
    const facts = countryFactsFor(c.code);
    return {
      code: c.code, nameAr: c.name_ar, nameEn: c.name_en,
      capitalAr: c.capital_ar ?? facts?.capital ?? null,
      currency: c.currency ?? facts?.currency ?? null,
      currencySymbol: c.currency_symbol ?? facts?.currencySymbol ?? null,
      languages: (c.languages?.length ? c.languages : facts?.languages) ?? [],
      region: c.region, callingCode: c.calling_code ?? facts?.callingCode ?? null,
      timezone: facts?.timezone ?? null, lat: c.lat, lng: c.lng,
      familyExpCount: exps.filter((e: any) => /عائل|family|kids|children/i.test(e.trip_type ?? '')).length,
      image: countryFallbackImage(c.code),
      expCount: exps.length,
      avgRating: avg(exps.filter((e: any) => e.rating_count > 0).map((e: any) => Number(e.rating_avg))),
      totalViews: exps.reduce((s: number, e: any) => s + (e.views_count ?? 0), 0),
      dailyEco: avg(dailyEco), dailyLux: avg(dailyLux), costSamples: dailyEco.length,
      bestTime: mode(exps.map((e: any) => e.best_time)),
      season: mode(exps.map((e: any) => e.season)),
      tripTypes: [...new Set(exps.map((e: any) => e.trip_type).filter(Boolean))].slice(0, 5) as string[],
      cities: [...new Set(exps.map((e: any) => e.city).filter(Boolean))].slice(0, 5) as string[],
      tips: exps.map((e: any) => e.tip).filter(Boolean).slice(0, 2) as string[],
      topExp: [...exps].sort((x: any, y: any) => (y.views_count ?? 0) - (x.views_count ?? 0)).slice(0, 3)
        .map((e: any) => ({ id: e.id, title: e.title, image: e.cover_image_url, views: e.views_count ?? 0, rating: Number(e.rating_avg) || null })),
      placesCount: curated ? curated.length : null,
      topPlaces: curated ? curated.slice(0, 5).map((p) => p[1]) : [],
      reels: reels.filter((r: any) => r.country_code === c.code).slice(0, 3)
        .map((r: any) => ({ id: r.id, caption: r.caption, category: r.category, video: r.video_url, poster: r.poster_url, views: r.views_count ?? 0 })),
      culture: culture.slice(0, 2).map((x) => ({ title: x.title, cat: x.cat })),
      scamAlerts: scams.map((x) => x.title),
      reelsCount: reels.filter((r: any) => r.country_code === c.code).length,
      transport: (transportFor(c.code)?.modes ?? []).slice(0, 3).map((m) => `${m.icon} ${m.nameAr} — ${m.priceAr}`),
      transportWarn: transportFor(c.code)?.warnAr ?? null,
      apps: countryAppsFor(c.code, c.region).slice(0, 6).map((a) => a.name),
      visaEG: visaFor('EG', c.code).type,
      visaSA: visaFor('SA', c.code).type,
    };
  });

  const valid = (code?: string, fallback = 'EG') =>
    data.some((c) => c.code === (code ?? '').toUpperCase()) ? (code as string).toUpperCase() : fallback;

  return (
    <Shell>
      <CompareClient countries={data} initialA={valid(sp.a, 'EG')} initialB={valid(sp.b, 'SA')} />
    </Shell>
  );
}
