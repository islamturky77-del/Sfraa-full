export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Belt-and-braces with lib/supabase.ts (no-store fetch): force-no-store
// disables the Next.js Data Cache for every fetch in this route, so a
// Supabase row updated after first request is never served stale.
export const fetchCache = 'force-no-store';

import { createHash } from 'node:crypto';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { VIEW_RATE_PER_1000, viewEarningsCents, formatUsd } from '@/lib/money';

// GET /api/experiences/[id] — getexperience
// Full experience + comments + viewer like/save/follow/rating state.
// Records one unique view per viewer per day (experience_views) and
// increments views_count only for that first view of the day.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();
    const { data: exp, error } = await db
      .from('experiences')
      .select('*, users:author_id(id,name,username,avatar_url,nationality,city,bio,role)')
      .eq('id', params.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });

    const me = await getSessionUser().catch(() => null);

    // Unique view: logged-in user id, otherwise a hash of IP + user-agent.
    // The raw IP is never stored.
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      ?? req.headers.get('x-real-ip') ?? 'unknown';
    const ua = req.headers.get('user-agent') ?? 'unknown';
    const viewerHash = me
      ? `user:${me.id}`
      : `anon:${createHash('sha256').update(`${ip}|${ua}`).digest('hex')}`;
    const today = new Date().toISOString().slice(0, 10);
    let counted = false;
    const { error: viewErr } = await db.from('experience_views').insert({
      experience_id: params.id,
      viewer_id: me ? me.id : null,
      viewer_hash: viewerHash,
      viewed_on: today,
    });
    if (!viewErr) {
      counted = true;
      await db.from('experiences').update({ views_count: (exp.views_count ?? 0) + 1 }).eq('id', params.id);
    } else if (viewErr.code !== '23505') {
      // A non-duplicate view error is logged by ignoring it: the page must
      // still render. (23505 = already viewed today.)
    }
    const viewsCount = (exp.views_count ?? 0) + (counted ? 1 : 0);

    // Viewer state + comments (with author names).
    const [likesRes, savesRes, ratingsRes, followsRes, commentsRes] = await Promise.all([
      me ? db.from('likes').select('experience_id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle() : Promise.resolve({ data: null }),
      me ? db.from('saves').select('experience_id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle() : Promise.resolve({ data: null }),
      me ? db.from('ratings').select('stars').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle() : Promise.resolve({ data: null }),
      me ? db.from('follows').select('following_id').eq('follower_id', me.id).eq('following_id', exp.author_id).maybeSingle() : Promise.resolve({ data: null }),
      db.from('comments').select('*').eq('experience_id', params.id).order('created_at', { ascending: true }),
    ]);
    const comments = (commentsRes.data ?? []) as { id: string; author_id: string; parent_id: string | null; body: string; created_at: string }[];
    let commentAuthors: Record<string, { id: string; name: string; username: string; avatar_url: string | null }> = {};
    const authorIds = [...new Set(comments.map((c) => c.author_id))];
    if (authorIds.length > 0) {
      const { data: authors } = await db.from('users').select('id,name,username,avatar_url').in('id', authorIds);
      commentAuthors = Object.fromEntries(((authors ?? []) as { id: string; name: string; username: string; avatar_url: string | null }[]).map((a) => [a.id, a]));
    }
    const commentsWithAuthors = comments.map((c) => ({ ...c, author: commentAuthors[c.author_id] ?? null }));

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
