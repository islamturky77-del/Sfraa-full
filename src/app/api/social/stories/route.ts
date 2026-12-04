import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { StoryRow, UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PublicAuthor = { id: string; name: string; username: string; avatar_url: string | null };

function pub(u: UserRow): PublicAuthor {
  return { id: u.id, name: u.name, username: u.username, avatar_url: u.avatar_url };
}

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

// GET getstories — active (24h) stories grouped by traveler.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'getstories';
    if (action !== 'getstories') return err('إجراء غير معروف');
    const db = getServerClient();
    const now = new Date().toISOString();
    const { data, error } = await db
      .from('stories')
      .select('*')
      .gt('expires_at', now)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as StoryRow[];
    const authorIds = [...new Set(rows.map((s) => s.author_id))];
    let authors: Record<string, PublicAuthor> = {};
    if (authorIds.length > 0) {
      const { data: users } = await db.from('users').select('id,name,username,avatar_url').in('id', authorIds);
      authors = Object.fromEntries(((users ?? []) as UserRow[]).map((u) => [u.id, pub(u)]));
    }
    const groupsMap = new Map<string, { author: PublicAuthor; stories: StoryRow[] }>();
    for (const s of rows) {
      const author = authors[s.author_id];
      if (!author) continue;
      const g = groupsMap.get(s.author_id) ?? { author, stories: [] };
      g.stories.push(s);
      groupsMap.set(s.author_id, g);
    }
    // Groups ordered by their newest story first (rows already newest-first).
    return Response.json({ ok: true, groups: [...groupsMap.values()] });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST createstory (traveler only) / DELETE deletestory (own story).
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? 'createstory');
    const db = getServerClient();
    if (action === 'createstory') {
      const user = await requireUser();
      if (user.role !== 'traveler') return err('نشر القصص متاح للمسافرين فقط', 403);
      const photo_url = String(body.photo_url ?? '').trim();
      const caption = String(body.caption ?? '').trim() || null;
      const country_code = body.country_code ? String(body.country_code).toUpperCase().slice(0, 2) : null;
      if (!photo_url) return err('أضف صورة للقصة');
      const expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await db
        .from('stories')
        .insert({ author_id: user.id, caption, photo_url, country_code, expires_at })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return Response.json({ ok: true, story: data as StoryRow });
    }
    return err('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const user = await requireUser();
    const id = String(body.id ?? '');
    if (!id) return err('حدّد القصة');
    const db = getServerClient();
    const { data, error } = await db.from('stories').delete().eq('id', id).eq('author_id', user.id).select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return err('القصة غير موجودة أو ليست قصتك', 404);
    return Response.json({ ok: true, deleted: true });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
