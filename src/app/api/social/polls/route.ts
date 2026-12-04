import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import type { PollRow, UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PublicAuthor = { id: string; name: string; username: string; avatar_url: string | null };

function pub(u: UserRow): PublicAuthor {
  return { id: u.id, name: u.name, username: u.username, avatar_url: u.avatar_url };
}

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

interface PollVoteRow {
  poll_id: string;
  user_id: string;
  option_index: number;
}

async function notifyFollowers(db: ReturnType<typeof getServerClient>, author: UserRow, kind: string, title: string, body: string, refId: string) {
  const { data } = await db.from('follows').select('follower_id').eq('following_id', author.id);
  const ids = ((data ?? []) as { follower_id: string }[]).map((r) => r.follower_id);
  if (ids.length === 0) return;
  const rows = ids.map((uid) => ({ user_id: uid, kind, title, body, ref_id: refId, is_read: false }));
  await db.from('notifications').insert(rows);
}

async function notifyUsers(db: ReturnType<typeof getServerClient>, userIds: string[], kind: string, title: string, body: string, refId: string) {
  const uniq = [...new Set(userIds)];
  if (uniq.length === 0) return;
  const rows = uniq.map((uid) => ({ user_id: uid, kind, title, body, ref_id: refId, is_read: false }));
  await db.from('notifications').insert(rows);
}

async function loadPolls(db: ReturnType<typeof getServerClient>, me: UserRow | null) {
  const { data, error } = await db.from('polls').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  const polls = (data ?? []) as PollRow[];
  // Open first, then closed (stable within each group by newest first).
  polls.sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1));
  const ids = polls.map((p) => p.id);
  let votes: PollVoteRow[] = [];
  if (ids.length > 0) {
    const { data: v } = await db.from('poll_votes').select('poll_id,user_id,option_index').in('poll_id', ids);
    votes = (v ?? []) as PollVoteRow[];
  }
  const authorIds = [...new Set(polls.map((p) => p.author_id))];
  let authors: Record<string, PublicAuthor> = {};
  if (authorIds.length > 0) {
    const { data: users } = await db.from('users').select('id,name,username,avatar_url').in('id', authorIds);
    authors = Object.fromEntries(((users ?? []) as UserRow[]).map((u) => [u.id, pub(u)]));
  }
  return polls.map((p) => {
    const pv = votes.filter((v) => v.poll_id === p.id);
    const counts = p.options.map((_, i) => pv.filter((v) => v.option_index === i).length);
    const my = me ? pv.find((v) => v.user_id === me.id) : undefined;
    const winning = p.status === 'closed' && p.winning_option !== null ? p.options[p.winning_option] ?? null : null;
    return {
      id: p.id,
      author: authors[p.author_id] ?? null,
      question: p.question,
      question_type: p.question_type,
      options: p.options.map((text, index) => ({ index, text, votes: counts[index] ?? 0 })),
      status: p.status,
      winning_option: p.winning_option,
      winning_text: winning,
      linked_experience_id: p.linked_experience_id,
      total_votes: pv.length,
      my_vote: my ? my.option_index : null,
      created_at: p.created_at,
    };
  });
}

