// Curated per-country travel-app lists — full port of the preview's apps system
// (src/lib/appsData.ts, extracted verbatim from the preview's own JS).
// NOT live search results — the page labels them as a fixed curated list.
// 45 countries have their own local list; every other country gets the
// preview's own regional fallback (APPREG + global stay/serv), so no two
// countries share an identical list unless the preview itself defines them
// that way. No hotlinked trademark logos: brand colour + initials only.

import {
  APP_CATEGORIES,
  APP_CATEGORY_ORDER,
  APPS_BY_COUNTRY,
  REGION_FALLBACK,
  type AppCategory,
  type AppDef,
} from './appsData';

export type { AppCategory, AppDef };

export interface CountryApp extends AppDef {
  purpose_ar: string;
  purpose_en: string;
  /** Play Store search for the app — the preview has no per-app URLs, and
   *  inventing 223 official domains would be guessing. */
  url: string;
}

export interface AppGroup {
  key: AppCategory;
  icon: string;
  label_ar: string;
  label_en: string;
  apps: CountryApp[];
}

export interface CountryAppsResult {
  groups: AppGroup[];
  /** True when the preview defines a local list for this country; false when
   *  the regional/global fallback is served (e.g. MV — the preview has no
   *  Maldives entry, so it gets the Asia regional list, as in the preview). */
  curated: boolean;
  total: number;
  /** Flat list, same order as the groups — kept for backward compatibility. */
  apps: CountryApp[];
}

// The port's countries.region stores names ('Asia', 'Europe', ...); the
// preview's regions are codes (af/as/eu/na/sa/oc). The preview falls back to
// 'eu' for an unknown region (APPREG[c.reg] || APPREG.eu).
const REGION_NAME_TO_CODE: Record<string, string> = {
  Africa: 'af',
  Asia: 'as',
  Europe: 'eu',
  'North America': 'na',
  'South America': 'sa',
  Oceania: 'oc',
};

function toCountryApp(a: AppDef): CountryApp {
  return {
    ...a,
    purpose_ar: a.purposeAr,
    purpose_en: a.purposeEn,
    url: `https://play.google.com/store/search?q=${encodeURIComponent(a.name)}&c=apps`,
  };
}

export function countryAppGroups(code: string, region?: string | null): CountryAppsResult {
  const upper = (code ?? '').toUpperCase();
  const own = APPS_BY_COUNTRY[upper];
  const map = own ?? REGION_FALLBACK[REGION_NAME_TO_CODE[region ?? ''] ?? 'eu'] ?? REGION_FALLBACK.eu;
  const groups: AppGroup[] = APP_CATEGORY_ORDER.filter((k) => (map[k] ?? []).length > 0).map((k) => ({
    key: k,
    icon: APP_CATEGORIES[k].icon,
    label_ar: APP_CATEGORIES[k].ar,
    label_en: APP_CATEGORIES[k].en,
    apps: (map[k] ?? []).map(toCountryApp),
  }));
  const apps = groups.flatMap((g) => g.apps);
  return { groups, curated: Boolean(own), total: apps.length, apps };
}

/** Flat per-country app list — kept for backward compatibility with the old
 *  extras.apps shape. New code should use countryAppGroups(). */
export function countryAppsFor(code: string, region?: string | null): CountryApp[] {
  return countryAppGroups(code, region).apps;
}

// Preview's appInit(): initials from the first two words of the app name,
// used as the tile glyph on the brand-colour background.
export function appInitials(name: string): string {
  const w = name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean);
  if (!w.length) return '📱';
  return (w[0].charAt(0) + (w.length > 1 ? w[1].charAt(0) : w[0].charAt(1) || '')).toUpperCase();
}
