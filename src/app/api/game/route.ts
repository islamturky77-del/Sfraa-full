import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import type { CountryRow, UserRow } from '@/lib/types';
import { coverFor } from '@/lib/images';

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

// Candidate countries: the 9 experience countries first, then a few majors.
// The pick is derived from the date only — the same country for everyone each day.
const GAME_COUNTRIES = ['EG', 'MA', 'FR', 'MV', 'GR', 'TR', 'AE', 'TH', 'JP', 'SA', 'IT', 'ES', 'GB', 'US', 'DE'];

function dayOfYear(d: Date): number {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start) / 86400000);
}

// Deterministic daily target + options (seeded LCG — no randomness, no per-user state).
function dailyTarget(dateStr: string): { code: string; options: string[] } {
  const d = new Date(dateStr + 'T00:00:00Z');
  const seed = d.getUTCFullYear() * 366 + dayOfYear(d);
  const target = GAME_COUNTRIES[seed % GAME_COUNTRIES.length] as string;
  let s = seed * 31 + 7;
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  const others = GAME_COUNTRIES.filter((c) => c !== target);
  const picked: string[] = [];
  while (picked.length < 3) {
    const c = others[Math.floor(rand() * others.length)] as string;
    if (!picked.includes(c)) picked.push(c);
  }
  const options = [target, ...picked];
  // Fisher–Yates with the same seeded stream.
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = options[i] as string;
    options[i] = options[j] as string;
    options[j] = tmp;
  }
  return { code: target, options };
}

interface GamePlayRow {
  id: string;
  user_id: string;
  played_on: string;
  country_code: string;
  correct: boolean;
  points_earned: number;
}

