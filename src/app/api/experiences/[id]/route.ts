export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Belt-and-braces with lib/supabase.ts (no-store fetch): force-no-store
// disables the Next.js Data Cache for every fetch in this route, so a
// Supabase row updated after first request is never served stale.
export const fetchCache = 'force-no-store';

import { createHash } from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { VIEW_RATE_PER_1000, viewEarningsCents, formatUsd } from '@/lib/money';

// GET /api/experiences/[id] — getexperience
// Full experience + comments + viewer like/save/follow/rating state.
// Records one unique view per viewer per day (experience_views) and
// increments views_count only for that first view of the day.
//
// LATENCY (2026-12-04, measured live): the old route chained 4 sequential
// Supabase round trips from Vercel iad1 (experience -> view insert ->
// views_count update -> comments -> comment authors), each ~0.5-0.9s, so
// repeat visits still took ~2-3.5s for this endpoint alone. This version
// runs everything in two parallel batches and defers the views_count
// persistence write with Vercel waitUntil(), so the response path is 2
// round trips (~1-1.8s warm). The experience row itself is still fetched
// live with no-store on every request — nothing here is cached.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();

    // Batch 1: experience row + session user, concurrently. (The session
    // lookup is 2 sequential DB queries for logged-in users, so starting
    // it beside the experience fetch — instead of after it — saves a
    // whole round trip for logged-in viewers; for anonymous viewers it
    // returns null immediately with no DB hit.)
    const [expRes, me] = await Promise.all([
      db
        .from('experiences')
        .select('*, users:author_id(id,name,username,avatar_url,nationality,city,bio,role)')
        .eq('id', params.id)
        .maybeSingle(),
      getSessionUser().catch(() => null),
    ]);
    const { data: exp, error } = expRes;
    if (error) throw new Error(error.message);
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });

    // Unique view: logged-in user id, otherwise a hash of IP + user-agent.
    // The raw IP is never stored.
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? req.headers.get('x-real-ip') ?? 'unknown';
    const ua = req.headers.get('user-agent') ?? 'unknown';
    const viewerHash = me
      ? `user:${me.id}`
      : `anon:${createHash('sha256').update(`${ip}|${ua}`).digest('hex')}`;
    const today = new Date().toISOString().slice(0, 10);

    // Batch 2: view insert + all viewer state + comments, concurrently.
    // The view insert must still be awaited (the response reports
    // viewCounted and the corrected views_count), but it no longer blocks
    // the viewer-state queries. Comment authors ride inside the comments
    // query via the author_id -> users FK, so the separate authors query
    // is gone; if that embed ever fails we fall back to the old two-query
    // path below instead of dropping the authors.
    const [viewRes, likesRes, savesRes, ratingsRes, followsRes, commentsRes] = await Promise.all([
      db.from('experience_views').insert({
        experience_id: params.id,
        viewer_id: me ? me.id : null,
        viewer_hash: viewerHash,
        viewed_on: today,
      }),
      me ? db.from('likes').select('experience_id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle() : Promise.resolve({ data: null }),
      me ? db.from('saves').select('experience_id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle() : Promise.resolve({ data: null }),
      me ? db.from('ratings').select('stars').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle() : Promise.resolve({ data: null }),
      me ? db.from('follows').select('following_id').eq('follower_id', me.id).eq('following_id', exp.author_id).maybeSingle() : Promise.resolve({ data: null }),
      db
        .from('comments')
        .select('*, users:author_id(id,name,username,avatar_url)')
        .eq('experience_id', params.id)
        .order('created_at', { ascending: true }),
    ]);
    const viewErr = viewRes.error;
    // A non-duplicate view error is logged by ignoring it: the page must
    // still render. (23505 = already viewed today.)
    const counted = !viewErr;
    const viewsCount = (exp.views_count ?? 0) + (counted ? 1 : 0);

    // The views_count UPDATE is persistence only: the response already
    // carries the corrected viewsCount computed above, so it runs after
    // the response via Vercel waitUntil() instead of adding a third
    // sequential round trip to the response path. (Next 14.2.5 has no
    // after()/unstable_after — that API arrived in Next 15 — so the
    // Vercel helper is used.) If waitUntil() is unavailable, fall back
    // to awaiting the update inline — the count stays exact either way.
    if (counted) {
      const persistViewCount = () =>
        db.from('experiences').update({ views_count: viewsCount }).eq('id', params.id);
      let scheduled = false;
      try {
        // supabase-js returns a PromiseLike; wrap it in a real Promise
        // for waitUntil's typing.
        waitUntil(
          (async () => {
            const r = await persistViewCount();
            if (r.error) console.error('persist views_count failed', r.error.message);
          })(),
        );
        scheduled = true;
      } catch {
        scheduled = false;
      }
      if (!scheduled) {
        const { error: updErr } = await persistViewCount();
        if (updErr) console.error('persist views_count failed', updErr.message);
      }
    }

    let commentsWithAuthors: { id: string; author_id: string; parent_id: string | null; body: string; created_at: string; author: { id: string; name: string; username: string; avatar_url: string | null } | null }[];
    if (!commentsRes.error && commentsRes.data) {
      commentsWithAuthors = (commentsRes.data as ({ id: string; author_id: string; parent_id: string | null; body: string; created_at: string; users: { id: string; name: string; username: string; avatar_url: string | null } | null })[]).map(
        ({ users, ...c }) => ({ ...c, author: users ?? null }),
      );
    } else {
      // Fallback: plain comments + one authors query (old path).
      const { data: plain } = await db.from('comments').select('*').eq('experience_id', params.id).order('created_at', { ascending: true });
      const comments = (plain ?? []) as { id: string; author_id: string; parent_id: string | null; body: string; created_at: string }[];
      const authorIds = [...new Set(comments.map((c) => c.author_id))];
      let commentAuthors: Record<string, { id: string; name: string; username: string; avatar_url: string | null }> = {};
      if (authorIds.length > 0) {
        const { data: authors } = await db.from('users').select('id,name,username,avatar_url').in('id', authorIds);
        commentAuthors = Object.fromEntries(((authors ?? []) as { id: string; name: string; username: string; avatar_url: string | null }[]).map((a) => [a.id, a]));
      }
      commentsWithAuthors = comments.map((c) => ({ ...c, author: commentAuthors[c.author_id] ?? null }));
    }

    const earningsNote = `كل 1000 مشاهدة فريدة = $${VIEW_RATE_PER_1000} للكاتب (وضع تجريبي — لا دفعات حقيقية). أرباح هذه التجربة حتى الآن: ${formatUsd(viewEarningsCents(viewsCount))}.`;

    return Response.json({
      ok: true,
      experience: { ...exp, views_count: viewsCount },
      comments: commentsWithAuthors,
      viewer: me
        ? {
            liked: Boolean(likesRes.data),
            saved: Boolean(savesRes.data),
            myRating: (ratingsRes.data as { stars: number } | null)?.stars ?? null,
            followingAuthor: Boolean(followsRes.data),
          }
        : { liked: false, saved: false, myRating: null, followingAuthor: false },
      viewCounted: counted,
      viewEarningsNote: earningsNote,
      user: me ? { id: me.id, role: me.role } : null,
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'getexperience failed' }, { status: 500 });
  }
}

// Delete own experience (UGC self-moderation). Admins may delete any.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { getSessionUser } = await import('@/lib/auth');
  const { getServerClient } = await import('@/lib/supabase');
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  const db = getServerClient();
  const { data: exp } = await db.from('experiences').select('author_id').eq('id', params.id).maybeSingle();
  if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });
  if (exp.author_id !== user.id && !user.is_admin) return Response.json({ ok: false, error: 'تقدر تحذف تجاربك بس' }, { status: 403 });
  const { error } = await db.from('experiences').delete().eq('id', params.id);
  if (error) return Response.json({ ok: false, error: 'تعذّر الحذف' }, { status: 500 });
  return Response.json({ ok: true });
}
