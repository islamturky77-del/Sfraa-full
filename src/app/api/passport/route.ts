import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { CountryRow, UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

// Continent keywords (regions may be stored in Arabic or English).
function continentOf(region: string | null, code: string): string {
  const r = (region ?? '').toLowerCase();
  if (r.includes('africa') || r.includes('أفريقيا')) return 'أفريقيا';
  if (r.includes('asia') || r.includes('آسيا')) return 'آسيا';
  if (r.includes('europe') || r.includes('أوروبا')) return 'أوروبا';
  if (r.includes('north america') || r.includes('أمريكا الشمالية')) return 'أمريكا الشمالية';
  if (r.includes('south america') || r.includes('أمريكا الجنوبية')) return 'أمريكا الجنوبية';
  if (r.includes('oceania') || r.includes('أوقيانوسيا') || r.includes('australia')) return 'أوقيانوسيا';
  const fallback: Record<string, string> = {
    EG: 'أفريقيا', MA: 'أفريقيا',
    FR: 'أوروبا', GR: 'أوروبا', TR: 'آسيا', IT: 'أوروبا', ES: 'أوروبا', GB: 'أوروبا', DE: 'أوروبا',
    MV: 'آسيا', AE: 'آسيا', TH: 'آسيا', JP: 'آسيا', SA: 'آسيا',
    US: 'أمريكا الشمالية',
  };
  return fallback[code] ?? 'غير معروف';
}

interface ExpMini {
  author_id: string;
  country_code: string;
  title: string;
  id: string;
  published_at: string;
}

interface StampInfo {
  country_code: string;
  name_ar: string;
  name_en: string;
  continent: string;
  kind: 'exp';
  first_experience: { id: string; title: string; published_at: string };
  first_stamp: string;
}

interface MemberStats {
  user_id: string;
  stamps: StampInfo[];
  continents: string[];
  first_stamp: string;
}

async function loadAllStats(db: ReturnType<typeof getServerClient>): Promise<{ stats: Map<string, MemberStats>; countries: Map<string, CountryRow> }> {
  const { data: exps } = await db.from('experiences').select('id,author_id,country_code,title,published_at').order('published_at', { ascending: true });
  const rows = (exps ?? []) as ExpMini[];
  const codes = [...new Set(rows.map((e) => e.country_code))];
  const countries = new Map<string, CountryRow>();
  if (codes.length > 0) {
    const { data: c } = await db.from('countries').select('*').in('code', codes);
    for (const row of (c ?? []) as CountryRow[]) countries.set(row.code, row);
  }
  const stats = new Map<string, MemberStats>();
  for (const e of rows) {
    let m = stats.get(e.author_id);
    if (!m) {
      m = { user_id: e.author_id, stamps: [], continents: [], first_stamp: e.published_at };
      stats.set(e.author_id, m);
    }
    if (e.published_at < m.first_stamp) m.first_stamp = e.published_at;
    if (!m.stamps.some((s) => s.country_code === e.country_code)) {
      const c = countries.get(e.country_code);
      const continent = continentOf(c?.region ?? null, e.country_code);
      m.stamps.push({
        country_code: e.country_code,
        name_ar: c?.name_ar ?? e.country_code,
        name_en: c?.name_en ?? e.country_code,
        continent,
        kind: 'exp',
        first_experience: { id: e.id, title: e.title, published_at: e.published_at },
        first_stamp: e.published_at,
      });
      if (!m.continents.includes(continent)) m.continents.push(continent);
    }
  }
  return { stats, countries };
}

function badgesFor(m: MemberStats, allContinents: string[]): { key: string; name_ar: string; earned: boolean }[] {
  const n = m.stamps.length;
  const conts = m.continents.filter((c) => c !== 'غير معروف').length;
  return [
    { key: 'first_stamp', name_ar: 'أول ختم', earned: n >= 1 },
    { key: 'five_countries', name_ar: '٥ دول', earned: n >= 5 },
    { key: 'ten_countries', name_ar: '١٠ دول', earned: n >= 10 },
    { key: 'twenty_countries', name_ar: '٢٠ دولة', earned: n >= 20 },
    { key: 'three_continents', name_ar: '٣ قارات', earned: conts >= 3 },
    { key: 'all_continents', name_ar: 'كل القارات', earned: conts >= Math.max(3, allContinents.length) && allContinents.length > 0 },
  ];
}

function sortMembers(a: MemberStats, b: MemberStats): number {
  return (
    b.stamps.length - a.stamps.length ||
    b.continents.length - a.continents.length ||
    (a.first_stamp < b.first_stamp ? -1 : a.first_stamp > b.first_stamp ? 1 : 0)
  );
}

// GET getpassport?user_id= — stamps, badges, continent coverage, rank.
// GET getpassportleaderboard — rank members by stamps, then continents, then earliest first stamp.
export async function GET(req: NextRequest) {
  try {
    const params = new URL(req.url).searchParams;
    const action = params.get('action') || 'getpassport';
    const db = getServerClient();

    if (action === 'getpassportleaderboard') {
      const { stats } = await loadAllStats(db);
      const ranked = [...stats.values()].sort(sortMembers);
      const ids = ranked.slice(0, 50).map((m) => m.user_id);
      let users: Record<string, { id: string; name: string; username: string; avatar_url: string | null }> = {};
      if (ids.length > 0) {
        const { data: u } = await db.from('users').select('id,name,username,avatar_url').in('id', ids);
        users = Object.fromEntries(
          ((u ?? []) as UserRow[]).map((x) => [x.id, { id: x.id, name: x.name, username: x.username, avatar_url: x.avatar_url }]),
        );
      }
      return Response.json({
        ok: true,
        leaderboard: ranked.slice(0, 50).map((m, i) => ({
          rank: i + 1,
          user: users[m.user_id] ?? null,
          stamps: m.stamps.length,
          continents: m.continents.length,
          first_stamp: m.first_stamp,
        })),
      });
    }

    if (action !== 'getpassport') return err('إجراء غير معروف');
    const me = await getSessionUser();
    const userId = params.get('user_id') || me?.id || '';
    if (!userId) return err('سجّل الدخول أو حدّد user_id', 401);
    const { data: user } = await db.from('users').select('id,name,username,avatar_url,bio,nationality,points').eq('id', userId).maybeSingle();
    if (!user) return err('العضو غير موجود', 404);
    const { stats, countries } = await loadAllStats(db);
    const ranked = [...stats.values()].sort(sortMembers);
    const mine: MemberStats = stats.get(userId) ?? { user_id: userId, stamps: [], continents: [], first_stamp: '' };
    const rank = ranked.findIndex((m) => m.user_id === userId) + 1;
    // Round 4 (Worker D) — stamps from daily check-ins. The checkins table
    // has NO country_code, so a check-in cannot mint a country stamp (the
    // preview's "recorded visit" stamps carry a country + month, and no
    // table in this app records per-country visits). Instead each check-in
    // day is surfaced as its own daily-presence stamp (kind 'checkin') with
    // its streak — counted separately, never as a country stamp, and never
    // affecting badges, continents or rank.
    const { data: checkinRows } = await db
      .from('checkins')
      .select('checked_on,streak')
      .eq('user_id', userId)
      .order('checked_on', { ascending: false })
      .limit(400);
    const ci = (checkinRows ?? []) as { checked_on: string; streak: number }[];
    const ciSet = new Set(ci.map((r) => r.checked_on));
    const addDays = (dateStr: string, n: number): string => {
      const d = new Date(dateStr + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    };
    const today = new Date().toISOString().slice(0, 10);
    let cursor = ciSet.has(today) ? today : addDays(today, -1);
    let checkinStreak = 0;
    while (ciSet.has(cursor)) {
      checkinStreak++;
      cursor = addDays(cursor, -1);
    }
    const checkinStamps = ci.map((r) => ({ checked_on: r.checked_on, streak: r.streak, kind: 'checkin' as const }));
    const allContinents = [...new Set([...countries.values()].map((c) => continentOf(c.region ?? null, c.code)).filter((x) => x !== 'غير معروف'))];
    const u = user as UserRow;
    return Response.json({
      ok: true,
      user: { id: u.id, name: u.name, username: u.username, avatar_url: u.avatar_url, bio: u.bio, nationality: u.nationality, points: u.points },
      stamps: mine.stamps,
      stamp_count: mine.stamps.length,
      continents: mine.continents,
      continent_count: mine.continents.filter((c) => c !== 'غير معروف').length,
      badges: badgesFor(mine, allContinents),
      rank: rank === 0 ? null : rank,
      total_members: ranked.length,
      is_mine: me?.id === userId,
      checkin_days: ci.length,
      checkin_streak: checkinStreak,
      checkin_longest_streak: ci.reduce((m, r) => Math.max(m, r.streak || 0), 0),
      checkin_stamps: checkinStamps,
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
