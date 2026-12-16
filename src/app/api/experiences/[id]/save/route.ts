export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

// POST /api/experiences/[id]/save — togglesave
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data: exp } = await db.from('experiences').select('id').eq('id', params.id).maybeSingle();
    if (!exp) return Response.json({ ok: false, error: 'التجربة غير موجودة' }, { status: 404 });
    const { data: existing } = await db.from('saves').select('experience_id').eq('user_id', me.id).eq('experience_id', params.id).maybeSingle();
    let saved: boolean;
    if (existing) {
      await db.from('saves').delete().eq('user_id', me.id).eq('experience_id', params.id);
      saved = false;
    } else {
      const { error } = await db.from('saves').insert({ user_id: me.id, experience_id: params.id });
      if (error) throw new Error(error.message);
      saved = true;
    }
    return Response.json({ ok: true, saved });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'togglesave failed' }, { status: 500 });
  }
}
