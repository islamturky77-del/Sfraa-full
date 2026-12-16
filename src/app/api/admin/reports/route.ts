import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
async function admin() { const u = await getSessionUser(); return u?.is_admin ? u : null; }
export async function GET() {
  if (!(await admin())) return Response.json({ ok: false, error: 'للمشرفين فقط' }, { status: 403 });
  const db = getServerClient();
  const { data, error } = await db.from('content_reports').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 503 });
  return Response.json({ ok: true, reports: data ?? [] });
}
export async function PATCH(req: Request) {
  if (!(await admin())) return Response.json({ ok: false, error: 'للمشرفين فقط' }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { id?: string; status?: string; delete_target?: boolean };
  const db = getServerClient();
  if (body.delete_target && body.id) {
    const { data: rep } = await db.from('content_reports').select('*').eq('id', body.id).maybeSingle();
    if (rep?.target_type === 'experience') await db.from('experiences').delete().eq('id', rep.target_id);
    if (rep?.target_type === 'comment') await db.from('comments').delete().eq('id', rep.target_id);
    if (rep?.target_type === 'story') await db.from('stories').delete().eq('id', rep.target_id);
  }
  const { error } = await db.from('content_reports').update({ status: body.status ?? 'reviewed' }).eq('id', body.id ?? '');
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
