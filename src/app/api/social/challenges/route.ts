import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import type { ChallengeRow, UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PublicAuthor = { id: string; name: string; username: string; avatar_url: string | null };

function pub(u: UserRow): PublicAuthor {
  return { id: u.id, name: u.name, username: u.username, avatar_url: u.avatar_url };
}

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

// Monday of the current week (UTC) — challenges are weekly.
function weekStart(d = new Date()): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const diff = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x.toISOString().slice(0, 10);
}

interface EntryRow {
  id: string;
  challenge_id: string;
  user_id: string;
  experience_id: string;
  created_at: string;
}

interface VoteRow {
  entry_id: string;
  user_id: string;
}

async function loadEntries(db: ReturnType<typeof getServerClient>, challengeId: string, me: UserRow | null) {
  const { data } = await db.from('challenge_entries').select('*').eq('challenge_id', challengeId).order('created_at', { ascending: true });
  const entries = (data ?? []) as EntryRow[];
  const entryIds = entries.map((e) => e.id);
  let votes: VoteRow[] = [];
  if (entryIds.length > 0) {
    const { data: v } = await db.from('challenge_votes').select('entry_id,user_id').in('entry_id', entryIds);
    votes = (v ?? []) as VoteRow[];
  }
  const userIds = [...new Set(entries.map((e) => e.user_id))];
  const expIds = [...new Set(entries.map((e) => e.experience_id))];
  let users: Record<string, PublicAuthor> = {};
  let exps: Record<string, { id: string; title: string; country_code: string; cover_image_url: string | null }> = {};
  if (userIds.length > 0) {
    const { data: u } = await db.from('users').select('id,name,username,avatar_url').in('id', userIds);
    users = Object.fromEntries(((u ?? []) as UserRow[]).map((x) => [x.id, pub(x)]));
  }
  if (expIds.length > 0) {
    const { data: e } = await db.from('experiences').select('id,title,country_code,cover_image_url').in('id', expIds);
    exps = Object.fromEntries(
      ((e ?? []) as { id: string; title: string; country_code: string; cover_image_url: string | null }[]).map((x) => [x.id, x]),
    );
  }
  return entries.map((e) => {
    const ev = votes.filter((v) => v.entry_id === e.id);
    return {
      id: e.id,
      traveler: users[e.user_id] ?? null,
      experience: exps[e.experience_id] ?? null,
      votes: ev.length,
      my_voted: me ? ev.some((v) => v.user_id === me.id) : false,
      created_at: e.created_at,
    };
  });
}

// GET getchallenges — current weekly challenge + entries + votes + past winners.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'getchallenges';
    if (action !== 'getchallenges') return err('إجراء غير معروف');
    const db = getServerClient();
    const me = await getSessionUser();
    const ws = weekStart();
    const { data: all, error } = await db.from('challenges').select('*').order('week_start', { ascending: false });
    if (error) throw new Error(error.message);
    const challenges = (all ?? []) as ChallengeRow[];
    const currentRow = challenges.find((c) => c.week_start === ws && c.status === 'open') ?? null;
    let current: { challenge: ChallengeRow; entries: Awaited<ReturnType<typeof loadEntries>> } | null = null;
    if (currentRow) {
      current = { challenge: currentRow, entries: await loadEntries(db, currentRow.id, me) };
    }
    // Past winners: closed challenges (or older open ones), winner = most-voted entry.
    const past = [];
    for (const c of challenges.filter((x) => x.id !== currentRow?.id)) {
      const entries = await loadEntries(db, c.id, me);
      const winner = entries.length > 0 ? [...entries].sort((a, b) => b.votes - a.votes)[0] : null;
      past.push({ challenge: c, winner, winner_votes: winner ? winner.votes : 0 });
    }
    return Response.json({ ok: true, week_start: ws, current, past });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const db = getServerClient();

    if (action === 'enterchallenge') {
      const user = await requireUser();
      if (user.role !== 'traveler') return err('المشاركة في التحديات متاحة للمسافرين فقط', 403);
      const challenge_id = String(body.challenge_id ?? '');
      const experience_id = String(body.experience_id ?? '');
      if (!challenge_id || !experience_id) return err('حدّد التحدي والتجربة');
      const { data: ch } = await db.from('challenges').select('*').eq('id', challenge_id).maybeSingle();
      if (!ch) return err('التحدي غير موجود', 404);
      if ((ch as ChallengeRow).status !== 'open') return err('هذا التحدي مغلق');
      const { data: exp } = await db.from('experiences').select('id,author_id').eq('id', experience_id).maybeSingle();
      if (!exp) return err('التجربة غير موجودة', 404);
      if ((exp as { author_id: string }).author_id !== user.id) return err('يمكنك المشاركة بتجربة من تجاربك فقط', 403);
      const { data: existing } = await db
        .from('challenge_entries')
        .select('id')
        .eq('challenge_id', challenge_id)
        .eq('traveler_id', user.id)
        .maybeSingle();
      if (existing) return err('شاركت بالفعل في هذا التحدي بمشاركة واحدة');
      const { data, error } = await db
        .from('challenge_entries')
        .insert({ challenge_id, traveler_id: user.id, experience_id })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return Response.json({ ok: true, entry: data as EntryRow });
    }

    if (action === 'votechallengeentry') {
      const user = await requireUser();
      const entry_id = String(body.entry_id ?? '');
      if (!entry_id) return err('حدّد المشاركة');
      const { data: entry } = await db.from('challenge_entries').select('*').eq('id', entry_id).maybeSingle();
      if (!entry) return err('المشاركة غير موجودة', 404);
      const { data: existing } = await db
        .from('challenge_votes')
        .select('id')
        .eq('entry_id', entry_id)
        .eq('user_id', user.id)
        .maybeSingle();
      let voted: boolean;
      if (existing) {
        const { error } = await db.from('challenge_votes').delete().eq('user_id', user.id).eq('entry_id', entry_id);
        if (error) throw new Error(error.message);
        voted = false;
      } else {
        const { error } = await db.from('challenge_votes').insert({ entry_id, user_id: user.id, challenge_id: (entry as { challenge_id: string }).challenge_id });
        if (error) throw new Error(error.message);
        voted = true;
      }
      const { count } = await db.from('challenge_votes').select('id', { count: 'exact', head: true }).eq('entry_id', entry_id);
      return Response.json({ ok: true, voted, votes: count ?? 0 });
    }

    return err('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
