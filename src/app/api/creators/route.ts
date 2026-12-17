export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { creatorStats, usersById } from '@/lib/community';

// Creator leaderboard: top travelers by all-time real activity score.

export async function GET() {
  try {
    const db = getServerClient();
    const me = await getSessionUser();
    const stats = await creatorStats(db);
    const top = stats.slice(0, 30);
    const users = await usersById(db, top.map((s) => s.user_id));
    const myIndex = me ? stats.findIndex((s) => s.user_id === me.id) : -1;
    return Response.json({
      ok: true,
      creators: top.map((s, i) => ({ rank: i + 1, user: users.get(s.user_id) ?? null, ...s })),
      my_rank: myIndex >= 0 ? myIndex + 1 : null,
      total_creators: stats.length,
      signed_in: !!me,
    });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' },
      { status: 500 },
    );
  }
}
