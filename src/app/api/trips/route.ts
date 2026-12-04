export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import type { GroupTripRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

function withRemaining(t: GroupTripRow) {
  return { ...t, remaining_seats: Math.max(0, t.seats_total - t.seats_taken) };
}

// GET getgrouptrips — list with remaining seats + the caller's bookings (when signed in).
export async function GET() {
  try {
    const db = getServerClient();
    const { data, error } = await db.from('group_trips').select('*').order('start_date', { ascending: true });
    if (error) return bad(error.message, 500);
    const trips = ((data ?? []) as GroupTripRow[]).map(withRemaining);
    const me = await getSessionUser();
    let myBookings: unknown[] = [];
    if (me) {
      const { data: b } = await db
        .from('group_bookings')
        .select('*')
        .eq('user_id', me.id)
        .order('created_at', { ascending: false });
      myBookings = b ?? [];
    }
    return Response.json({ ok: true, trips, my_bookings: myBookings, is_admin: me?.is_admin ?? false });
  } catch (e) {
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST savegrouptrip — ADMIN ONLY: create/update a group-trip poster with all fields.
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    if (!me.is_admin) return bad('هذه الصلاحية للمشرف فقط', 403);
    const body = await req.json().catch(() => ({}));
    const id = body.id ? String(body.id) : null;
    const destination = String(body.destination ?? '').trim();
    const title = String(body.title ?? '').trim();
    const startDate = String(body.start_date ?? '').trim();
    const endDate = String(body.end_date ?? '').trim();
    const days = Number(body.days);
    const priceCents = Number(body.price_cents);
    const seatsTotal = Number(body.seats_total);
    const includes = Array.isArray(body.includes) ? body.includes.map(String).filter(Boolean) : [];
    const program = body.program && typeof body.program === 'object' ? body.program : null;
    const posterUrl = body.poster_url ? String(body.poster_url) : null;
    const status = body.status === 'closed' ? 'closed' : 'open';
    if (!destination) return bad('الوجهة مطلوبة');
    if (!title) return bad('عنوان الرحلة مطلوب');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return bad('تواريخ الرحلة غير صحيحة (YYYY-MM-DD)');
    if (endDate < startDate) return bad('تاريخ النهاية قبل تاريخ البداية');
    if (!Number.isInteger(days) || days < 1) return bad('عدد الأيام يجب أن يكون 1 على الأقل');
    if (!Number.isInteger(priceCents) || priceCents < 0) return bad('السعر (بالسنت) غير صحيح');
    if (!Number.isInteger(seatsTotal) || seatsTotal < 1) return bad('عدد المقاعد يجب أن يكون 1 على الأقل');

    const db = getServerClient();
    const row = {
      destination,
      title,
      start_date: startDate,
      end_date: endDate,
      days,
      price_cents: priceCents,
      seats_total: seatsTotal,
      program,
      includes,
      poster_url: posterUrl,
      status,
    };
    if (id) {
      const { data: existing } = await db.from('group_trips').select('seats_taken').eq('id', id).maybeSingle();
      if (!existing) return bad('الرحلة غير موجودة', 404);
      if (seatsTotal < (existing as { seats_taken: number }).seats_taken) {
        return bad('عدد المقاعد الجديد أقل من المقاعد المحجوزة بالفعل');
      }
      const { data, error } = await db.from('group_trips').update(row).eq('id', id).select('*').single();
      if (error) return bad(error.message, 500);
      return Response.json({ ok: true, trip: withRemaining(data as GroupTripRow), updated: true });
    }
    const { data, error } = await db.from('group_trips').insert({ ...row, seats_taken: 0 }).select('*').single();
    if (error) return bad(error.message, 500);
    return Response.json({ ok: true, trip: withRemaining(data as GroupTripRow), updated: false });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
