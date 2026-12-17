export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';

/**
 * GET /api/game/tasks?day=YYYY-MM-DD
 *
 * Server-side verification for «قطة سفرة» daily tasks: which real actions
 * the signed-in player actually performed today. The game only enables
 * «استلم» for a task after it appears here (or in the client's own
 * same-day action events for browse/share/check-in, which have no server
 * record). Guests get an empty list and rely on local events only.
 *
 * `day` is the player's local calendar day; the window is that day in
 * Asia/Riyadh (UTC+3, the app's home timezone).
 */
export async function GET(req: Request) {
  try {
    const me = await getSessionUser();
    if (!me) return Response.json({ ok: true, signed_in: false, verified: [] });

    const url = new URL(req.url);
    const dayParam = url.searchParams.get('day') ?? '';
    const day = /^\d{4}-\d{2}-\d{2}$/.test(dayParam)
      ? dayParam
      : new Date().toISOString().slice(0, 10);
    const start = new Date(`${day}T00:00:00+03:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const startIso = start.toISOString();
    const endIso = end.toISOString();
    // game_plays.played_on is written with the UTC date, which can lag the
    // player's local day by one in the early morning — accept either.
    const utcDay = new Date().toISOString().slice(0, 10);

    const db = getServerClient();
    const countToday = async (
      table: string,
      userCol: string,
    ): Promise<number> => {
      const { count } = await db
        .from(table)
        .select('created_at', { count: 'exact', head: true })
        .eq(userCol, me.id)
        .gte('created_at', startIso)
        .lt('created_at', endIso);
      return count ?? 0;
    };

    const [likes, comments, experiences, stories, plays] = await Promise.all([
      countToday('likes', 'user_id'),
      countToday('comments', 'author_id'),
      countToday('experiences', 'author_id'),
      countToday('stories', 'author_id'),
      db
        .from('game_plays')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', me.id)
        .in('played_on', [...new Set([day, utcDay])])
        .then((r) => r.count ?? 0),
    ]);

    const verified: string[] = [];
    if (likes > 0) verified.push('like');
    if (comments > 0) verified.push('comment');
    if (experiences > 0 || stories > 0) verified.push('publish');
    if (plays > 0) verified.push('guess');

    return Response.json({ ok: true, signed_in: true, day, verified });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : 'task verification failed' },
      { status: 500 },
    );
  }
}
