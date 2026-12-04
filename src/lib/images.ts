// Experience cover photos, extracted from the sfraa public preview.
// The live database seed has no image URLs, so pages fall back to these
// local files (served from /public/images) whenever cover_image_url is null.
// seed.sql also carries the same images as absolute URLs for fresh installs.
export const COUNTRY_IMAGES: Record<string, string> = {
  EG: '/api/img/cairo.jpg',
  MA: '/api/img/marrakech.jpg',
  FR: '/api/img/paris.jpg',
  MV: '/api/img/maldives.jpg',
  GR: '/api/img/santorini.jpg',
  TR: '/api/img/istanbul.jpg',
  AE: '/api/img/dubai.jpg',
  TH: '/api/img/bangkok.jpg',
  JP: '/api/img/kyoto.jpg',
};

export const SITE_URL = 'https://sfraa-full-islamturky.vercel.app';

// Two seeded experiences share their country's cover with a sibling
// experience (EG: both cairo.jpg, TR: both istanbul.jpg). Give the second
// one a distinct, curl-verified Wikimedia photo instead.
const W = 'https://commons.wikimedia.org/wiki/Special:FilePath/';
export const EXPERIENCE_COVERS: Record<string, string> = {
  // 'يومان مع الأطفال في الجيزة' (EG) — was cairo.jpg like its sibling.
  '10000000-0000-0000-0000-000000000002': `${W}Great%20Sphinx%20%28%D8%A3%D8%A8%D9%88%20%D8%A7%D9%84%D9%87%D9%88%D9%84%29.jpg`,
  // 'إسطنبول بميزانية صغيرة' (TR) — was istanbul.jpg like its sibling.
  '10000000-0000-0000-0000-000000000006': `${W}Sultanahmet%20ferry%20on%20the%20Bosphorus%20in%20Istanbul%2C%20Turkey%20001.jpg`,
};

export function experienceCoverFor(
  experienceId: string | null | undefined,
  countryCode: string | null | undefined,
  cover: string | null | undefined,
): string | null {
  if (experienceId && EXPERIENCE_COVERS[experienceId]) return EXPERIENCE_COVERS[experienceId];
  return coverFor(countryCode, cover);
}

export function coverFor(
  countryCode: string | null | undefined,
  cover: string | null | undefined,
): string | null {
  if (cover) return cover;
  if (countryCode && COUNTRY_IMAGES[countryCode])
    return COUNTRY_IMAGES[countryCode];
  return null;
}

export function absoluteCoverFor(
  countryCode: string | null | undefined,
  cover: string | null | undefined,
): string | null {
  const c = coverFor(countryCode, cover);
  if (!c) return null;
  return c.startsWith('http') ? c : `${SITE_URL}${c}`;
}
