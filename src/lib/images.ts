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
