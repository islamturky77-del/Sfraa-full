export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { notifyUser } from '@/lib/notifications';

// Actions on an open group trip: request / cancel_request / leave
// (member side), accept / reject / close / cancel_trip (organizer side).

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? '');
    const db = getServerClient();

    const { data: trip } = await db.from('group_trips').select('*').eq('id', params.id).maybeSingle();
    if (!trip) return bad('الرحلة غير موجودة', 404);
    const program = (trip.program ?? {}) as { kind?: string; organizer_id?: string; cancelled?: boolean };
    if (program.kind !== 'open') return bad('الرحلة غير موجودة', 404);
    const isOrganizer = program.organizer_id === me.id;

    const { data: myBooking } = await db
      .from('group_bookings')
      .select('*')
      .eq('trip_id', params.id)
      .eq('user_id', me.id)
      .maybeSingle();

    const recount = async () => {
      const { count } = await db
        .from('group_bookings')
        .select('id', { count: 'exact', head: true })
        .eq('trip_id', params.id)
        .eq('status', 'confirmed');
      await db.from('group_trips').update({ seats_taken: 1 + (count ?? 0) }).eq('id', params.id);
    };

    switch (action) {
      case 'request': {
        if (isOrganizer) return bad('أنت منظم الرحلة');
        if (trip.status !== 'open' || program.cancelled) return bad('الرحلة مغلقة');
        if (trip.seats_taken >= trip.seats_total) return bad('اكتملت الأماكن');
        if (myBooking?.status === 'pending') return bad('طلبك قيد المراجعة بالفعل');
        if (myBooking?.status === 'confirmed') return bad('أنت مقبول في الرحلة بالفعل');
        if (myBooking) {
          const { error } = await db.from('group_bookings').update({ status: 'pending' }).eq('id', myBooking.id);
          if (error) return bad(error.message, 500);
        } else {
          const { error } = await db.from('group_bookings').insert({
            trip_id: params.id, user_id: me.id, seats: 1, total_cents: trip.price_cents, status: 'pending',
          });
          if (error) return bad(error.message, 500);
        }
        if (program.organizer_id) {
          await notifyUser(db, {
            userId: program.organizer_id,
            kind: 'group_trip_request',
            title: `طلب انضمام جديد لرحلتك «${trip.title}»`,
            body: `${me.name} عايز ينضم لرحلة ${trip.destination}`,
            refId: params.id,
          });
        }
        return Response.json({ ok: true, my_status: 'pending' });
      }
      case 'cancel_request':
      case 'leave': {
        if (!myBooking || myBooking.status === 'cancelled') return bad('لا يوجد طلب أو عضوية لإلغائها');
        const wasConfirmed = myBooking.status === 'confirmed';
        const { error } = await db.from('group_bookings').update({ status: 'cancelled' }).eq('id', myBooking.id);
        if (error) return bad(error.message, 500);
        if (wasConfirmed) await recount();
        return Response.json({ ok: true, my_status: 'cancelled' });
      }
      case 'accept':
      case 'reject': {
        if (!isOrganizer) return bad('لمنظم الرحلة فقط', 403);
        const bookingId = String(body.booking_id ?? '');
        const { data: booking } = await db
          .from('group_bookings').select('*').eq('id', bookingId).eq('trip_id', params.id).maybeSingle();
        if (!booking || booking.status !== 'pending') return bad('الطلب غير موجود أو تم الرد عليه');
        if (action === 'accept' && trip.seats_taken >= trip.seats_total) return bad('اكتملت الأماكن');
        const status = action === 'accept' ? 'confirmed' : 'cancelled';
        const { error } = await db.from('group_bookings').update({ status }).eq('id', bookingId);
        if (error) return bad(error.message, 500);
        if (action === 'accept') await recount();
        await notifyUser(db, {
          userId: booking.user_id,
          kind: action === 'accept' ? 'group_trip_accepted' : 'group_trip_rejected',
          title: action === 'accept' ? `اتقبلت في رحلة «${trip.title}» 🎉` : `طلبك لرحلة «${trip.title}» لم يُقبل`,
          body: action === 'accept' ? `استعد لرحلة ${trip.destination} من ${trip.start_date}` : 'جرّب رحلة تانية من الرحلات المفتوحة',
          refId: params.id,
        });
        return Response.json({ ok: true });
      }
      case 'close': {
        if (!isOrganizer) return bad('لمنظم الرحلة فقط', 403);
        const { error } = await db.from('group_trips').update({ status: 'closed' }).eq('id', params.id);
        if (error) return bad(error.message, 500);
        return Response.json({ ok: true });
      }
      case 'cancel_trip': {
        if (!isOrganizer) return bad('لمنظم الرحلة فقط', 403);
        const { error } = await db
          .from('group_trips')
          .update({ status: 'closed', program: { ...program, cancelled: true } })
          .eq('id', params.id);
        if (error) return bad(error.message, 500);
        const { data: members } = await db
          .from('group_bookings').select('user_id').eq('trip_id', params.id).eq('status', 'confirmed');
        for (const m of (members ?? []) as { user_id: string }[]) {
          await notifyUser(db, {
            userId: m.user_id,
            kind: 'group_trip_cancelled',
            title: `اتلغت رحلة «${trip.title}»`,
            body: 'المنظم ألغى الرحلة، شوف رحلات مفتوحة تانية',
            refId: params.id,
          });
        }
        return Response.json({ ok: true });
      }
      default:
        return bad('إجراء غير معروف');
    }
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولاً', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
