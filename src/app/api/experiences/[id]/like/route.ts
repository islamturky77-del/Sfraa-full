export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

// POST /api/experiences/[id]/like — togglelike. Notifies the author on like.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data: exp, error: expErr } = await db.from('experiences').select('id,author_id,likes_count,title').eq('id', params.id).maybeSingle();
    if (expErr) throw new Error(expErr.message);
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });

    const { data: existing } = await db.from('likes').select('experience_id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle();
    let liked: boolean;
    if (existing) {
      await db.from('likes').delete().eq('user_id', me.id).eq('experience_id', params.id);
      liked = false;
    } else {
      const { error } = await db.from('likes').insert({ user_id: me.id, experience_id: params.id });
      if (error) throw new Error(error.message);
      liked = true;
      if (exp.author_id !== me.id) {
        await db.from('notifications').insert({
          user_id: exp.author_id,
          kind: 'like',
          title: 'إعجاب جديد بتجربتك',
          body: `${me.name} أعجب بتجربتك «${exp.title}»`,
          ref_id: params.id,
        });
      }
    }
    const { count } = await db.from('likes').select('experience_id', { count: 'exact', head: true }).eq('experience_id', params.id);
    const likesCount = count ?? Math.max(0, (exp.likes_count ?? 0) + (liked ? 1 : -1));
    await db.from('experiences').update({ likes_count: likesCount }).eq('id', params.id);
    return Response.json({ ok: true, liked, likes_count: likesCount });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'togglelike failed' }, { status: 500 });
  }
}
