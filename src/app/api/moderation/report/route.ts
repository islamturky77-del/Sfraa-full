import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const TYPES = ['experience', 'comment', 'story', 'user', 'scam', 'culture', 'culture_upload', 'reel'];
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { target_type?: string; target_id?: string; reason?: string; details?: string };
  if (!TYPES.includes(String(body.target_type)) || !body.target_id || !body.reason) {
    return Response.json({ ok: false, error: 'بيانات البلاغ ناقصة' }, { status: 400 });
  }
  const db = getServerClient();
  const { error } = await db.from('content_reports').insert({
    reporter_id: user.id, target_type: body.target_type, target_id: String(body.target_id),
    reason: String(body.reason).slice(0, 200), details: body.details?.slice(0, 1000) || null,
  });
  if (error) return Response.json({ ok: false, error: 'تعذّر إرسال البلاغ حالياً' }, { status: 503 });
  return Response.json({ ok: true });
}
