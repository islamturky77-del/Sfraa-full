export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { GuideBookingRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

async function notify(db: ReturnType<typeof getServerClient>, userId: string, kind: string, title: string, body: string, refId: string | null) {
  await db.from('notifications').insert({ user_id: userId, kind, title, body, ref_id: refId, is_read: false });
}

// POST {action: 'respondguidebooking' | 'cancelguidebooking' | 'completeguidebooking'}
// - respondguidebooking: guide accepts/declines a pending booking (body.decision: 'accept'|'decline')
// - cancelguidebooking: client cancels while pending/accepted
// - completeguidebooking: guide marks accepted booking completed -> pays total to guide
//   via earnings_ledger kind='guide' (TEST MODE) and notifies the client to rate.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? '');
    const db = getServerClient();
    const { data: row, error } = await db.from('guide_bookings').select('*').eq('id', params.id).maybeSingle();
    if (error) return bad(error.message, 500);
    if (!row) return bad('الحجز غير موجود', 404);
    const booking = row as GuideBookingRow;

    if (action === 'respondguidebooking') {
      if (booking.guide_id !== me.id) return bad('فقط المرشد يمكنه الرد على هذا الحجز', 403);
      if (booking.status !== 'pending') return bad('هذا الحجز لم يعد بانتظار الرد');
      const decision = String(body.decision ?? '').toLowerCase();
      const accepted = decision === 'accept' || decision === 'accepted';
      const declined = decision === 'decline' || decision === 'declined';
      if (!accepted && !declined) return bad('قرار غير صحيح: accept أو decline');
      const status = accepted ? 'accepted' : 'declined';
      const { data, error: uErr } = await db
        .from('guide_bookings')
        .update({ status })
        .eq('id', booking.id)
        .select('*')
        .single();
      if (uErr) return bad(uErr.message, 500);
      await notify(
        db,
        booking.client_id,
        'guide_booking',
        accepted ? 'تم قبول حجز الجولة' : 'تم رفض حجز الجولة',
        accepted
          ? `قبل المرشد جولتك ${booking.tour_type} يوم ${booking.tour_date}.`
          : `اعتذر المرشد عن جولتك ${booking.tour_type} يوم ${booking.tour_date}.`,
        booking.id,
      );
      return Response.json({ ok: true, booking: data });
    }

    if (action === 'cancelguidebooking') {
      if (booking.client_id !== me.id) return bad('فقط صاحب الحجز يمكنه إلغاءه', 403);
      if (booking.status !== 'pending' && booking.status !== 'accepted') return bad('لا يمكن إلغاء هذا الحجز في حالته الحالية');
      const { data, error: uErr } = await db
        .from('guide_bookings')
        .update({ status: 'cancelled' })
        .eq('id', booking.id)
        .select('*')
        .single();
      if (uErr) return bad(uErr.message, 500);
      await notify(db, booking.guide_id, 'guide_booking', 'تم إلغاء حجز جولة', `ألغى العميل جولة ${booking.tour_type} يوم ${booking.tour_date}.`, booking.id);
      return Response.json({ ok: true, booking: data });
    }

    if (action === 'completeguidebooking') {
      if (booking.guide_id !== me.id) return bad('فقط المرشد يمكنه تأكيد إتمام الجولة', 403);
      if (booking.status !== 'accepted') return bad('لا يمكن إتمام حجز لم يتم قبوله بعد');
      const { data, error: uErr } = await db
        .from('guide_bookings')
        .update({ status: 'completed' })
        .eq('id', booking.id)
        .select('*')
        .single();
      if (uErr) return bad(uErr.message, 500);
      // TEST MODE: pay the fixed total to the guide via the earnings ledger (no real money).
      const { error: lErr } = await db.from('earnings_ledger').insert({
        user_id: booking.guide_id,
        kind: 'guide',
        amount_cents: booking.total_cents,
        ref_id: booking.id,
      });
      if (lErr) return bad(`تم إتمام الجولة لكن فشل تسجيل الأرباح (وضع تجريبي): ${lErr.message}`, 500);
      await notify(
        db,
        booking.client_id,
        'guide_booking',
        'اكتملت جولتك — قيّم مرشدك',
        `اكتملت جولة ${booking.tour_type} يوم ${booking.tour_date}. قيّم تجربتك مع المرشد من 1 إلى 5.`,
        booking.id,
      );
      return Response.json({ ok: true, booking: data, note: 'وضع تجريبي: تم تسجيل الإجمالي في سجل الأرباح، لا يوجد دفع حقيقي.' });
    }

    return bad('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
