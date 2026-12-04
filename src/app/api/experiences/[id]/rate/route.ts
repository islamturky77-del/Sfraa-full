export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

// POST /api/experiences/[id]/rate — rateexperience (1–5, one per user).
// Recomputes rating_avg / rating_count from the ratings table.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = (await req.json().catch(() => null)) as { rating?: unknown } | null;
    const rating = Number(body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return Response.json({ ok: false, error: 'التقييم من 1 إلى 5' }, { status: 400 });
    }
    const db = getServerClient();
    const { data: exp } = await db.from('experiences').select('id').eq('id', params.id).maybeSingle();
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });
    const { data: existing } = await db.from('ratings').select('id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle();
    if (existing) {
      await db.from('ratings').update({ stars: rating }).eq('user_id', me.id).eq('experience_id', params.id);
    } else {
      const { error } = await db.from('ratings').insert({ user_id: me.id, experience_id: params.id, stars: rating });
      if (error) throw new Error(error.message);
    }
    const { data: all } = await db.from('ratings').select('stars').eq('experience_id', params.id);
    const ratings = (all ?? []) as { stars: number }[];
    const count = ratings.length;
    const avg = count > 0 ? ratings.reduce((s, r) => s + r.stars, 0) / count : 0;
    await db.from('experiences').update({ rating_avg: Number(avg.toFixed(2)), rating_count: count }).eq('id', params.id);
    return Response.json({ ok: true, rating, rating_avg: Number(avg.toFixed(2)), rating_count: count });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'rateexperience failed' }, { status: 500 });
  }
}
