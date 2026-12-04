export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { ConsultationRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

async function loadConsultation(db: ReturnType<typeof getServerClient>, id: string, meId: string) {
  const { data, error } = await db.from('consultations').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const c = data as ConsultationRow;
  if (c.client_id !== meId && c.traveler_id !== meId) return 'forbidden';
  return c;
}

// GET getconsultation — messages, participants only.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const c = await loadConsultation(db, params.id, me.id);
    if (c === null) return bad('الاستشارة غير موجودة', 404);
    if (c === 'forbidden') return bad('هذه الاستشارة ليست لك', 403);
    const consultation = c as ConsultationRow;
    const now = new Date().toISOString();
    const isActive = consultation.status === 'active' && consultation.expires_at > now;
    if (consultation.status === 'active' && !isActive) {
      await db.from('consultations').update({ status: 'expired' }).eq('id', consultation.id);
    }
    const otherId = consultation.client_id === me.id ? consultation.traveler_id : consultation.client_id;
    const { data: other } = await db.from('users').select('id, name, username, avatar_url').eq('id', otherId).maybeSingle();
    const { data: messages, error: mErr } = await db
      .from('consult_messages')
      .select('*')
      .eq('consultation_id', consultation.id)
      .order('created_at', { ascending: true });
    if (mErr) return bad(mErr.message, 500);
    return Response.json({
      ok: true,
      consultation: { ...consultation, status: isActive ? 'active' : 'expired', is_active: isActive },
      other: other ?? null,
      role: consultation.client_id === me.id ? 'client' : 'traveler',
      messages: messages ?? [],
    });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST sendconsultmessage — only while active and not expired; notifies the other participant.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const text = String(body.body ?? body.message ?? '').trim();
    if (!text) return bad('اكتب رسالتك أولًا');
    if (text.length > 2000) return bad('الرسالة طويلة جدًا (2000 حرف كحد أقصى)');

    const db = getServerClient();
    const c = await loadConsultation(db, params.id, me.id);
    if (c === null) return bad('الاستشارة غير موجودة', 404);
    if (c === 'forbidden') return bad('هذه الاستشارة ليست لك', 403);
    const consultation = c as ConsultationRow;
    const now = new Date().toISOString();
    if (consultation.status !== 'active' || consultation.expires_at <= now) {
      return bad('انتهت صلاحية هذه الاستشارة — احجز استشارة جديدة', 403);
    }
    const { data, error } = await db
      .from('consult_messages')
      .insert({ consultation_id: consultation.id, sender_id: me.id, body: text })
      .select('*')
      .single();
    if (error) return bad(error.message, 500);
    const otherId = consultation.client_id === me.id ? consultation.traveler_id : consultation.client_id;
    await db.from('notifications').insert({
      user_id: otherId,
      kind: 'consult_message',
      title: 'رسالة استشارة جديدة',
      body: `${me.name}: ${text.slice(0, 120)}`,
      ref_id: consultation.id,
      is_read: false,
    });
    return Response.json({ ok: true, message: data });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
