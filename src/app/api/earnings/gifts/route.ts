import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { GIFTS, formatUsd } from '@/lib/money';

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

// POST — action in body:
// - sendgift: { traveler_id, gift_key, message? } — price fixed by the
//   GIFTS catalog in lib/money.ts; ledger kind='gift' to the traveler.
// - sendtip: { traveler_id, amount_cents } — amount_cents > 0;
//   ledger kind='tip'.
// ALL payments are TEST MODE: ledger rows only, no real money moves.
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action ?? (body.gift_key ? 'sendgift' : ''));
    const travelerId = String(body.traveler_id ?? '').trim();
    if (!travelerId) return err('traveler_id مطلوب');
    if (travelerId === me.id) return err('لا يمكنك إرسال هدية أو بقشيش لنفسك');
    const db = getServerClient();
    const { data: traveler, error } = await db.from('users').select('id, name').eq('id', travelerId).maybeSingle();
    if (error) return err(error.message, 500);
    if (!traveler) return err('المسافر غير موجود', 404);

    if (action === 'sendgift') {
      const giftKey = String(body.gift_key ?? '').trim();
      const gift = GIFTS.find((g) => g.key === giftKey);
      if (!gift) return err(`هدية غير معروفة: ${giftKey || '(فارغ)'}`);
      const message = body.message ? String(body.message) : null;
      const { data, error: insErr } = await db
        .from('gifts')
        .insert({ sender_id: me.id, receiver_id: travelerId, gift_key: gift.key, amount_cents: gift.price_cents, message })
        .select()
        .single();
      if (insErr || !data) return err(insErr?.message ?? 'تعذر إرسال الهدية', 500);
      await db.from('earnings_ledger').insert({
        user_id: travelerId,
        kind: 'gift',
        amount_cents: gift.price_cents,
        ref_id: String((data as Record<string, unknown>).id ?? ''),
      });
      await notify(
        travelerId,
        'gift_received',
        `${gift.emoji} هدية جديدة: ${gift.name_ar}!`,
        `${me.name} أرسل لك «${gift.name_ar}» بقيمة ${formatUsd(gift.price_cents)} (وضع تجريبي)${message ? ` — «${message}»` : ''}.`,
        String((data as Record<string, unknown>).id ?? ''),
      );
      return Response.json({ ok: true, gift: data, test_mode: true, note: `تم تسجيل ${formatUsd(gift.price_cents)} في أرباح المسافر — وضع تجريبي، لا يوجد دفع حقيقي` });
    }

    if (action === 'sendtip') {
      const amount = Number(body.amount_cents);
      if (!Number.isInteger(amount) || amount <= 0) return err('amount_cents يجب أن يكون عددًا صحيحًا موجبًا');
      const { data, error: insErr } = await db
        .from('earnings_ledger')
        .insert({ user_id: travelerId, kind: 'tip', amount_cents: amount, ref_id: me.id })
        .select()
        .single();
      if (insErr || !data) return err(insErr?.message ?? 'تعذر إرسال البقشيش', 500);
      await notify(
        travelerId,
        'tip_received',
        `💰 بقشيش جديد ${formatUsd(amount)}!`,
        `${me.name} أرسل لك بقشيشًا بقيمة ${formatUsd(amount)} (وضع تجريبي).`,
        me.id,
      );
      return Response.json({ ok: true, tip: data, test_mode: true, note: `تم تسجيل ${formatUsd(amount)} في أرباح المسافر — وضع تجريبي، لا يوجد دفع حقيقي` });
    }

    return err(`إجراء غير معروف: ${action || '(فارغ)'} — استخدم sendgift أو sendtip`);
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
