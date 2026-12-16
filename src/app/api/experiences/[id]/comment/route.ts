export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { notifyUser } from '@/lib/notifications';

// POST /api/experiences/[id]/comment — addcomment (incl. parentCommentId replies).
// Notifies the experience author (and the parent comment author on a reply).
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = (await req.json().catch(() => null)) as { body?: unknown; parentCommentId?: unknown; parent_id?: unknown } | null;
    const text = String(body?.body ?? '').trim();
    if (!text) return Response.json({ ok: false, error: 'اكتب تعليقاً أولاً' }, { status: 400 });
    if (text.length > 2000) return Response.json({ ok: false, error: 'التعليق طويل جداً' }, { status: 400 });
    const parentId = body?.parentCommentId ?? body?.parent_id;
    const parent = parentId ? String(parentId) : null;

    const db = getServerClient();
    const { data: exp } = await db.from('experiences').select('id,author_id,title').eq('id', params.id).maybeSingle();
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });
    let parentAuthor: string | null = null;
    if (parent) {
      const { data: parentRow } = await db.from('comments').select('id,experience_id,author_id').eq('id', parent).eq('experience_id', params.id).maybeSingle();
      if (!parentRow) return Response.json({ ok: false, error: 'التعليق الأصلي غير موجود' }, { status: 400 });
      parentAuthor = (parentRow as { author_id: string }).author_id;
    }
    const { data: comment, error } = await db
      .from('comments')
      .insert({ experience_id: params.id, author_id: me.id, parent_id: parent, body: text })
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Best-effort notifications (notifyUser never throws, e.g. if the
    // notifications table is not in the live DB yet) — a comment must
    // succeed regardless of notification delivery.
    const expTitle = (exp as { title?: string }).title;
    if (exp.author_id !== me.id) {
      await notifyUser(db, {
        userId: exp.author_id,
        kind: 'comment',
        title: 'تعليق جديد على تجربتك',
        body: `${me.name} علّق على «${expTitle ?? 'تجربتك'}»: ${text.slice(0, 120)}`,
        refId: params.id,
      });
    }
    if (parentAuthor && parentAuthor !== me.id && parentAuthor !== exp.author_id) {
      await notifyUser(db, {
        userId: parentAuthor,
        kind: 'comment_reply',
        title: 'رد جديد على تعليقك',
        body: `${me.name}: ${text.slice(0, 120)}`,
        refId: params.id,
      });
    }
    return Response.json({ ok: true, comment: { ...comment, author: { id: me.id, name: me.name, username: me.username, avatar_url: me.avatar_url } } });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'addcomment failed' }, { status: 500 });
  }
}
