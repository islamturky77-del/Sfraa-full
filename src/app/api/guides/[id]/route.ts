export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { GuideRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

// GET one guide + public reviews.
// GET ?mine=1 — getmyguideprofile: the signed-in user's own guide profile.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();
    const url = new URL(req.url);
    if (url.searchParams.get('mine') === '1') {
      const me = await getSessionUser();
      if (!me) return bad('سجّل الدخول أولًا', 401);
      const { data, error } = await db.from('guides').select('*').eq('user_id', me.id).maybeSingle();
      if (error) return bad(error.message, 500);
      return Response.json({ ok: true, guide: (data as GuideRow | null) ?? null, mine: true });
    }

    const guideId = params.id;
    const { data: guide, error } = await db.from('guides').select('*').eq('user_id', guideId).maybeSingle();
    if (error) return bad(error.message, 500);
    if (!guide) return bad('المرشد غير موجود', 404);
    const { data: user } = await db
      .from('users')
      .select('id, name, username, avatar_url, bio, is_verified, city, nationality')
      .eq('id', guideId)
      .maybeSingle();
    const { data: reviews } = await db
      .from('guide_reviews')
      .select('*')
      .eq('guide_id', guideId)
      .order('created_at', { ascending: false });
    const reviewRows = (reviews ?? []) as { id: string; booking_id: string; guide_id: string; reviewer_id: string; stars: number; body: string | null; created_at: string }[];
    const clientIds = [...new Set(reviewRows.map((r) => r.reviewer_id))];
    let clients: Record<string, { name: string; avatar_url: string | null }> = {};
    if (clientIds.length > 0) {
      const { data: cs } = await db.from('users').select('id, name, avatar_url').in('id', clientIds);
      clients = Object.fromEntries(
        ((cs ?? []) as { id: string; name: string; avatar_url: string | null }[]).map((c) => [c.id, c]),
      );
    }
    // Same preview-baseline blend as the guides list (see api/guides).
    const gRow = guide as GuideRow;
    const baseN = Number(gRow.rating_base_count ?? 0) || 0;
    const baseAvg = Number(gRow.rating_base_avg ?? 0) || 0;
    const totalN = reviewRows.length + baseN;
    const blendedAvg = totalN > 0 ? (reviewRows.reduce((s, r) => s + Number(r.stars), 0) + baseAvg * baseN) / totalN : 0;
    return Response.json({
      ok: true,
      guide: { ...(guide as GuideRow), rating_avg: blendedAvg, rating_count: totalN },
      user: user ?? null,
      reviews: reviewRows.map((r) => ({ ...r, client: clients[r.reviewer_id] ?? null })),
    });
  } catch (e) {
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
