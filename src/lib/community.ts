// Community features (2026-12-17): open group trips, monthly golden
// ticket, creator dashboard. Built on existing tables only — no new
// migration needed on the live database:
//  - group_trips / group_bookings: open trips carry program.kind='open'
//    plus organizer_id, rules and a transparent cost breakdown in the
//    program jsonb; bookings double as join requests
//    (pending = requested, confirmed = accepted, cancelled = rejected/left).
//  - golden ticket: monthly score computed from real activity tables.
//  - creators: all-time stats + free point gifts recorded in `gifts`
//    with gift_key 'creator_points' and amount_cents = points gifted.
import type { SupabaseClient } from '@supabase/supabase-js';

export interface PublicUserLite {
  id: string;
  name: string;
  username: string;
  avatar_url: string | null;
  is_verified?: boolean;
}

export async function usersById(
  db: SupabaseClient,
  ids: string[],
): Promise<Map<string, PublicUserLite>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  const map = new Map<string, PublicUserLite>();
  if (uniq.length === 0) return map;
  const { data } = await db
    .from('users')
    .select('id,name,username,avatar_url,is_verified')
    .in('id', uniq);
  for (const u of (data ?? []) as PublicUserLite[]) map.set(u.id, u);
  return map;
}

// ---------------------------------------------------------------- golden
export const GOLDEN_RULES = [
  { key: 'experiences', label: 'نشر تجربة سفر حقيقية', points: 50, cap: 10, note: 'يُحتسب أول 10 تجارب في الشهر' },
  { key: 'likes_received', label: 'إعجاب على تجاربك', points: 2, cap: 250, note: '' },
  { key: 'comments_received', label: 'تعليق على تجاربك', points: 5, cap: 100, note: '' },
  { key: 'comments_made', label: 'تعليق تساعد به مسافرًا آخر', points: 3, cap: 100, note: '' },
  { key: 'followers_gained', label: 'متابع جديد', points: 5, cap: 100, note: '' },
  { key: 'challenges', label: 'مشاركة في تحدي أسبوعي', points: 20, cap: 8, note: '' },
] as const;

export type GoldenKey = (typeof GOLDEN_RULES)[number]['key'];

export interface GoldenScore {
  user_id: string;
  total: number;
  breakdown: Record<GoldenKey, { count: number; points: number }>;
}

function monthRange(year: number, month1: number): { from: string; to: string } {
  const from = new Date(Date.UTC(year, month1 - 1, 1)).toISOString();
  const to = new Date(Date.UTC(year, month1, 1)).toISOString();
  return { from, to };
}

/** Monthly golden-ticket scores from real activity. month1 = 1..12 (UTC). */
export async function goldenScores(
  db: SupabaseClient,
  year: number,
  month1: number,
): Promise<GoldenScore[]> {
  const { from, to } = monthRange(year, month1);
  const counts = new Map<string, Record<GoldenKey, number>>();
  const bump = (uid: string | null | undefined, key: GoldenKey) => {
    if (!uid) return;
    let c = counts.get(uid);
    if (!c) {
      c = { experiences: 0, likes_received: 0, comments_received: 0, comments_made: 0, followers_gained: 0, challenges: 0 };
      counts.set(uid, c);
    }
    c[key] += 1;
  };

  // Experiences published this month (+ map experience -> author).
  const { data: monthExps } = await db
    .from('experiences')
    .select('id,author_id')
    .gte('created_at', from)
    .lt('created_at', to)
    .limit(5000);
  for (const e of (monthExps ?? []) as { id: string; author_id: string }[]) bump(e.author_id, 'experiences');

  // All experiences (id -> author) to attribute likes/comments received.
  const { data: allExps } = await db.from('experiences').select('id,author_id').limit(10000);
  const authorOf = new Map<string, string>();
  for (const e of (allExps ?? []) as { id: string; author_id: string }[]) authorOf.set(e.id, e.author_id);

  const { data: likes } = await db
    .from('likes')
    .select('user_id,experience_id')
    .gte('created_at', from)
    .lt('created_at', to)
    .limit(10000);
  for (const l of (likes ?? []) as { user_id: string; experience_id: string }[]) {
    const author = authorOf.get(l.experience_id);
    if (author && author !== l.user_id) bump(author, 'likes_received');
  }

  const { data: comments } = await db
    .from('comments')
    .select('author_id,experience_id')
    .gte('created_at', from)
    .lt('created_at', to)
    .limit(10000);
  for (const c of (comments ?? []) as { author_id: string; experience_id: string }[]) {
    bump(c.author_id, 'comments_made');
    const author = authorOf.get(c.experience_id);
    if (author && author !== c.author_id) bump(author, 'comments_received');
  }

  const { data: follows } = await db
    .from('follows')
    .select('following_id')
    .gte('created_at', from)
    .lt('created_at', to)
    .limit(10000);
  for (const f of (follows ?? []) as { following_id: string }[]) bump(f.following_id, 'followers_gained');

  const { data: entries } = await db
    .from('challenge_entries')
    .select('traveler_id')
    .gte('created_at', from)
    .lt('created_at', to)
    .limit(10000);
  for (const e of (entries ?? []) as { traveler_id: string }[]) bump(e.traveler_id, 'challenges');

  const scores: GoldenScore[] = [];
  for (const [user_id, c] of counts) {
    const breakdown = {} as GoldenScore['breakdown'];
    let total = 0;
    for (const rule of GOLDEN_RULES) {
      const counted = Math.min(c[rule.key], rule.cap);
      const points = counted * rule.points;
      breakdown[rule.key] = { count: c[rule.key], points };
      total += points;
    }
    if (total > 0) scores.push({ user_id, total, breakdown });
  }
  scores.sort((a, b) => b.total - a.total);
  return scores;
}

