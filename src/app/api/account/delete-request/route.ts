import { getServerClient } from '@/lib/supabase';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Public web deletion request (Google Play requirement). Stored in
// deletion_requests; owner verifies email ownership, then deletes.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; reason?: string };
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ ok: false, error: 'بريد إلكتروني غير صالح' }, { status: 400 });
  }
  const db = getServerClient();
  const { error } = await db.from('deletion_requests').insert({ email, reason: body.reason?.slice(0, 500) || null });
  if (error) return Response.json({ ok: false, error: 'تعذّر تسجيل الطلب حالياً' }, { status: 503 });
  return Response.json({ ok: true });
}
