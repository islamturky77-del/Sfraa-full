export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { GuideBookingRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

// POST rateguidebooking — 1–5 stars + comment, one review per booking, feeds the guide average.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const rating = Number(body.rating);
    const comment = body.comment == null ? null : String(body.comment).trim() || null;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return bad('التقييم يجب أن يكون من 1 إلى 5');

    const db = getServerClient();
    const { data: row, error } = await db.from('guide_bookings').select('*').eq('id', params.id).maybeSingle();
    if (error) return bad(error.message, 500);
    if (!row) return bad('الحجز غير موجود', 404);
    const booking = row as GuideBookingRow;
    if (booking.client_id !== me.id) return bad('فقط صاحب الحجز يمكنه تقييمه', 403);
    if (booking.status !== 'completed') return bad('لا يمكن التقييم إلا بعد اكتمال الجولة');
    const { data: existing } = await db.from('guide_reviews').select('id').eq('booking_id', booking.id).maybeSingle();
    if (existing) return bad('تم تقييم هذا الحجز من قبل', 409);

    const { data: review, error: iErr } = await db
      .from('guide_reviews')
      .insert({ booking_id: booking.id, guide_id: booking.guide_id, reviewer_id: me.id, stars: rating, body: comment })
      .select('*')
      .single();
    if (iErr) return bad(iErr.message, 500);
    await db.from('notifications').insert({
      user_id: booking.guide_id,
      kind: 'guide_review',
      title: 'تقييم جديد لجولتك',
      body: `${me.name} قيّم جولة ${booking.tour_type} بـ ${rating} من 5.${comment ? ` «${comment}»` : ''}`,
      ref_id: booking.id,
      is_read: false,
    });
    const { data: all } = await db.from('guide_reviews').select('stars').eq('guide_id', booking.guide_id);
    const ratings = (all ?? []) as { stars: number }[];
    const avg = ratings.length > 0 ? ratings.reduce((s, r) => s + Number(r.stars), 0) / ratings.length : 0;
    return Response.json({ ok: true, review, rating_avg: avg, rating_count: ratings.length });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
