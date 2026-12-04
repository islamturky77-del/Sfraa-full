export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { GuideBookingRow, GuideRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

async function notify(db: ReturnType<typeof getServerClient>, userId: string, kind: string, title: string, body: string, refId: string | null) {
  await db.from('notifications').insert({ user_id: userId, kind, title, body, ref_id: refId, is_read: false });
}

// GET getmyguidebookings — bookings where I am the client and where I am the guide
export async function GET() {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data, error } = await db
      .from('guide_bookings')
      .select('*')
      .or(`client_id.eq.${me.id},guide_id.eq.${me.id}`)
      .order('created_at', { ascending: false });
    if (error) return bad(error.message, 500);
    const rows = (data ?? []) as GuideBookingRow[];
    const otherIds = [...new Set(rows.map((r) => (r.client_id === me.id ? r.guide_id : r.client_id)))];
    let names: Record<string, { name: string; avatar_url: string | null }> = {};
    if (otherIds.length > 0) {
      const { data: us } = await db.from('users').select('id, name, avatar_url').in('id', otherIds);
      names = Object.fromEntries(((us ?? []) as { id: string; name: string; avatar_url: string | null }[]).map((u) => [u.id, u]));
    }
    const withNames = rows.map((r) => ({
      ...r,
      role: r.client_id === me.id ? 'client' : 'guide',
      other: names[r.client_id === me.id ? r.guide_id : r.client_id] ?? null,
    }));
    return Response.json({
      ok: true,
      bookings: withNames,
      as_client: withNames.filter((b) => b.role === 'client'),
      as_guide: withNames.filter((b) => b.role === 'guide'),
    });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST bookguide — tour type, date, start time, 1–8 hours.
// total_cents = hourly_rate (USD/hour) × hours × 100, fixed at booking. Status pending.
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const guideId = String(body.guide_id ?? '').trim();
    const tourType = String(body.tour_type ?? '').trim();
    const tourDate = String(body.tour_date ?? '').trim();
    const startTime = String(body.start_time ?? '').trim();
    const hours = Number(body.hours);
    if (!guideId) return bad('اختر مرشدًا');
    if (!tourType) return bad('اختر نوع الجولة');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tourDate)) return bad('تاريخ الجولة غير صحيح (YYYY-MM-DD)');
    if (!/^\d{2}:\d{2}(:\d{2})?$/.test(startTime)) return bad('وقت البدء غير صحيح (HH:MM)');
    if (!Number.isInteger(hours) || hours < 1 || hours > 8) return bad('عدد الساعات يجب أن يكون بين 1 و 8');
    if (guideId === me.id) return bad('لا يمكنك حجز جولة مع نفسك');

    const db = getServerClient();
    const { data: guide, error: gErr } = await db.from('guides').select('*').eq('user_id', guideId).maybeSingle();
    if (gErr) return bad(gErr.message, 500);
    if (!guide) return bad('المرشد غير موجود', 404);
    const g = guide as GuideRow;
    if (!g.is_active) return bad('هذا المرشد غير متاح حاليًا');
    if (g.tour_types.length > 0 && !g.tour_types.includes(tourType)) return bad('هذا المرشد لا يقدم هذا النوع من الجولات');

    // hourly_rate is USD per hour (not cents); total is fixed in cents at booking time.
    const totalCents = Math.round(g.hourly_rate * 100) * hours;
    const { data, error } = await db
      .from('guide_bookings')
      .insert({
        guide_id: guideId,
        client_id: me.id,
        tour_type: tourType,
        tour_date: tourDate,
        start_time: startTime.slice(0, 5),
        hours,
        total_cents: totalCents,
        status: 'pending',
      })
      .select('*')
      .single();
    if (error) return bad(error.message, 500);
    await notify(
      db,
      guideId,
      'guide_booking',
      'حجز جولة جديد',
      `${me.name} طلب جولة ${tourType} يوم ${tourDate} الساعة ${startTime.slice(0, 5)} لمدة ${hours} ساعة — الإجمالي $${(totalCents / 100).toFixed(2)} (وضع تجريبي، لا يوجد دفع حقيقي).`,
      (data as GuideBookingRow).id,
    );
    return Response.json({ ok: true, booking: data, note: 'وضع تجريبي: لا يوجد دفع حقيقي، يتم تثبيت الإجمالي عند الحجز.' });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
