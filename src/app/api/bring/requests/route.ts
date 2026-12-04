import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { BRING_COMMISSION, formatUsd } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

function isUnauth(e: unknown): boolean {
  return e instanceof Error && e.message === 'UNAUTHENTICATED';
}

async function notify(userId: string, kind: string, title: string, body: string | null, refId: string | null) {
  const db = getServerClient();
  await db.from('notifications').insert({ user_id: userId, kind, title, body, ref_id: refId, is_read: false });
}

async function loadRequestWithTrip(db: ReturnType<typeof getServerClient>, id: string) {
  const { data, error } = await db.from('bring_requests').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const req = data as Record<string, unknown>;
  const { data: trip } = await db.from('bring_trips').select('*').eq('id', String(req.trip_id)).maybeSingle();
  return { req, trip: (trip ?? null) as Record<string, unknown> | null };
}

// GET getmybringrequests — both sides: requests I made + requests on my trips.
export async function GET() {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data: myTrips } = await db.from('bring_trips').select('id').eq('traveler_id', me.id);
    const myTripIds = ((myTrips ?? []) as Record<string, unknown>[]).map((t) => String(t.id));
    let q = db.from('bring_requests').select('*').order('created_at', { ascending: false });
    const { data, error } = await q;
    if (error) return err(error.message, 500);
    const all = (data ?? []) as Record<string, unknown>[];
    const mine = all.filter((r) => String(r.requester_id) === me.id || myTripIds.includes(String(r.trip_id)));
    const tripIds = [...new Set(mine.map((r) => String(r.trip_id)))];
    let trips: Record<string, Record<string, unknown>> = {};
    if (tripIds.length > 0) {
      const { data: tripRows } = await db.from('bring_trips').select('*').in('id', tripIds);
      for (const t of (tripRows ?? []) as Record<string, unknown>[]) trips[String(t.id)] = t;
    }
    const otherIds = [...new Set(mine.flatMap((r) => {
      const trip = trips[String(r.trip_id)];
      return trip ? [String(r.requester_id), String(trip.traveler_id)] : [String(r.requester_id)];
    }))].filter((id) => id !== me.id);
    let users: Record<string, { name: string; username: string }> = {};
    if (otherIds.length > 0) {
      const { data: uRows } = await db.from('users').select('id, name, username').in('id', otherIds);
      for (const u of (uRows ?? []) as Record<string, unknown>[]) {
        users[String(u.id)] = { name: String(u.name ?? ''), username: String(u.username ?? '') };
      }
    }
    return Response.json({
      ok: true,
      requests: mine.map((r) => {
        const trip = trips[String(r.trip_id)] ?? null;
        const isRequester = String(r.requester_id) === me.id;
        const otherId = isRequester && trip ? String(trip.traveler_id) : String(r.requester_id);
        return { ...r, trip, other_user: users[otherId] ?? null, side: isRequester ? 'requester' : 'traveler' };
      }),
    });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST — action in body + id:
