export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import { creatorStats } from '@/lib/community';
import { notifyUser } from '@/lib/notifications';

// One creator's professional page data + free point gifts.
// Gifts transfer the sender's own points (earned in the app, e.g. the
// guess-the-country game) to the creator — no money involved.

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();
    const me = await getSessionUser();
    const { data: user } = await db
      .from('users')
      .select('id,name,username,avatar_url,cover_url,bio,nationality,city,is_verified,role,created_at')
      .eq('id', params.id)
      .maybeSingle();
    if (!user) return bad('المسافر غير موجود', 404);

    const stats = await creatorStats(db);
    const index = stats.findIndex((s) => s.user_id === params.id);
    const mine = index >= 0 ? stats[index] : null;

    const { data: exps } = await db
      .from('experiences')
      .select('id,title,country_code,city,cover_image_url,views_count,likes_count,created_at')
      .eq('author_id', params.id)
      .order('created_at', { ascending: false })
      .limit(12);

    const { data: gifts } = await db
      .from('gifts')
      .select('id,sender_id,amount_cents,message,created_at')
      .eq('gift_key', 'creator_points')
      .eq('receiver_id', params.id)
      .order('created_at', { ascending: false })
      .limit(10);
    const senderIds = ((gifts ?? []) as { sender_id: string }[]).map((g) => g.sender_id);
    const { data: senders } = senderIds.length
      ? await db.from('users').select('id,name,username,avatar_url').in('id', [...new Set(senderIds)])
      : { data: [] };
    const senderMap = new Map(((senders ?? []) as { id: string }[]).map((s) => [s.id, s]));

    let following = false;
    if (me && me.id !== params.id) {
      const { data: f } = await db
        .from('follows')
        .select('follower_id')
        .eq('follower_id', me.id)
        .eq('following_id', params.id)
        .maybeSingle();
      following = !!f;
    }

    return Response.json({
      ok: true,
      user,
      rank: index >= 0 ? index + 1 : null,
      stats: mine,
      experiences: exps ?? [],
      recent_gifts: ((gifts ?? []) as Record<string, unknown>[]).map((g) => ({
        ...g,
        points: g.amount_cents,
        sender: senderMap.get(String(g.sender_id)) ?? null,
      })),
      following,
      is_me: me?.id === params.id,
      my_points: me?.points ?? null,
      signed_in: !!me,
    });
  } catch (e) {
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST { points, message } — gift free points to this creator.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    if (me.id === params.id) return bad('ما ينفعش تهدي نفسك');
    const body = await req.json().catch(() => ({}));
    const points = Math.floor(Number(body.points));
    const message = String(body.message ?? '').trim().slice(0, 200);
    if (!Number.isInteger(points) || points < 1 || points > 1000) return bad('عدد النقاط من 1 إلى 1000');
    if ((me.points || 0) < points) {
      return bad(`نقاطك ${me.points || 0} بس — اكسب نقاط من لعبة خمّن الدولة وارجع اهدي`);
    }
    const db = getServerClient();
    const { data: receiver } = await db.from('users').select('id,name,points').eq('id', params.id).maybeSingle();
    if (!receiver) return bad('المسافر غير موجود', 404);

    const { error: decErr } = await db.from('users').update({ points: (me.points || 0) - points }).eq('id', me.id);
    if (decErr) return bad(decErr.message, 500);
    const { error: incErr } = await db
      .from('users')
      .update({ points: ((receiver as { points: number }).points || 0) + points })
      .eq('id', params.id);
    if (incErr) {
      await db.from('users').update({ points: me.points || 0 }).eq('id', me.id); // rollback
      return bad(incErr.message, 500);
    }
    await db.from('gifts').insert({
      gift_key: 'creator_points',
      sender_id: me.id,
      receiver_id: params.id,
      experience_id: null,
      amount_cents: points,
      message: message || null,
    });
    await notifyUser(db, {
      userId: params.id,
      kind: 'creator_gift',
      title: `وصلك ${points} نقطة هدية 🎁`,
      body: `${me.name} أهداك نقاط تقديرًا لمحتواك${message ? `: «${message}»` : ''}`,
      refId: me.id,
    });
    return Response.json({ ok: true, my_points: (me.points || 0) - points });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولاً', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
