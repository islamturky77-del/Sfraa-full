export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser, requireUser } from '@/lib/auth';
import { usersById } from '@/lib/community';

// Open group trips (رحلة جماعية مفتوحة) — any traveler organizes a trip,
// others request to join, organizer accepts/rejects. No real payment in
// the app: the per-person cost is a transparent estimate split declared
// by the organizer. Stored on group_trips/group_bookings with
// program.kind='open' (see src/lib/community.ts).

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

interface TripRow {
  id: string;
  destination: string;
  title: string;
  start_date: string;
  end_date: string;
  days: number;
  price_cents: number;
  seats_total: number;
  seats_taken: number;
  program: Record<string, unknown> | null;
  includes: string[];
  poster_url: string | null;
  status: string;
  created_at: string;
}

function isOpenTrip(t: TripRow): boolean {
  return !!t.program && (t.program as { kind?: string }).kind === 'open';
}

export async function GET() {
  try {
    const db = getServerClient();
    const me = await getSessionUser();
    const { data, error } = await db
      .from('group_trips')
      .select('*')
      .order('start_date', { ascending: true })
      .limit(200);
    if (error) return bad(error.message, 500);
    const all = ((data ?? []) as TripRow[]).filter(isOpenTrip);

    const ids = all.map((t) => t.id);
    const { data: bookings } = ids.length
      ? await db.from('group_bookings').select('*').in('trip_id', ids)
      : { data: [] as Record<string, unknown>[] };
    const bookingRows = (bookings ?? []) as {
      id: string; trip_id: string; user_id: string; status: string; created_at: string;
    }[];

    const userIds: string[] = [];
    for (const t of all) userIds.push(String((t.program as { organizer_id?: string }).organizer_id ?? ''));
    for (const b of bookingRows) userIds.push(b.user_id);
    const users = await usersById(db, userIds);

    const trips = all
      .filter((t) => {
        // Public: open trips. Organizer/members also see their closed ones.
        if (t.status === 'open') return true;
        if (!me) return false;
        const org = String((t.program as { organizer_id?: string }).organizer_id ?? '');
        return org === me.id || bookingRows.some((b) => b.trip_id === t.id && b.user_id === me.id);
      })
      .map((t) => {
        const program = t.program as {
          organizer_id?: string;
          rules?: string;
          description?: string;
          cost_breakdown?: { label: string; amount: number }[];
          cancelled?: boolean;
        };
        const mine = me ? bookingRows.find((b) => b.trip_id === t.id && b.user_id === me.id) : undefined;
        const isOrganizer = !!me && program.organizer_id === me.id;
        const confirmed = bookingRows.filter((b) => b.trip_id === t.id && b.status === 'confirmed');
        const pending = bookingRows.filter((b) => b.trip_id === t.id && b.status === 'pending');
        const canSeeMembers = isOrganizer || mine?.status === 'confirmed';
        return {
          id: t.id,
          destination: t.destination,
          title: t.title,
          start_date: t.start_date,
          end_date: t.end_date,
          days: t.days,
          price_per_person: t.price_cents / 100,
          seats_total: t.seats_total,
          seats_taken: t.seats_taken,
          seats_left: Math.max(0, t.seats_total - t.seats_taken),
          includes: t.includes ?? [],
          status: program.cancelled ? 'cancelled' : t.status,
          description: program.description ?? '',
          rules: program.rules ?? '',
          cost_breakdown: program.cost_breakdown ?? [],
          organizer: users.get(String(program.organizer_id ?? '')) ?? null,
          is_organizer: isOrganizer,
          my_status: mine?.status ?? null,
          pending_count: pending.length,
          // Privacy: member names only for organizer/accepted members;
          // pending requesters only for the organizer. No contact data ever.
          members: canSeeMembers
            ? confirmed.map((b) => users.get(b.user_id)).filter(Boolean)
            : [],
          requests: isOrganizer
            ? pending.map((b) => ({ booking_id: b.id, user: users.get(b.user_id) ?? null, created_at: b.created_at }))
            : [],
          created_at: t.created_at,
        };
      });

    return Response.json({ ok: true, trips, signed_in: !!me, my_id: me?.id ?? null });
  } catch (e) {
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST — create an open group trip (any signed-in traveler).
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const destination = String(body.destination ?? '').trim().slice(0, 120);
    const title = String(body.title ?? '').trim().slice(0, 160);
    const startDate = String(body.start_date ?? '').trim();
    const endDate = String(body.end_date ?? '').trim();
    const seatsTotal = Number(body.seats_total);
    const description = String(body.description ?? '').trim().slice(0, 2000);
    const rules = String(body.rules ?? '').trim().slice(0, 1000);
    const includes = Array.isArray(body.includes)
      ? body.includes.map((s: unknown) => String(s).trim().slice(0, 60)).filter(Boolean).slice(0, 12)
      : [];
    const breakdownRaw = Array.isArray(body.cost_breakdown) ? body.cost_breakdown : [];
    const costBreakdown = breakdownRaw
      .map((r: { label?: unknown; amount?: unknown }) => ({
        label: String(r?.label ?? '').trim().slice(0, 60),
        amount: Math.max(0, Math.round(Number(r?.amount) || 0)),
      }))
      .filter((r: { label: string; amount: number }) => r.label && r.amount > 0)
      .slice(0, 10);

    if (!destination) return bad('الوجهة مطلوبة');
    if (!title) return bad('عنوان الرحلة مطلوب');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return bad('تواريخ الرحلة غير صحيحة');
    if (endDate < startDate) return bad('تاريخ النهاية قبل تاريخ البداية');
    if (startDate < new Date().toISOString().slice(0, 10)) return bad('تاريخ البداية في الماضي');
    if (!Number.isInteger(seatsTotal) || seatsTotal < 2 || seatsTotal > 50) return bad('عدد الأماكن من 2 إلى 50 (شامل المنظم)');
    if (costBreakdown.length === 0) return bad('اكتب تقسيم التكلفة التقديرية للفرد (بند واحد على الأقل)');

    const perPerson = costBreakdown.reduce((s: number, r: { amount: number }) => s + r.amount, 0);
    const days = Math.max(1, Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1);

    const db = getServerClient();
    const { data, error } = await db
      .from('group_trips')
      .insert({
        destination,
        title,
        start_date: startDate,
        end_date: endDate,
        days,
        price_cents: perPerson * 100,
        seats_total: seatsTotal,
        seats_taken: 1, // organizer occupies the first seat
        includes,
        poster_url: null,
        status: 'open',
        program: {
          kind: 'open',
          organizer_id: me.id,
          description,
          rules,
          cost_breakdown: costBreakdown,
          cancelled: false,
        },
      })
      .select('id')
      .single();
    if (error) return bad(error.message, 500);
    return Response.json({ ok: true, id: (data as { id: string }).id });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولاً', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