// ---------------------------------------------------------------- creators
export interface CreatorStats {
  user_id: string;
  experiences: number;
  views: number;
  likes_received: number;
  comments_received: number;
  followers: number;
  gifts_points: number;
  gifts_count: number;
  score: number;
  badges: { icon: string; label: string }[];
}

export function creatorBadges(s: Omit<CreatorStats, 'badges'>): { icon: string; label: string }[] {
  const b: { icon: string; label: string }[] = [];
  if (s.experiences >= 1) b.push({ icon: '🌱', label: 'أول تجربة' });
  if (s.experiences >= 5) b.push({ icon: '✍️', label: 'صانع نشط' });
  if (s.experiences >= 15) b.push({ icon: '🧭', label: 'رحّالة سفرة' });
  if (s.likes_received >= 100) b.push({ icon: '❤️', label: 'محبوب المسافرين' });
  if (s.followers >= 50) b.push({ icon: '👥', label: 'مؤثر' });
  if (s.gifts_points >= 100) b.push({ icon: '🎁', label: 'مدعوم من الشبكة' });
  if (s.score >= 1000) b.push({ icon: '⭐', label: 'نجم سفرة' });
  if (s.score >= 3000) b.push({ icon: '👑', label: 'سفير سفرة' });
  return b;
}

/** All-time creator stats for every user with at least one experience. */
export async function creatorStats(db: SupabaseClient): Promise<CreatorStats[]> {
  const { data: exps } = await db
    .from('experiences')
    .select('id,author_id,views_count,likes_count')
    .limit(10000);
  const byUser = new Map<string, CreatorStats>();
  const authorOf = new Map<string, string>();
  const blank = (user_id: string): CreatorStats => ({
    user_id, experiences: 0, views: 0, likes_received: 0, comments_received: 0,
    followers: 0, gifts_points: 0, gifts_count: 0, score: 0, badges: [],
  });
  for (const e of (exps ?? []) as { id: string; author_id: string; views_count: number; likes_count: number }[]) {
    authorOf.set(e.id, e.author_id);
    const s = byUser.get(e.author_id) ?? blank(e.author_id);
    s.experiences += 1;
    s.views += e.views_count || 0;
    s.likes_received += e.likes_count || 0;
    byUser.set(e.author_id, s);
  }
  if (byUser.size === 0) return [];

  const { data: comments } = await db.from('comments').select('author_id,experience_id').limit(10000);
  for (const c of (comments ?? []) as { author_id: string; experience_id: string }[]) {
    const author = authorOf.get(c.experience_id);
    if (author && author !== c.author_id) {
      const s = byUser.get(author);
      if (s) s.comments_received += 1;
    }
  }

  const { data: follows } = await db.from('follows').select('following_id').limit(10000);
  for (const f of (follows ?? []) as { following_id: string }[]) {
    const s = byUser.get(f.following_id);
    if (s) s.followers += 1;
  }

  const { data: gifts } = await db
    .from('gifts')
    .select('receiver_id,amount_cents')
    .eq('gift_key', 'creator_points')
    .limit(10000);
  for (const g of (gifts ?? []) as { receiver_id: string; amount_cents: number }[]) {
    const s = byUser.get(g.receiver_id) ?? blank(g.receiver_id);
    s.gifts_points += g.amount_cents || 0;
    s.gifts_count += 1;
    byUser.set(g.receiver_id, s);
  }

  const list = [...byUser.values()];
  for (const s of list) {
    s.score =
      s.experiences * 50 +
      s.likes_received * 2 +
      s.comments_received * 5 +
      s.followers * 10 +
      Math.floor(s.views / 10) +
      s.gifts_points;
    s.badges = creatorBadges(s);
  }
  list.sort((a, b) => b.score - a.score);
  return list;
}
