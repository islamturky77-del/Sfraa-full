import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import { cookies } from 'next/headers';
import { audioUrlForPhrase } from '@/lib/phraseAudio';
import type { PhraseRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Guest votes: phrase_votes.user_id references users, so a signed-out
// visitor's votes are tracked in an httpOnly cookie (phrase ids) and the
// public counter is adjusted server-side. One toggle per phrase per
// device; signing in switches to the durable phrase_votes table.
const GUEST_VOTES_COOKIE = 'sfraa_phrase_votes';

function guestVotes(): Set<string> {
  try {
    const raw = cookies().get(GUEST_VOTES_COOKIE)?.value;
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

interface PhraseVoteRow {
  phrase_id: string;
  user_id: string;
}

// GET getphrases — languages with counts + phrases filtered by language/category, sorted by votes, caller's vote.
export async function GET(req: NextRequest) {
  try {
    const params = new URL(req.url).searchParams;
    const action = params.get('action') || 'getphrases';
    if (action !== 'getphrases') return err('إجراء غير معروف');
    const language = params.get('language') || '';
    const category = params.get('category') || '';
    const db = getServerClient();
    const me = await getSessionUser();
    const { data, error } = await db.from('phrases').select('*').order('votes', { ascending: false }).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const all = (data ?? []) as PhraseRow[];
    const langCounts = new Map<string, number>();
    for (const p of all) langCounts.set(p.language, (langCounts.get(p.language) ?? 0) + 1);
    const languages = [...langCounts.entries()]
      .map(([lang, count]) => ({ language: lang, count }))
      .sort((a, b) => b.count - a.count);
    const categories = [...new Set(all.map((p) => p.category).filter((c): c is string => Boolean(c)))].sort();
    let filtered = all;
    if (language) filtered = filtered.filter((p) => p.language === language);
    if (category) filtered = filtered.filter((p) => p.category === category);
    let myVotes = new Set<string>();
    if (!me) myVotes = guestVotes();
    if (me && filtered.length > 0) {
      const { data: v } = await db.from('phrase_votes').select('phrase_id').eq('user_id', me.id).in('phrase_id', filtered.map((p) => p.id));
      myVotes = new Set(((v ?? []) as PhraseVoteRow[]).map((x) => x.phrase_id));
    }
    return Response.json({
      ok: true,
      languages,
      categories,
      phrases: filtered.map((p) => ({
        ...p,
        // Natural-voice recording URL (null for user-added phrases with no
        // recording — the client then uses the labelled device-voice fallback).
        audio_url: audioUrlForPhrase(p.language, p.phrase),
        my_voted: myVotes.has(p.id),
      })),
      filter: { language, category },
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const db = getServerClient();

    if (action === 'addphrase') {
      const user = await requireUser();
      const phrase = String(body.phrase ?? '').trim();
      const language = String(body.language ?? '').trim();
      const pronunciation_ar = String(body.pronunciation_ar ?? '').trim() || null;
      const meaning_ar = String(body.meaning_ar ?? '').trim() || null;
      const meaning_en = String(body.meaning_en ?? '').trim() || null;
      const category = String(body.category ?? '').trim() || null;
      if (!phrase) return err('اكتب العبارة');
      if (!language) return err('حدّد اللغة');
      if (!meaning_ar && !meaning_en) return err('اكتب معنى العبارة بالعربية أو الإنجليزية');
      const { data, error } = await db
        .from('phrases')
        .insert({ language, phrase, pronunciation_ar, meaning_ar, meaning_en, category, author_id: user.id, votes: 0, is_builtin: false })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return Response.json({ ok: true, phrase: data as PhraseRow });
    }

    if (action === 'votephrase') {
      const phrase_id = String(body.phrase_id ?? '');
      if (!phrase_id) return err('حدّد العبارة');
      const { data: phrase } = await db.from('phrases').select('*').eq('id', phrase_id).maybeSingle();
      if (!phrase) return err('العبارة غير موجودة', 404);
      const p = phrase as PhraseRow;
      const user = await getSessionUser();
      let voted: boolean;
      if (user) {
        const { data: existing } = await db.from('phrase_votes').select('phrase_id').eq('phrase_id', phrase_id).eq('user_id', user.id).maybeSingle();
        if (existing) {
          const { error } = await db.from('phrase_votes').delete().eq('phrase_id', phrase_id).eq('user_id', user.id);
          if (error) throw new Error(error.message);
          voted = false;
        } else {
          const { error } = await db.from('phrase_votes').insert({ phrase_id, user_id: user.id });
          if (error) throw new Error(error.message);
          voted = true;
        }
      } else {
        const mine = guestVotes();
        voted = !mine.has(phrase_id);
        if (voted) mine.add(phrase_id);
        else mine.delete(phrase_id);
        cookies().set(GUEST_VOTES_COOKIE, JSON.stringify([...mine].slice(-500)), {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 365 * 24 * 60 * 60,
        });
      }
      // Recompute from the vote rows when possible so the counter can
      // never drift from reality for signed-in votes; guest toggles
      // adjust by one.
      let votes: number;
      if (user) {
        const { count } = await db.from('phrase_votes').select('phrase_id', { count: 'exact', head: true }).eq('phrase_id', phrase_id);
        const guestBase = Math.max(0, (p.votes || 0) - ((count ?? 0) + (voted ? -1 : 1)));
        votes = Math.max(0, guestBase + (count ?? 0));
      } else {
        votes = Math.max(0, (p.votes || 0) + (voted ? 1 : -1));
      }
      const { error: updErr } = await db.from('phrases').update({ votes }).eq('id', phrase_id);
      if (updErr) throw new Error(updErr.message);
      return Response.json({ ok: true, voted, votes });
    }

    return err('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
