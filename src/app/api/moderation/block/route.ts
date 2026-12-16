import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { blocked_id?: string };
  if (!body.blocked_id || body.blocked_id === user.id) return Response.json({ ok: false, error: 'مستخدم غير صالح' }, { status: 400 });
  const db = getServerClient();
  const { error } = await db.from('user_blocks').upsert({ blocker_id: user.id, blocked_id: body.blocked_id });
  if (error) return Response.json({ ok: false, error: 'تعذّر الحظر حالياً' }, { status: 503 });
  // Blocking also removes follows both ways.
  await db.from('follows').delete().eq('follower_id', user.id).eq('following_id', body.blocked_id);
  await db.from('follows').delete().eq('follower_id', body.blocked_id).eq('following_id', user.id);
  return Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { blocked_id?: string };
  const db = getServerClient();
  await db.from('user_blocks').delete().eq('blocker_id', user.id).eq('blocked_id', body.blocked_id ?? '');
  return Response.json({ ok: true });
}
