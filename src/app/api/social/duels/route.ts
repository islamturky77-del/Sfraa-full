import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PublicAuthor = { id: string; name: string; username: string; avatar_url: string | null };

function pub(u: UserRow): PublicAuthor {
  return { id: u.id, name: u.name, username: u.username, avatar_url: u.avatar_url };
}

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

function weekStart(d = new Date()): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const diff = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x.toISOString().slice(0, 10);
}

interface DuelRow {
  id: string;
  challenger_id: string;
  opponent_id: string;
  kind: string;
  status: 'pending' | 'accepted' | 'declined' | 'finished';
  week_start: string;
  created_at: string;
}

const KIND_LABEL: Record<string, string> = {
  countries: 'من يزور دولاً أكثر هذا الأسبوع',
  points: 'من يجمع نقاط لعبة أكثر هذا الأسبوع',
};

async function notify(db: ReturnType<typeof getServerClient>, userId: string, kind: string, title: string, body: string, refId: string) {
  await db.from('notifications').insert({ user_id: userId, kind, title, body, ref_id: refId, is_read: false });
}

// GET getfriendsboard — weekly leaderboard among user + follows/followers + duels + challengeable friends.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'getfriendsboard';
    if (action !== 'getfriendsboard') return err('إجراء غير معروف');
    const me = await requireUser();
    const db = getServerClient();
    const ws = weekStart();

    const { data: following } = await db.from('follows').select('following_id').eq('follower_id', me.id);
    const { data: followers } = await db.from('follows').select('follower_id').eq('following_id', me.id);
    const circleIds = [
      ...new Set([
        me.id,
        ...((following ?? []) as { following_id: string }[]).map((r) => r.following_id),
        ...((followers ?? []) as { follower_id: string }[]).map((r) => r.follower_id),
      ]),
    ];
    const { data: users } = await db.from('users').select('id,name,username,avatar_url,points').in('id', circleIds);
    const circle = (users ?? []) as UserRow[];

    // Weekly game points + countries with a new experience this week.
    const { data: plays } = await db.from('game_plays').select('user_id,points_earned').gte('played_on', ws).in('user_id', circleIds);
    const { data: exps } = await db
      .from('experiences')
      .select('author_id,country_code')
      .gte('published_at', ws + 'T00:00:00Z')
      .in('author_id', circleIds);
    const { data: allExps } = await db.from('experiences').select('author_id,country_code').in('author_id', circleIds);

    const board = circle
      .map((u) => {
        const weeklyPoints = ((plays ?? []) as { user_id: string; points_earned: number }[])
          .filter((p) => p.user_id === u.id)
          .reduce((s, p) => s + (p.points_earned || 0), 0);
        const weekCountries = new Set(
          ((exps ?? []) as { author_id: string; country_code: string }[]).filter((e) => e.author_id === u.id).map((e) => e.country_code),
        ).size;
        const stamps = new Set(
          ((allExps ?? []) as { author_id: string; country_code: string }[]).filter((e) => e.author_id === u.id).map((e) => e.country_code),
        ).size;
        return { user: pub(u), total_points: u.points, weekly_points: weeklyPoints, countries_this_week: weekCountries, stamps };
      })
      .sort((a, b) => b.weekly_points - a.weekly_points || b.total_points - a.total_points);

    // Duels involving me (pending or accepted, this week first).
    const { data: d1 } = await db.from('duels').select('*').eq('challenger_id', me.id).order('created_at', { ascending: false });
    const { data: d2 } = await db.from('duels').select('*').eq('opponent_id', me.id).order('created_at', { ascending: false });
    const duels = [...((d1 ?? []) as DuelRow[]), ...((d2 ?? []) as DuelRow[])];
    const duelUserIds = [...new Set(duels.flatMap((d) => [d.challenger_id, d.opponent_id]))];
    let duelUsers: Record<string, PublicAuthor> = {};
    if (duelUserIds.length > 0) {
      const { data: du } = await db.from('users').select('id,name,username,avatar_url').in('id', duelUserIds);
      duelUsers = Object.fromEntries(((du ?? []) as UserRow[]).map((u) => [u.id, pub(u)]));
    }
    const boardById = new Map(board.map((b) => [b.user.id, b]));
    const duelsOut = duels.map((d) => ({
      id: d.id,
      kind: d.kind,
      kind_label: KIND_LABEL[d.kind] ?? d.kind,
      status: d.status,
      week_start: d.week_start,
      challenger: duelUsers[d.challenger_id] ?? null,
      opponent: duelUsers[d.opponent_id] ?? null,
      challenger_score:
        d.kind === 'countries'
          ? boardById.get(d.challenger_id)?.countries_this_week ?? 0
          : boardById.get(d.challenger_id)?.weekly_points ?? 0,
      opponent_score:
        d.kind === 'countries'
          ? boardById.get(d.opponent_id)?.countries_this_week ?? 0
          : boardById.get(d.opponent_id)?.weekly_points ?? 0,
      created_at: d.created_at,
    }));

    // Challengeable friends: circle members (not me) without an open duel with me this week.
    const busy = new Set(
      duels.filter((d) => d.week_start === ws && (d.status === 'pending' || d.status === 'accepted')).flatMap((d) => [d.challenger_id, d.opponent_id]),
    );
    const challengeable = board
      .filter((b) => b.user.id !== me.id && !busy.has(b.user.id))
      .map((b) => b.user);

    return Response.json({ ok: true, week_start: ws, me: pub(me), board, duels: duelsOut, challengeable });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const db = getServerClient();

    if (action === 'challengefriend') {
      const user = await requireUser();
      const opponent_id = String(body.opponent_id ?? '');
      const kind = String(body.kind ?? '');
      if (!opponent_id) return err('حدّد الصديق');
      if (kind !== 'countries' && kind !== 'points') return err('نوع التحدي غير صالح: countries أو points');
      if (opponent_id === user.id) return err('لا يمكنك تحدي نفسك');
      const { data: opp } = await db.from('users').select('id,name').eq('id', opponent_id).maybeSingle();
      if (!opp) return err('الصديق غير موجود', 404);
      const ws = weekStart();
      const { data: existing } = await db
        .from('duels')
        .select('id')
        .eq('week_start', ws)
        .eq('status', 'pending')
        .or(`and(challenger_id.eq.${user.id},opponent_id.eq.${opponent_id}),and(challenger_id.eq.${opponent_id},opponent_id.eq.${user.id})`)
        .maybeSingle();
      if (existing) return err('يوجد تحدٍّ معلّق مع هذا الصديق هذا الأسبوع');
      const { data, error } = await db
        .from('duels')
        .insert({ challenger_id: user.id, opponent_id, kind, status: 'pending', week_start: ws })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      await notify(db, opponent_id, 'duel', 'تحدٍّ جديد من ' + user.name, KIND_LABEL[kind] ?? kind, (data as DuelRow).id);
      return Response.json({ ok: true, duel: data as DuelRow });
    }

    if (action === 'respondduel') {
      const user = await requireUser();
      const duel_id = String(body.duel_id ?? '');
      const accept = body.accept === true || body.accept === 'true';
      if (!duel_id) return err('حدّد التحدي');
      const { data: duel } = await db.from('duels').select('*').eq('id', duel_id).maybeSingle();
      if (!duel) return err('التحدي غير موجود', 404);
      const d = duel as DuelRow;
      if (d.opponent_id !== user.id) return err('فقط الطرف المُتحدَّى يمكنه الرد', 403);
      if (d.status !== 'pending') return err('تم الرد على هذا التحدي بالفعل');
      const status = accept ? 'accepted' : 'declined';
      const { data: updated, error } = await db.from('duels').update({ status }).eq('id', duel_id).select('*').single();
      if (error) throw new Error(error.message);
      await notify(
        db,
        d.challenger_id,
        'duel',
        accept ? 'قبل ' + user.name + ' تحديك' : 'رفض ' + user.name + ' تحديك',
        KIND_LABEL[d.kind] ?? d.kind,
        duel_id,
      );
      return Response.json({ ok: true, duel: updated as DuelRow });
    }

    return err('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
