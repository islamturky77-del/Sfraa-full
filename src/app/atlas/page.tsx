import { Shell } from '@/components/ui';
import { AtlasSection } from '@/components/StoriesRail';
import type { AtlasCountry } from '@/components/StoriesRail';
import { getCatalogData } from '@/lib/catalog';
import { getServerClient } from '@/lib/supabase';
import { countryAppsFor } from '@/lib/countryApps';
import { toppedUpPlaceCount, mapPlaceCategory, type PlaceNameRef } from '@/lib/placesData';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'أطلس العالم — سفرة' };

export default async function AtlasPage() {
  let countries: AtlasCountry[] = [];
  const placeCounts: Record<string, number> = {};
  const appCounts: Record<string, number> = {};
  try {
    const catalog = await getCatalogData();
    const rows = (catalog?.countries ?? []) as {
      code: string; name_ar: string; name_en: string;
      capital_ar: string | null; capital_en: string | null;
      region: string | null; experience_count: number;
    }[];
    countries = rows.map((c) => ({
      code: c.code, name_ar: c.name_ar, name_en: c.name_en,
      capital_ar: c.capital_ar, capital_en: c.capital_en,
      region: c.region, experience_count: c.experience_count,
    }));
    const db = getServerClient();
    const placesRes = await db.from('places_cache').select('country_code,name,name_en,category');
    const seeded = new Map<string, PlaceNameRef[]>();
    for (const p of (placesRes.data ?? []) as { country_code: string; name: string; name_en: string | null; category: string | null }[]) {
      const list = seeded.get(p.country_code) ?? [];
      list.push({ nameAr: p.name, nameEn: p.name_en ?? p.name, category: mapPlaceCategory(p.category ?? '') });
      seeded.set(p.country_code, list);
    }
    for (const c of countries) {
      placeCounts[c.code] = toppedUpPlaceCount(seeded.get(c.code) ?? [], c.code, {
        capitalAr: c.capital_ar ?? c.name_ar,
        capitalEn: c.capital_en ?? c.name_en,
        nameAr: c.name_ar,
        nameEn: c.name_en,
      });
      appCounts[c.code] = countryAppsFor(c.code, c.region).length;
    }
  } catch {
    countries = [];
  }
  return (
    <Shell>
      <AtlasSection countries={countries} placeCounts={placeCounts} appCounts={appCounts} />
    </Shell>
  );
}
