import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

function todayStr(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

interface CheckinRow {
  id: string;
  user_id: string;
  checked_on: string;
  streak: number;
}

const CHECKIN_POINTS = 10;
const WEEK_BONUS_POINTS = 150;

// GET getengagement — guests get an empty signed-out state.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'getengagement';
    if (action !== 'getengagement') return err('إجراء غير معروف');
    const me = await getSessionUser();
    const empty = {
      signed_in: false,
      checked_in_today: false,
      current_streak: 0,
      longest_streak: 0,
      last_7_days: [] as { date: string; checked_in: boolean }[],
      has_7day_gold: false,
      gold_club: { active: false, expires_at: null as string | null },
    };
    if (!me) return Response.json({ ok: true, ...empty });
    const db = getServerClient();
    const today = todayStr();
    const { data } = await db.from('checkins').select('*').eq('user_id', me.id).order('checked_on', { ascending: false }).limit(400);
    const rows = (data ?? []) as CheckinRow[];
    const byDate = new Map(rows.map((r) => [r.checked_on, r]));
    const checked_in_today = byDate.has(today);
    // Current streak: walk back from today (or yesterday if not checked in today).
    let current_streak = 0;
    let cursor = checked_in_today ? today : addDays(today, -1);
    while (byDate.has(cursor)) {
      current_streak++;
      cursor = addDays(cursor, -1);
    }
    const longest_streak = rows.reduce((m, r) => Math.max(m, r.streak || 0), 0);
    const last_7_days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(today, -(6 - i));
      return { date, checked_in: byDate.has(date) };
    });
    const has_7day_gold = rows.some((r) => (r.streak || 0) >= 7 && (r.streak || 0) % 7 === 0);
    let gold_club: { active: boolean; expires_at: string | null } = { active: false, expires_at: null };
    try {
      const { data: gm } = await db
        .from('gold_memberships')
        .select('expires_at,status')
        .eq('user_id', me.id)
        .maybeSingle();
      const g = gm as { expires_at: string; status: string } | null;
      if (g && g.status === 'active' && g.expires_at > new Date().toISOString()) {
        gold_club = { active: true, expires_at: g.expires_at };
      }
    } catch {
      gold_club = { active: false, expires_at: null };
    }
    return Response.json({
      ok: true,
      signed_in: true,
      checked_in_today,
      current_streak,
      longest_streak,
      last_7_days,
      has_7day_gold,
      gold_club,
      points: me.points,
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST dailycheckin — +10 points; every 7th consecutive day +150 points + gold streak badge + notification. Idempotent per day.
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? 'dailycheckin');
    if (action !== 'dailycheckin') return err('إجراء غير معروف');
    const user = await requireUser();
    const db = getServerClient();
    const today = todayStr();
    const { data: existing } = await db.from('checkins').select('*').eq('user_id', user.id).eq('checked_on', today).maybeSingle();
    if (existing) {
      const row = existing as CheckinRow;
      return Response.json({
        ok: true,
        already: true,
        streak: row.streak,
        points_earned: 0,
        badge_awarded: false,
        total_points: user.points,
        message: 'سجّلت حضورك اليوم بالفعل',
      });
    }
    const yesterday = addDays(today, -1);
    const { data: prev } = await db.from('checkins').select('*').eq('user_id', user.id).eq('checked_on', yesterday).maybeSingle();
    const streak = prev ? (prev as CheckinRow).streak + 1 : 1;
    const isWeekMilestone = streak % 7 === 0;
    const points_earned = CHECKIN_POINTS + (isWeekMilestone ? WEEK_BONUS_POINTS : 0);
    const { error: insErr } = await db.from('checkins').insert({ user_id: user.id, checked_on: today, streak });
    if (insErr) {
      // Race: another request checked in first — treat as idempotent success.
      if (insErr.message.includes('duplicate') || insErr.code === '23505') {
        return Response.json({ ok: true, already: true, streak, points_earned: 0, badge_awarded: false, total_points: user.points });
      }
      throw new Error(insErr.message);
    }
    const total_points = (user.points || 0) + points_earned;
    const { error: updErr } = await db.from('users').update({ points: total_points }).eq('id', user.id);
    if (updErr) throw new Error(updErr.message);
    if (isWeekMilestone) {
      await db.from('notifications').insert({
        user_id: user.id,
        kind: 'streak_badge',
        title: '🏅 شارة ذهبية للاستمرارية!',
        body: `أكملت ${streak} أيام متتالية من تسجيل الحضور — مكافأة +${WEEK_BONUS_POINTS} نقطة`,
        ref_id: null,
        is_read: false,
      });
    }
    return Response.json({
      ok: true,
      already: false,
      streak,
      points_earned,
      badge_awarded: isWeekMilestone,
      total_points,
      message: isWeekMilestone ? `رائع! ${streak} أيام متتالية — مكافأة ذهبية +${WEEK_BONUS_POINTS} نقطة` : `تم تسجيل حضور اليوم +${CHECKIN_POINTS} نقاط`,
    });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
