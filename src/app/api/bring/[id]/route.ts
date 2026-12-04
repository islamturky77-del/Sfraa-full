import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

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

// POST on /api/bring/[id] — action in body:
// - closebringtrip: own trip only.
// - createbringrequest: item_name, category?, description?, photo_url?,
//   max_budget_cents. Trip must be open; requester cannot be the traveler.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const db = getServerClient();
    const { data: trip, error } = await db.from('bring_trips').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!trip) return err('الرحلة غير موجودة', 404);
    const t = trip as Record<string, unknown>;

    if (action === 'closebringtrip') {
      if (String(t.traveler_id) !== me.id) return err('فقط صاحب الرحلة يمكنه إغلاقها', 403);
      if (t.status !== 'open') return err('الرحلة مغلقة بالفعل', 409);
      const { error: updErr } = await db.from('bring_trips').update({ status: 'closed' }).eq('id', params.id);
      if (updErr) return err(updErr.message, 500);
      // Notify pending requesters that the trip closed.
      const { data: pending } = await db
        .from('bring_requests')
        .select('requester_id')
        .eq('trip_id', params.id)
        .eq('status', 'pending');
      for (const r of (pending ?? []) as Record<string, unknown>[]) {
        await notify(String(r.requester_id), 'bring_trip_closed', 'أُغلقت رحلة «جبلي معاك»', `أغلق ${me.name} رحلته إلى ${String(t.country_code)} قبل تنفيذ طلبك.`, params.id);
      }
      return Response.json({ ok: true, trip: { ...t, status: 'closed' } });
    }

    if (action === 'createbringrequest') {
      if (t.status !== 'open') return err('هذه الرحلة مغلقة ولا تقبل طلبات جديدة', 409);
      if (String(t.traveler_id) === me.id) return err('لا يمكنك طلب شيء من رحلتك الخاصة', 403);
      const itemName = String(body.item_name ?? '').trim();
      const maxBudget = Number(body.max_budget_cents);
      if (!itemName) return err('اسم الشيء المطلوب مطلوب');
      if (!Number.isInteger(maxBudget) || maxBudget <= 0) return err('الحد الأقصى للميزانية يجب أن يكون عددًا صحيحًا موجبًا بالسنت');
      const { data, error: insErr } = await db
        .from('bring_requests')
        .insert({
          trip_id: params.id,
          requester_id: me.id,
          item_name: itemName,
          category: body.category ? String(body.category) : null,
          description: body.description ? String(body.description) : null,
          photo_url: body.photo_url ? String(body.photo_url) : null,
          max_budget_cents: maxBudget,
          agreed_price_cents: null,
          status: 'pending',
          purchase_photo_url: null,
        })
        .select()
        .single();
      if (insErr || !data) return err(insErr?.message ?? 'تعذر إنشاء الطلب', 500);
      await notify(
        String(t.traveler_id),
        'bring_request',
        `طلب «جبلي معاك» جديد: ${itemName}`,
        `${me.name} يطلب «${itemName}» من رحلتك إلى ${String(t.country_code)} (حد الميزانية ${(maxBudget / 100).toFixed(2)}$).`,
        params.id,
      );
      return Response.json({ ok: true, request: data });
    }

    return err(`إجراء غير معروف: ${action || '(فارغ)'}`);
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