// GET gettrippolls — open first then closed, with options + live counts + caller's vote + winning decision.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'gettrippolls';
    if (action !== 'gettrippolls') return err('إجراء غير معروف');
    const db = getServerClient();
    const me = await getSessionUser();
    const polls = await loadPolls(db, me);
    return Response.json({ ok: true, polls });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const db = getServerClient();

    if (action === 'createtrippoll') {
      const user = await requireUser();
      if (user.role !== 'traveler') return err('إنشاء التصويتات متاح للمسافرين فقط', 403);
      const question = String(body.question ?? '').trim();
      const rawOptions = Array.isArray(body.options) ? body.options : [];
      const options = rawOptions.map((o) => String(o).trim()).filter(Boolean);
      if (!question) return err('اكتب سؤال التصويت');
      if (options.length < 2 || options.length > 4) return err('التصويت يحتاج من خيارين إلى 4 خيارات');
      const { data, error } = await db
        .from('polls')
        .insert({ author_id: user.id, question, question_type: String(body.question_type ?? 'trip') || 'trip', options, status: 'open' })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      const poll = data as PollRow;
      await notifyFollowers(db, user, 'poll', 'تصويت جديد من ' + user.name, question, poll.id);
      return Response.json({ ok: true, poll });
    }

    if (action === 'votetrippoll') {
      const user = await requireUser();
      const poll_id = String(body.poll_id ?? '');
      const option_index = Number(body.option_index);
      if (!poll_id || !Number.isInteger(option_index)) return err('حدّد التصويت والخيار');
      const { data: poll } = await db.from('polls').select('*').eq('id', poll_id).maybeSingle();
      if (!poll) return err('التصويت غير موجود', 404);
      const p = poll as PollRow;
      if (p.status !== 'open') return err('هذا التصويت مغلق', 400);
      if (option_index < 0 || option_index >= p.options.length) return err('خيار غير صالح');
      const { data: existing } = await db
        .from('poll_votes')
        .select('id')
        .eq('poll_id', poll_id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (existing) {
        const { error } = await db.from('poll_votes').update({ option_index }).eq('id', (existing as { id: string }).id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await db.from('poll_votes').insert({ poll_id, user_id: user.id, option_index });
        if (error) throw new Error(error.message);
      }
      const polls = await loadPolls(db, user);
      const updated = polls.find((x) => x.id === poll_id);
      return Response.json({ ok: true, my_vote: option_index, poll: updated ?? null });
    }

    if (action === 'closetrippoll') {
      const user = await requireUser();
      const poll_id = String(body.poll_id ?? '');
      const { data: poll } = await db.from('polls').select('*').eq('id', poll_id).maybeSingle();
      if (!poll) return err('التصويت غير موجود', 404);
      const p = poll as PollRow;
      if (p.author_id !== user.id) return err('فقط صاحب التصويت يمكنه إغلاقه', 403);
      if (p.status === 'closed') return err('التصويت مغلق بالفعل');
      const { data: v } = await db.from('poll_votes').select('user_id,option_index').eq('poll_id', poll_id);
      const votes = (v ?? []) as PollVoteRow[];
      const counts = p.options.map((_, i) => votes.filter((x) => x.option_index === i).length);
      let winning = 0;
      for (let i = 1; i < counts.length; i++) if ((counts[i] ?? 0) > (counts[winning] ?? 0)) winning = i;
      const { data: updated, error } = await db
        .from('polls')
        .update({ status: 'closed', winning_option: winning })
        .eq('id', poll_id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      const winningText = p.options[winning] ?? '';
      await notifyUsers(
        db,
        votes.map((x) => x.user_id),
        'poll_result',
        'نتيجة التصويت: ' + p.question,
        'الخيار الفائز: ' + winningText,
        poll_id,
      );
      return Response.json({ ok: true, poll: updated as PollRow, winning_option: winning, winning_text: winningText });
    }

    if (action === 'linkpollexperience') {
      const user = await requireUser();
      const poll_id = String(body.poll_id ?? '');
      const experience_id = String(body.experience_id ?? '');
      if (!poll_id || !experience_id) return err('حدّد التصويت والتجربة');
      const { data: poll } = await db.from('polls').select('*').eq('id', poll_id).maybeSingle();
      if (!poll) return err('التصويت غير موجود', 404);
      const p = poll as PollRow;
      if (p.author_id !== user.id) return err('فقط صاحب التصويت يمكنه ربط تجربة به', 403);
      if (p.status !== 'closed') return err('اربط التجربة بعد إغلاق التصويت');
      const { data: exp } = await db.from('experiences').select('id,author_id,title').eq('id', experience_id).maybeSingle();
      if (!exp) return err('التجربة غير موجودة', 404);
      if ((exp as { author_id: string }).author_id !== user.id) return err('يمكنك ربط تجربة من تجاربك فقط', 403);
      const { data: updated, error } = await db
        .from('polls')
        .update({ linked_experience_id: experience_id })
        .eq('id', poll_id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      const { data: v } = await db.from('poll_votes').select('user_id').eq('poll_id', poll_id);
      await notifyUsers(
        db,
        ((v ?? []) as { user_id: string }[]).map((x) => x.user_id),
        'poll_linked',
        'تجربة جديدة من نتيجة التصويت',
        'نشر ' + user.name + ' تجربة «' + String((exp as { title: string }).title) + '» بناءً على تصويتكم',
        experience_id,
      );
      return Response.json({ ok: true, poll: updated as PollRow });
    }

    return err('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
