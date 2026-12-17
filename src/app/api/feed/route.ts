export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { usersById } from '@/lib/community';

// «لف العالم» — endless vertical feed of real short travel content:
// published experiences (cover/photos) mixed with live stories.
// No invented content: only rows that already exist. Pagination wraps
// around with a reshuffle seed per cycle so scrolling never dead-ends.

const PAGE = 8;

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed || 1;
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
    const db = getServerClient();
    const me = await getSessionUser();

    const [{ data: exps }, { data: stories }, { data: countries }] = await Promise.all([
      db
        .from('experiences')
        .select('id,author_id,country_code,city,title,body,tip,cover_image_url,images,views_count,likes_count,created_at')
        .order('created_at', { ascending: false })
        .limit(300),
      db
        .from('stories')
        .select('id,author_id,caption,photo_url,country_code,created_at')
        .gt('expires_at', new Date().toISOString())
        .not('photo_url', 'is', null)
        .order('created_at', { ascending: false })
        .limit(100),
      db.from('countries').select('code,name_ar').limit(300),
    ]);

    const countryMap = new Map(
      ((countries ?? []) as { code: string; name_ar: string }[]).map((c) => [c.code, c]),
    );

    type Card = Record<string, unknown> & { author_id: string; sortKey: number };
    const cards: Card[] = [];
    for (const e of (exps ?? []) as Record<string, unknown>[]) {
      const images = Array.isArray(e.images) ? (e.images as string[]) : [];
      const image = (e.cover_image_url as string | null) || images[0] || null;
      cards.push({
        kind: 'experience',
        id: e.id,
        author_id: String(e.author_id),
        country_code: e.country_code,
        country: countryMap.get(String(e.country_code)) ?? null,
        city: e.city,
        title: e.title,
        body: String(e.body ?? '').slice(0, 280),
        tip: e.tip,
        image,
        images: images.slice(0, 5),
        views_count: e.views_count ?? 0,
        likes_count: e.likes_count ?? 0,
        created_at: e.created_at,
        sortKey: (Number(e.likes_count) || 0) * 3 + Math.min(50, (Number(e.views_count) || 0) / 20),
      });
    }
    for (const s of (stories ?? []) as Record<string, unknown>[]) {
      cards.push({
        kind: 'story',
        id: s.id,
        author_id: String(s.author_id),
        country_code: s.country_code,
        country: s.country_code ? countryMap.get(String(s.country_code)) ?? null : null,
        city: null,
        title: s.caption || 'قصة مسافر',
        body: '',
        tip: null,
        image: s.photo_url,
        images: [],
        views_count: 0,
        likes_count: 0,
        created_at: s.created_at,
        sortKey: 40, // fresh stories float up
      });
    }

    if (cards.length === 0) {
      return Response.json({ ok: true, cards: [], next_offset: 0, total: 0, signed_in: !!me });
    }

    // Rank: engagement first, then a daily-seeded shuffle within cycles.
    const ranked = [...cards].sort((a, b) => b.sortKey - a.sortKey);
    const cycle = Math.floor(offset / ranked.length);
    const daySeed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
    const ordered = cycle === 0 ? ranked : seededShuffle(ranked, daySeed + cycle * 7919);
    const start = offset % ranked.length;
    const page: Card[] = [];
    for (let i = 0; i < Math.min(PAGE, ranked.length); i++) {
      page.push(ordered[(start + i) % ranked.length]);
    }

    const users = await usersById(db, page.map((c) => c.author_id));

    // My like/save/follow state for this page.
    const expIds = page.filter((c) => c.kind === 'experience').map((c) => String(c.id));
    const liked = new Set<string>();
    const saved = new Set<string>();
    const following = new Set<string>();
    const commentCounts = new Map<string, number>();
    if (expIds.length) {
      const { data: comments } = await db.from('comments').select('experience_id').in('experience_id', expIds).limit(5000);
      for (const c of (comments ?? []) as { experience_id: string }[]) {
        commentCounts.set(c.experience_id, (commentCounts.get(c.experience_id) ?? 0) + 1);
      }
    }
    if (me && expIds.length) {
      const [{ data: myLikes }, { data: mySaves }, { data: myFollows }] = await Promise.all([
        db.from('likes').select('experience_id').eq('user_id', me.id).in('experience_id', expIds),
        db.from('saves').select('experience_id').eq('user_id', me.id).in('experience_id', expIds),
        db.from('follows').select('following_id').eq('follower_id', me.id),
      ]);
      for (const l of (myLikes ?? []) as { experience_id: string }[]) liked.add(l.experience_id);
      for (const s of (mySaves ?? []) as { experience_id: string }[]) saved.add(s.experience_id);
      for (const f of (myFollows ?? []) as { following_id: string }[]) following.add(f.following_id);
    }

    return Response.json({
      ok: true,
      cards: page.map((c) => ({
        ...c,
        sortKey: undefined,
        author: users.get(c.author_id) ?? null,
        comments_count: commentCounts.get(String(c.id)) ?? 0,
        liked: liked.has(String(c.id)),
        saved: saved.has(String(c.id)),
        following_author: following.has(c.author_id),
        is_mine: me?.id === c.author_id,
      })),
      next_offset: offset + page.length,
      total: ranked.length,
      signed_in: !!me,
    });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' },
      { status: 500 },
    );
  }
}
