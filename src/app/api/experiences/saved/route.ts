export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

// GET /api/experiences/saved — getsaved (signed-in user only)
export async function GET() {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data: saves, error } = await db.from('saves').select('experience_id,created_at').eq('user_id', me.id).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const ids = ((saves ?? []) as { experience_id: string }[]).map((s) => s.experience_id);
    if (ids.length === 0) return Response.json({ ok: true, experiences: [] });
    const { data: exps, error: expErr } = await db
      .from('experiences')
      .select('*, users:author_id(id,name,username,avatar_url)')
      .in('id', ids);
    if (expErr) throw new Error(expErr.message);
    const byId = new Map(((exps ?? []) as { id: string }[]).map((e) => [e.id, e]));
    const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
    return Response.json({ ok: true, experiences: ordered });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'getsaved failed' }, { status: 500 });
  }
}
