import type { Metadata } from 'next';
import ExperienceClient from './ExperienceClient';
import { getServerClient } from '@/lib/supabase';
import { absoluteCoverFor, experienceCoverFor, SITE_URL } from '@/lib/images';

// Server wrapper for /experience/[id]: the interactive UI lives in
// ExperienceClient.tsx ('use client', unchanged behaviour); this file only
// adds per-experience Open Graph / Twitter metadata so shared links show
// the experience title, a snippet and its cover photo on WhatsApp,
// Facebook, X, etc. Metadata is read straight from the DB (service-role
// server client, same as the API routes) and every failure falls back to
// the generic site metadata from the root layout — a metadata problem must
// never break the page itself.

type ExperienceMetaRow = {
  title: string | null;
  body: string | null;
  city: string | null;
  country_code: string | null;
  cover_image_url: string | null;
  rating_avg: number | null;
  rating_count: number | null;
  users: { name: string | null } | { name: string | null }[] | null;
};

function snippet(text: string | null | undefined, max = 180): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const fallback: Metadata = {
    title: 'تجربة سفر',
    description: 'تجربة سفر حقيقية من مسافر حقيقي على سفرة — بالأسعار والخطة اليومية.',
  };
  try {
    const db = getServerClient();
    const { data, error } = await db
      .from('experiences')
      .select('title, body, city, country_code, cover_image_url, rating_avg, rating_count, users:author_id(name)')
      .eq('id', params.id)
      .maybeSingle();
    if (error || !data) return fallback;

    const exp = data as unknown as ExperienceMetaRow;
    const title = snippet(exp.title, 90) || 'تجربة سفر';
    const author = Array.isArray(exp.users) ? exp.users[0]?.name : exp.users?.name;
    const place = [exp.city, exp.country_code].filter(Boolean).join('، ');
    const rating =
      exp.rating_avg && exp.rating_count
        ? `تقييم ${Number(exp.rating_avg).toFixed(1)} من ٥ (${exp.rating_count} تقييم)`
        : null;
    const description =
      snippet(exp.body) ||
      ['تجربة سفر حقيقية على سفرة', place, rating].filter(Boolean).join(' — ');

    // Absolute cover URL for crawlers: the experience's own cover, else
    // the country photo, else the app icon.
    const cover =
      experienceCoverFor(params.id, exp.country_code, exp.cover_image_url) ??
      absoluteCoverFor(exp.country_code, exp.cover_image_url);
    const image = cover
      ? cover.startsWith('http')
        ? cover
        : `${SITE_URL}${cover}`
      : `${SITE_URL}/api/icon/512`;

    const url = `/experience/${params.id}`;
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: 'article',
        locale: 'ar_EG',
        siteName: 'سفرة Sfraa',
        title: `${title} | سفرة`,
        description,
        url,
        images: [{ url: image, alt: title }],
        ...(author ? { authors: [author] } : {}),
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} | سفرة`,
        description,
        images: [image],
      },
    };
  } catch {
    // Missing env / DB unreachable (e.g. local build): generic metadata.
    return fallback;
  }
}

export default function ExperiencePage() {
  return <ExperienceClient />;
}
