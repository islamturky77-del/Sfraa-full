// Experience cover photos, extracted from the sfraa public preview.
// The live database seed has no image URLs, so pages fall back to these
// local files (served from /public/images) whenever cover_image_url is null.
// seed.sql also carries the same images as absolute URLs for fresh installs.
export const COUNTRY_IMAGES: Record<string, string> = {
  EG: '/images/cairo.jpg',
  MA: '/images/marrakech.webp',
  FR: '/images/paris.jpg',
  MV: '/images/maldives.jpg',
  GR: '/images/santorini.jpg',
  TR: '/images/istanbul.jpg',
  AE: '/images/dubai.jpg',
  TH: '/images/bangkok.jpg',
  JP: '/images/kyoto.jpg',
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