async function correctStreak(db: ReturnType<typeof getServerClient>, userId: string, fromDate: string): Promise<number> {
  // Consecutive days with a correct play, ending at fromDate (inclusive if correct that day).
  let streak = 0;
  let cursor = fromDate;
  for (let i = 0; i < 365; i++) {
    const { data } = await db.from('game_plays').select('correct').eq('user_id', userId).eq('played_on', cursor).maybeSingle();
    const row = data as { correct: boolean } | null;
    if (!row || !row.correct) break;
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

async function leaderboard(db: ReturnType<typeof getServerClient>) {
  const { data } = await db.from('game_plays').select('user_id,points_earned,correct');
  const rows = (data ?? []) as { user_id: string; points_earned: number; correct: boolean }[];
  const agg = new Map<string, { points: number; plays: number; correct: number }>();
  for (const r of rows) {
    const a = agg.get(r.user_id) ?? { points: 0, plays: 0, correct: 0 };
    a.points += r.points_earned || 0;
    a.plays++;
    if (r.correct) a.correct++;
    agg.set(r.user_id, a);
  }
  const top = [...agg.entries()].sort((a, b) => b[1].points - a[1].points).slice(0, 10);
  if (top.length === 0) return [];
  const { data: users } = await db.from('users').select('id,name,username,avatar_url').in('id', top.map(([id]) => id));
  const byId = new Map(((users ?? []) as UserRow[]).map((u) => [u.id, { id: u.id, name: u.name, username: u.username, avatar_url: u.avatar_url }]));
  return top.map(([id, a], i) => ({ rank: i + 1, user: byId.get(id) ?? null, total_points: a.points, plays: a.plays, correct: a.correct }));
}

// GET getdailygame — deterministic daily pick, one cover photo, 4 options, player's state/streak/leaderboard.
// The answer is never exposed before the player has played today.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'getdailygame';
    if (action !== 'getdailygame') return err('إجراء غير معروف');
    const db = getServerClient();
    const date = todayStr();
    const { code, options } = dailyTarget(date);
    const { data: countries } = await db.from('countries').select('code,name_ar,name_en').in('code', options);
    const byCode = new Map(((countries ?? []) as CountryRow[]).map((c) => [c.code, c]));
    // Cover photo: the target country's experience cover (honest source label).
    const { data: exp } = await db
      .from('experiences')
      .select('cover_image_url,title')
      .eq('country_code', code)
      .not('cover_image_url', 'is', null)
      .order('views_count', { ascending: false })
      .limit(1)
      .maybeSingle();
    const cover = exp as { cover_image_url: string | null; title: string } | null;
    // Fallback: every game country has a landmark/cover photo in COUNTRY_IMAGES,
    // so the daily photo is never empty (SA/IT/ES/GB/US/DE have no experience yet).
    const coverUrl = coverFor(code, cover?.cover_image_url ?? null);
    const me = await getSessionUser();
    let played: GamePlayRow | null = null;
    let streak = 0;
    if (me) {
      const { data: p } = await db.from('game_plays').select('*').eq('user_id', me.id).eq('played_on', date).maybeSingle();
      played = (p as GamePlayRow | null) ?? null;
      streak = await correctStreak(db, me.id, played ? date : addDays(date, -1));
    }
    const optionsOut = options.map((c) => {
      const row = byCode.get(c);
      return { code: c, name_ar: row?.name_ar ?? c, name_en: row?.name_en ?? c };
    });
    const answerCountry = byCode.get(code);
    return Response.json({
      ok: true,
      date,
      country: {
        code: null, // hidden until played
        cover_url: coverUrl,
        cover_source: cover ? 'experience' : coverUrl ? 'landmark' : 'none',
        cover_note: cover
          ? 'الصورة من تجربة منشورة عن هذه الدولة على سفرة'
          : 'صورة معلم مشهور في هذه الدولة — خمّنها',
      },
      options: optionsOut,
      played: played !== null,
      played_correct: played ? played.correct : null,
      played_points: played ? played.points_earned : 0,
      answer: played ? { code, name_ar: answerCountry?.name_ar ?? code, name_en: answerCountry?.name_en ?? code } : null,
      streak,
      my_points: me ? me.points : 0,
      signed_in: me !== null,
      leaderboard: await leaderboard(db),
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST submitguess — correct = +100 points + streak bonus, one play per day.
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? 'submitguess');
    if (action !== 'submitguess') return err('إجراء غير معروف');
    const user = await requireUser();
    const db = getServerClient();
    const date = todayStr();
    const guess = String(body.country_code ?? '').toUpperCase().slice(0, 2);
    if (!guess) return err('اختر دولة');
    const { data: existing } = await db.from('game_plays').select('*').eq('user_id', user.id).eq('played_on', date).maybeSingle();
    if (existing) {
      const row = existing as GamePlayRow;
      const { code } = dailyTarget(date);
      return Response.json({ ok: true, already: true, correct: row.correct, points_earned: row.points_earned, answer_code: code });
    }
    const { code } = dailyTarget(date);
    const correct = guess === code;
    let points_earned = 0;
    let streak = 0;
    if (correct) {
      const prevStreak = await correctStreak(db, user.id, addDays(date, -1));
      streak = prevStreak + 1;
      const bonus = Math.min((streak - 1) * 10, 50);
      points_earned = 100 + bonus;
      const total_points = (user.points || 0) + points_earned;
      const { error } = await db.from('users').update({ points: total_points }).eq('id', user.id);
      if (error) throw new Error(error.message);
    } else {
      streak = 0;
    }
    const { error: insErr } = await db.from('game_plays').insert({ user_id: user.id, played_on: date, country_code: code, correct, points_earned });
    if (insErr) {
      if (insErr.message.includes('duplicate') || insErr.code === '23505') {
        return Response.json({ ok: true, already: true, correct, points_earned: 0, answer_code: code });
      }
      throw new Error(insErr.message);
    }
    const { data: country } = await db.from('countries').select('code,name_ar,name_en').eq('code', code).maybeSingle();
    const c = country as CountryRow | null;
    return Response.json({
      ok: true,
      already: false,
      correct,
      points_earned,
      streak,
      total_points: (user.points || 0) + points_earned,
      answer: { code, name_ar: c?.name_ar ?? code, name_en: c?.name_en ?? code },
    });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
