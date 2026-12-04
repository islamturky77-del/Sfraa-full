import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { formatUsd } from '@/lib/money';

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

// GET one souvenir (+ seller info)
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const db = getServerClient();
    const { data, error } = await db.from('souvenirs').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!data) return err('التذكار غير موجود', 404);
    const row = data as Record<string, unknown>;
    const { data: seller } = await db
      .from('users')
      .select('id, name, username, avatar_url')
      .eq('id', String(row.seller_id))
      .maybeSingle();
    return Response.json({ ok: true, souvenir: { ...row, seller: seller ?? null } });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST buysouvenir — test mode: mark sold, price goes to the seller's
// earnings_ledger (kind='souvenir'), notify both sides, and record a
// purchase note in the thread so both parties can rate the deal.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data, error } = await db.from('souvenirs').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!data) return err('التذكار غير موجود', 404);
    const row = data as Record<string, unknown>;
    if (String(row.seller_id) === me.id) return err('لا يمكنك شراء تذكارك الخاص', 403);
    if (row.status !== 'available') return err('هذا التذكار تم بيعه بالفعل', 409);
    const price = Number(row.price_cents);
    const { error: updErr } = await db.from('souvenirs').update({ status: 'sold' }).eq('id', params.id).eq('status', 'available');
    if (updErr) return err(updErr.message, 500);
    // Test-mode payment: credit the seller (no real money moves).
    await db.from('earnings_ledger').insert({
      user_id: String(row.seller_id),
      kind: 'souvenir',
      amount_cents: price,
      ref_id: params.id,
    });
    await db.from('souvenir_messages').insert({
      souvenir_id: params.id,
      sender_id: me.id,
      body: `✅ تم شراء «${String(row.title)}» مقابل ${formatUsd(price)} (وضع تجريبي).`,
    });
    await notify(
      String(row.seller_id),
      'souvenir_sold',
      'تم بيع تذكارك! 🎉',
      `اشترى ${me.name} تذكار «${String(row.title)}» مقابل ${formatUsd(price)} (وضع تجريبي).`,
      params.id,
    );
    await notify(
      me.id,
      'souvenir_bought',
      'تم شراؤك بنجاح ✅',
      `اشتريت «${String(row.title)}» مقابل ${formatUsd(price)} (وضع تجريبي). يمكنك الآن تقييم البائع.`,
      params.id,
    );
    return Response.json({
      ok: true,
      souvenir: { ...row, status: 'sold' },
      test_mode: true,
      note: `تم تسجيل ${formatUsd(price)} في أرباح البائع — وضع تجريبي، لا يوجد دفع حقيقي`,
    });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// DELETE deletesouvenir — seller only, unsold only.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data, error } = await db.from('souvenirs').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!data) return err('التذكار غير موجود', 404);
    const row = data as Record<string, unknown>;
    if (String(row.seller_id) !== me.id) return err('فقط البائع يمكنه حذف التذكار', 403);
    if (row.status !== 'available') return err('لا يمكن حذف تذكار تم بيعه', 409);
    const { error: delErr } = await db.from('souvenirs').delete().eq('id', params.id);
    if (delErr) return err(delErr.message, 500);
    return Response.json({ ok: true, deleted: true });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
