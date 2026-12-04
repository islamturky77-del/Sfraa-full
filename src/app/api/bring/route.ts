import { getServerClient } from '@/lib/supabase';
import { requireUser, getSessionUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

function isUnauth(e: unknown): boolean {
  return e instanceof Error && e.message === 'UNAUTHENTICATED';
}

// GET getbringtrips — open trips first, then the caller's own trips.
// Enriched with the traveler's deal-rating average + open request count.
export async function GET() {
  try {
    const me = await getSessionUser();
    const db = getServerClient();
    const { data, error } = await db.from('bring_trips').select('*').order('created_at', { ascending: false });
    if (error) return err(error.message, 500);
    const rows = (data ?? []) as Record<string, unknown>[];
    rows.sort((a, b) => {
      const openRank = (r: Record<string, unknown>) => (r.status === 'open' ? 0 : 1);
      return openRank(a) - openRank(b) || String(b.created_at).localeCompare(String(a.created_at));
    });
    const travelerIds = [...new Set(rows.map((r) => String(r.traveler_id)))];
    const tripIds = rows.map((r) => String(r.id));
    let travelers: Record<string, { name: string; username: string; avatar_url: string | null }> = {};
    if (travelerIds.length > 0) {
      const { data: users } = await db.from('users').select('id, name, username, avatar_url').in('id', travelerIds);
      for (const u of (users ?? []) as Record<string, unknown>[]) {
        travelers[String(u.id)] = {
          name: String(u.name ?? ''),
          username: String(u.username ?? ''),
          avatar_url: (u.avatar_url as string | null) ?? null,
        };
      }
    }
    // Traveler deal-rating averages.
    let ratingAvg: Record<string, number | null> = {};
    if (travelerIds.length > 0) {
      const { data: ratings } = await db.from('deal_ratings').select('rated_id, stars').in('rated_id', travelerIds);
      const sums: Record<string, { sum: number; n: number }> = {};
      for (const r of (ratings ?? []) as Record<string, unknown>[]) {
        const id = String(r.rated_id);
        sums[id] = sums[id] ?? { sum: 0, n: 0 };
        sums[id].sum += Number(r.stars);
        sums[id].n += 1;
      }
      for (const id of travelerIds) {
        ratingAvg[id] = sums[id] ? Math.round((sums[id].sum / sums[id].n) * 10) / 10 : null;
      }
    }
    // Open (pending) request counts per trip.
    let openCounts: Record<string, number> = {};
    if (tripIds.length > 0) {
      const { data: reqs } = await db
        .from('bring_requests')
        .select('trip_id')
        .in('trip_id', tripIds)
        .eq('status', 'pending');
      for (const r of (reqs ?? []) as Record<string, unknown>[]) {
        const id = String(r.trip_id);
        openCounts[id] = (openCounts[id] ?? 0) + 1;
      }
    }
    return Response.json({
      ok: true,
      trips: rows.map((r) => ({
        ...r,
        traveler: travelers[String(r.traveler_id)] ?? null,
        traveler_rating: ratingAvg[String(r.traveler_id)] ?? null,
        open_requests: openCounts[String(r.id)] ?? 0,
        is_mine: me ? String(r.traveler_id) === me.id : false,
      })),
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST announcebringtrip — any signed-in member.
// Body: country_code, depart_date, return_date?
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const countryCode = String(body.country_code ?? '').trim().toUpperCase();
    const departDate = String(body.depart_date ?? '').trim();
    const returnDate = body.return_date ? String(body.return_date).trim() : null;
    if (countryCode.length !== 2) return err('رمز الدولة مطلوب (حرفان)');
    if (!departDate) return err('تاريخ السفر مطلوب');
    const db = getServerClient();
    const { data, error } = await db
      .from('bring_trips')
      .insert({
        traveler_id: me.id,
        country_code: countryCode,
        depart_date: departDate,
        return_date: returnDate,
        status: 'open',
      })
      .select()
      .single();
    if (error || !data) return err(error?.message ?? 'تعذر الإعلان عن الرحلة', 500);
    return Response.json({ ok: true, trip: data });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
