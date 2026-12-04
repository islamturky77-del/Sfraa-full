import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { GIFTS } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/gifts — live gift feed (TikTok-style support gifts).
 *
 * Reads the `gifts` table (written by POST /api/earnings/gifts, action
 * sendgift), latest first. No login required — the feed is public, so a
 * gift sent from any session shows up for everyone.
 *
 * Response: { ok, feed: [{ id, from, from_id, to, to_id, gift_key,
 *   name_ar, price_cents, luxury, emoji, mine, created_at }],
 *   myCount, myTotalCents }
 * - mine: true when the sender is the current session user.
 * - myCount / myTotalCents: the session user's own sent gifts and their
 *   total value (the running counters shown in the gift modal); 0 when
 *   signed out. All money is demo/test mode — no real payment moves.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 12) || 12, 1), 50);
    const me = await getSessionUser().catch(() => null);
    const db = getServerClient();

    const { data, error } = await db
      .from('gifts')
      .select('id, gift_key, amount_cents, created_at, sender_id, receiver_id')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

    const rows = (data ?? []) as {
      id: string;
      gift_key: string;
      amount_cents: number;
      created_at: string;
      sender_id: string;
      receiver_id: string;
    }[];

    const ids = [...new Set(rows.flatMap((r) => [r.sender_id, r.receiver_id]))];
    const names = new Map<string, string>();
    if (ids.length > 0) {
      const { data: users } = await db.from('users').select('id, name').in('id', ids);
      for (const u of (users ?? []) as { id: string; name: string }[]) names.set(u.id, u.name);
    }

    const feed = rows.map((r) => {
      const gift = GIFTS.find((g) => g.key === r.gift_key);
      return {
        id: r.id,
        from: names.get(r.sender_id) ?? 'مسافر',
        from_id: r.sender_id,
        to: names.get(r.receiver_id) ?? 'مسافر',
        to_id: r.receiver_id,
        gift_key: r.gift_key,
        name_ar: gift?.name_ar ?? r.gift_key,
        price_cents: r.amount_cents,
        luxury: gift?.luxury ?? false,
        emoji: gift?.emoji ?? '🎁',
        mine: me ? r.sender_id === me.id : false,
        created_at: r.created_at,
      };
    });

    let myCount = 0;
    let myTotalCents = 0;
    if (me) {
      const { data: mine } = await db.from('gifts').select('amount_cents').eq('sender_id', me.id);
      const amounts = ((mine ?? []) as { amount_cents: number }[]).map((r) => r.amount_cents || 0);
      myCount = amounts.length;
      myTotalCents = amounts.reduce((s, v) => s + v, 0);
    }

    return Response.json({ ok: true, feed, myCount, myTotalCents });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
