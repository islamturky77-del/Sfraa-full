import { getServerClient } from '@/lib/supabase';
import { clearSessionCookie, getSessionUser, verifyPassword } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// In-app account deletion (Apple + Google requirement). Requires the
// account password; deleting the users row cascades to experiences,
// comments, stories, likes, saves, follows, sessions, plans, etc.
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { password?: string; confirm?: boolean };
  if (!body.confirm) return Response.json({ ok: false, error: 'لازم تأكد الحذف النهائي' }, { status: 400 });
  if (!body.password || !verifyPassword(body.password, user.password_hash)) {
    return Response.json({ ok: false, error: 'كلمة المرور غير صحيحة' }, { status: 401 });
  }
  const db = getServerClient();
  await db.from('sessions').delete().eq('user_id', user.id);
  const { error } = await db.from('users').delete().eq('id', user.id);
  if (error) return Response.json({ ok: false, error: 'تعذّر حذف الحساب، تواصل مع الدعم' }, { status: 500 });
  clearSessionCookie();
  return Response.json({ ok: true });
}