// respondbringrequest | cancelbringrequest | confirmbringpurchase |
// confirmbringdelivery | ratedeal
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const id = String(body.id ?? '').trim();
    if (!id) return err('id الطلب مطلوب');
    const db = getServerClient();
    const loaded = await loadRequestWithTrip(db, id);
    if (!loaded || !loaded.trip) return err('الطلب غير موجود', 404);
    const { req: r, trip } = loaded;
    const travelerId = String(trip.traveler_id);
    const requesterId = String(r.requester_id);
    const status = String(r.status);

    if (action === 'respondbringrequest') {
      if (me.id !== travelerId) return err('فقط المسافر صاحب الرحلة يرد على الطلب', 403);
      if (status !== 'pending') return err('هذا الطلب لم يعد قيد الانتظار', 409);
      const decision = String(body.decision ?? '');
      if (decision === 'decline') {
        await db.from('bring_requests').update({ status: 'declined' }).eq('id', id);
        await notify(requesterId, 'bring_request_declined', `تم رفض طلبك: ${String(r.item_name)}`, `${me.name} اعتذر عن إحضار «${String(r.item_name)}».`, id);
        return Response.json({ ok: true, request: { ...r, status: 'declined' } });
      }
      if (decision !== 'accept') return err('decision يجب أن يكون accept أو decline');
      const itemPrice = Number(body.item_price_cents);
      if (!Number.isInteger(itemPrice) || itemPrice <= 0) return err('item_price_cents مطلوب (سعر الشراء بالسنت)');
      const commission = Math.round(itemPrice * BRING_COMMISSION);
      const total = itemPrice + commission;
      if (total > Number(r.max_budget_cents)) {
        return err(`الإجمالي ${formatUsd(total)} (سعر ${formatUsd(itemPrice)} + عمولة 10% ${formatUsd(commission)}) يتجاوز ميزانية الطالب ${formatUsd(Number(r.max_budget_cents))}`, 409);
      }
      const { error: updErr } = await db.from('bring_requests').update({ status: 'accepted', agreed_price_cents: total }).eq('id', id);
      if (updErr) return err(updErr.message, 500);
      await notify(
        requesterId,
        'bring_request_accepted',
        `تم قبول طلبك: ${String(r.item_name)} ✅`,
        `${me.name} سيحضر «${String(r.item_name)}» مقابل ${formatUsd(total)} (شامل عمولة 10%).`,
        id,
      );
      return Response.json({
        ok: true,
        request: { ...r, status: 'accepted', agreed_price_cents: total },
        item_price_cents: itemPrice,
        commission_cents: commission,
        total_cents: total,
        test_mode: true,
      });
    }

    if (action === 'cancelbringrequest') {
      if (me.id !== requesterId) return err('فقط طالب الطلب يمكنه إلغاؤه', 403);
      if (status !== 'pending' && status !== 'accepted') return err('لا يمكن إلغاء طلب في هذه المرحلة', 409);
      await db.from('bring_requests').update({ status: 'cancelled' }).eq('id', id);
      await notify(travelerId, 'bring_request_cancelled', `أُلغي طلب: ${String(r.item_name)}`, `${me.name} ألغى طلبه «${String(r.item_name)}».`, id);
      return Response.json({ ok: true, request: { ...r, status: 'cancelled' } });
    }

    if (action === 'confirmbringpurchase') {
      if (me.id !== travelerId) return err('فقط المسافر يؤكد الشراء', 403);
      if (status !== 'accepted') return err('تأكيد الشراء متاح فقط بعد قبول الطلب', 409);
      const photo = String(body.purchase_photo_url ?? '').trim();
      if (!photo) return err('purchase_photo_url مطلوب لإثبات الشراء');
      await db.from('bring_requests').update({ status: 'purchased', purchase_photo_url: photo }).eq('id', id);
      await notify(requesterId, 'bring_purchased', `تم شراء «${String(r.item_name)}» 🛍️`, `${me.name} اشترى طلبك. أكّد الاستلام عند وصوله إليك.`, id);
      return Response.json({ ok: true, request: { ...r, status: 'purchased', purchase_photo_url: photo } });
    }

    if (action === 'confirmbringdelivery') {
      if (me.id !== requesterId) return err('فقط الطالب يؤكد الاستلام', 403);
      if (status !== 'purchased') return err('تأكيد الاستلام متاح فقط بعد تأكيد الشراء', 409);
      const total = Number(r.agreed_price_cents);
      if (!Number.isInteger(total) || total <= 0) return err('لا يوجد سعر متفق عليه لهذا الطلب', 409);
      await db.from('bring_requests').update({ status: 'delivered' }).eq('id', id);
      // Test-mode payment: agreed price (incl. 10% commission) to traveler.
      await db.from('earnings_ledger').insert({
        user_id: travelerId,
        kind: 'bring',
        amount_cents: total,
        ref_id: id,
      });
      await notify(
        travelerId,
        'bring_delivered',
        `تم تأكيد الاستلام: ${String(r.item_name)} ✅`,
        `${me.name} أكّد استلام «${String(r.item_name)}». تم تسجيل ${formatUsd(total)} في أرباحك (وضع تجريبي).`,
        id,
      );
      return Response.json({ ok: true, request: { ...r, status: 'delivered' }, paid_cents: total, test_mode: true });
    }

    if (action === 'ratedeal') {
      if (status !== 'delivered') return err('التقييم متاح فقط بعد تأكيد الاستلام', 409);
      const rating = Number(body.rating);
      const ratedUserId = String(body.rated_user_id ?? '').trim();
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return err('التقييم يجب أن يكون من 1 إلى 5');
      const isRequester = me.id === requesterId;
      const isTraveler = me.id === travelerId;
      if (!isRequester && !isTraveler) return err('التقييم متاح فقط لطرفي الطلب', 403);
      const expectedRated = isRequester ? travelerId : requesterId;
      if (ratedUserId !== expectedRated) return err('يجب تقييم الطرف الآخر في الطلب');
      const { data: existing } = await db
        .from('deal_ratings')
        .select('id')
        .eq('deal_type', 'bring')
        .eq('deal_id', id)
        .eq('rater_id', me.id)
        .maybeSingle();
      if (existing) return err('لقد قيّمت هذا الطلب بالفعل', 409);
      const { data, error: insErr } = await db
        .from('deal_ratings')
        .insert({
          deal_type: 'bring',
          deal_id: id,
          rater_id: me.id,
          rated_id: ratedUserId,
          stars: rating,
          body: body.comment ? String(body.comment) : null,
        })
        .select()
        .single();
      if (insErr || !data) return err(insErr?.message ?? 'تعذر حفظ التقييم', 500);
      await notify(ratedUserId, 'deal_rated', `تقييم جديد ${'⭐'.repeat(rating)}`, `${me.name} قيّم تعاملك في طلب «${String(r.item_name)}»`, id);
      return Response.json({ ok: true, rating: data });
    }

    return err(`إجراء غير معروف: ${action || '(فارغ)'}`);
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
