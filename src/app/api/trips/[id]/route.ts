export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { GroupTripRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

interface GroupBookingRow {
  id: string;
  trip_id: string;
  user_id: string;
  seats: number;
  total_cents: number;
  status: 'active' | 'cancelled';
  created_at: string;
}

// POST {action: 'bookgrouptrip'} — seats, total fixed at booking; fails if not open
// or not enough seats; seats_taken += seats; TEST MODE ledger entry.
// POST {action: 'cancelgrouptripbooking', booking_id} — full TEST MODE refund ledger
// entry and seats freed.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? '');
    const db = getServerClient();
    const { data: tripRow, error: tErr } = await db.from('group_trips').select('*').eq('id', params.id).maybeSingle();
    if (tErr) return bad(tErr.message, 500);
    if (!tripRow) return bad('الرحلة غير موجودة', 404);
    const trip = tripRow as GroupTripRow;

    if (action === 'bookgrouptrip') {
      const seats = Number(body.seats ?? 1);
      if (!Number.isInteger(seats) || seats < 1) return bad('عدد المقاعد يجب أن يكون 1 على الأقل');
      if (trip.status !== 'open') return bad('هذه الرحلة مغلقة للحجز');
      const remaining = trip.seats_total - trip.seats_taken;
      if (seats > remaining) return bad(`لا توجد مقاعد كافية — المتبقي ${remaining} فقط`);
      const totalCents = trip.price_cents * seats;
      const { data: booking, error: bErr } = await db
        .from('group_bookings')
        .insert({ trip_id: trip.id, user_id: me.id, seats, total_cents: totalCents, status: 'confirmed' })
        .select('*')
        .single();
      if (bErr) return bad(bErr.message, 500);
      const { error: uErr } = await db
        .from('group_trips')
        .update({ seats_taken: trip.seats_taken + seats })
        .eq('id', trip.id)
        .eq('seats_taken', trip.seats_taken);
      if (uErr) return bad(uErr.message, 500);
      // TEST MODE: record the payment in the ledger (no real money moves).
      await db.from('earnings_ledger').insert({
        user_id: me.id,
        kind: 'group_trip',
        amount_cents: totalCents,
        ref_id: (booking as GroupBookingRow).id,
      });
      return Response.json({
        ok: true,
        booking,
        remaining_seats: remaining - seats,
        note: 'وضع تجريبي: تم تسجيل المبلغ في سجل الأرباح، لا يوجد دفع حقيقي.',
      });
    }

    if (action === 'cancelgrouptripbooking') {
      const bookingId = String(body.booking_id ?? '').trim();
      if (!bookingId) return bad('حدد الحجز المراد إلغاؤه');
      const { data: bRow, error: bErr } = await db
        .from('group_bookings')
        .select('*')
        .eq('id', bookingId)
        .eq('trip_id', trip.id)
        .maybeSingle();
      if (bErr) return bad(bErr.message, 500);
      if (!bRow) return bad('الحجز غير موجود', 404);
      const booking = bRow as GroupBookingRow;
      if (booking.user_id !== me.id) return bad('هذا الحجز ليس لك', 403);
      if (booking.status !== 'active') return bad('هذا الحجز ملغى بالفعل');
      const { error: uErr } = await db.from('group_bookings').update({ status: 'cancelled' }).eq('id', booking.id);
      if (uErr) return bad(uErr.message, 500);
      const { data: fresh } = await db.from('group_trips').select('seats_taken').eq('id', trip.id).maybeSingle();
      const taken = (fresh as { seats_taken: number } | null)?.seats_taken ?? trip.seats_taken;
      await db.from('group_trips').update({ seats_taken: Math.max(0, taken - booking.seats) }).eq('id', trip.id);
      // TEST MODE: full refund recorded in the ledger (no real money moves).
      await db.from('earnings_ledger').insert({
        user_id: me.id,
        kind: 'group_trip_refund',
        amount_cents: booking.total_cents,
        ref_id: booking.id,
      });
      return Response.json({ ok: true, booking: { ...booking, status: 'cancelled' }, note: 'تم الإلغاء واسترداد كامل المبلغ (وضع تجريبي).' });
    }

    return bad('إجراء غير معروف');
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// DELETE deletegrouptrip — admin only, only when the trip has no bookings at all.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    if (!me.is_admin) return bad('هذه الصلاحية للمشرف فقط', 403);
    const db = getServerClient();
    const { data: trip, error: tErr } = await db.from('group_trips').select('id').eq('id', params.id).maybeSingle();
    if (tErr) return bad(tErr.message, 500);
    if (!trip) return bad('الرحلة غير موجودة', 404);
    const { data: bookings, error: bErr } = await db.from('group_bookings').select('id').eq('trip_id', params.id).limit(1);
    if (bErr) return bad(bErr.message, 500);
    if ((bookings ?? []).length > 0) return bad('لا يمكن حذف رحلة بها حجوزات');
    const { error } = await db.from('group_trips').delete().eq('id', params.id);
    if (error) return bad(error.message, 500);
    return Response.json({ ok: true, deleted: true });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
