export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { GOLDEN_RULES, goldenScores, usersById } from '@/lib/community';

// Monthly golden ticket: one traveler wins each month purely from real
// activity points (transparent scoring, no purchase, no blind luck).
// The ticket is symbolic status for now — no paid prize is promised.

export async function GET() {
  try {
    const db = getServerClient();
    const me = await getSessionUser();
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;

    const [scores, prevScores] = await Promise.all([
      goldenScores(db, year, month),
      goldenScores(db, prevYear, prevMonth),
    ]);

    const top = scores.slice(0, 20);
    const users = await usersById(db, [
      ...top.map((s) => s.user_id),
      ...(prevScores[0] ? [prevScores[0].user_id] : []),
      ...(me ? [me.id] : []),
    ]);

    const myIndex = me ? scores.findIndex((s) => s.user_id === me.id) : -1;
    const daysLeft = new Date(Date.UTC(year, month, 1)).getTime() - now.getTime();

    return Response.json({
      ok: true,
      month: `${year}-${String(month).padStart(2, '0')}`,
      days_left: Math.max(0, Math.ceil(daysLeft / 86400000)),
      rules: GOLDEN_RULES,
      leaderboard: top.map((s, i) => ({
        rank: i + 1,
        user: users.get(s.user_id) ?? null,
        total: s.total,
        breakdown: s.breakdown,
      })),
      my: me
        ? {
            rank: myIndex >= 0 ? myIndex + 1 : null,
            total: myIndex >= 0 ? scores[myIndex].total : 0,
            breakdown: myIndex >= 0 ? scores[myIndex].breakdown : null,
            participants: scores.length,
          }
        : null,
      previous_winner: prevScores[0]
        ? {
            month: `${prevYear}-${String(prevMonth).padStart(2, '0')}`,
            user: users.get(prevScores[0].user_id) ?? null,
            total: prevScores[0].total,
          }
        : null,
      signed_in: !!me,
    });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' },
      { status: 500 },
    );
  }
}
