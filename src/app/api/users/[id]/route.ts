export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { ExperienceRow, UserRow } from '@/lib/types';

interface FollowRow {
  follower_id: string;
  following_id: string;
}

interface CountryStat {
  code: string;
  count: number;
}

/**
 * GET /api/users/[id] — public profile (getprofile).
 * Never exposes email or password_hash. Stats: experiences, followers,
 * following, visited countries (distinct country_code from experiences),
 * total views. Includes the author's experiences and whether the current
 * session user follows them.
 */
export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
): Promise<Response> {
  const db = getServerClient();
  const { data: user } = await db.from('users').select('*').eq('id', params.id).maybeSingle();
  if (!user) {
    return Response.json({ ok: false, error: 'المستخدم غير موجود' }, { status: 404 });
  }
  const u = user as UserRow;

  const [exps, follows, countryRows] = await Promise.all([
    db
      .from('experiences')
      .select('id, country_code, title, cover_image_url, views_count, likes_count, rating_avg, published_at, created_at')
      .eq('author_id', u.id)
      .order('published_at', { ascending: false }),
    db.from('follows').select('follower_id, following_id'),
    db.from('experiences').select('country_code').eq('author_id', u.id),
  ]);

  const experiences = ((exps.data ?? []) as ExperienceRow[]).map((e) => ({
    id: e.id,
    country_code: e.country_code,
    title: e.title,
    cover_image_url: e.cover_image_url,
    views_count: e.views_count,
    likes_count: e.likes_count,
    rating_avg: e.rating_avg,
    published_at: e.published_at,
    created_at: e.created_at,
  }));

  const allFollows = (follows.data ?? []) as FollowRow[];
  const followersCount = allFollows.filter((f) => f.following_id === u.id).length;
  const followingCount = allFollows.filter((f) => f.follower_id === u.id).length;

  const countryCounts = new Map<string, number>();
  for (const row of (countryRows.data ?? []) as { country_code: string }[]) {
    countryCounts.set(row.country_code, (countryCounts.get(row.country_code) ?? 0) + 1);
  }
  const visitedCodes = [...countryCounts.keys()];
  let visited: (CountryStat & { name_ar: string | null; name_en: string | null })[] = visitedCodes.map(
    (code) => ({ code, count: countryCounts.get(code) ?? 0, name_ar: null, name_en: null }),
  );
  if (visitedCodes.length > 0) {
    const { data: countries } = await db
      .from('countries')
      .select('code, name_ar, name_en')
      .in('code', visitedCodes);
    const byCode = new Map(
      ((countries ?? []) as { code: string; name_ar: string; name_en: string }[]).map((c) => [c.code, c]),
    );
    visited = visited.map((v) => ({
      ...v,
      name_ar: byCode.get(v.code)?.name_ar ?? null,
      name_en: byCode.get(v.code)?.name_en ?? null,
    }));
  }

  const me = await getSessionUser();
  const isFollowing = me
    ? allFollows.some((f) => f.follower_id === me.id && f.following_id === u.id)
    : false;

  return Response.json({
    ok: true,
    user: {
      id: u.id,
      name: u.name,
      username: u.username,
      bio: u.bio,
      nationality: u.nationality,
      city: u.city,
      website: u.website,
      role: u.role,
      is_admin: u.is_admin,
      is_verified: u.is_verified,
      avatar_url: u.avatar_url,
      cover_url: u.cover_url,
      consult_price_cents: u.consult_price_cents,
      points: u.points,
      created_at: u.created_at,
    },
    stats: {
      experiences: experiences.length,
      followers: followersCount,
      following: followingCount,
      countries_visited: visitedCodes.length,
      total_views: experiences.reduce((sum, e) => sum + (e.views_count ?? 0), 0),
    },
    visited_countries: visited,
    experiences,
    is_following: isFollowing,
    is_self: me?.id === u.id,
  });
}
