export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { GOLD_CLUB_CONSULT_DISCOUNT } from '@/lib/money';
import type { ConsultationRow, UserRow } from '@/lib/types';

function bad(msg: string, status = 400): Response {
  return Response.json({ ok: false, error: msg }, { status });
}

async function hasActiveGold(db: ReturnType<typeof getServerClient>, userId: string): Promise<boolean> {
  const { data } = await db
    .from('gold_memberships')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .gt('expires_at', new Date().toISOString())
    .limit(1);
  return (data ?? []).length > 0;
}

// GET getconsultations — my consultations (as client or traveler), with the other party.
// GET ?travelers=1 — travelers offering paid consultations (consult_price_cents > 0).
export async function GET(req: Request) {
  try {
    const db = getServerClient();
    const url = new URL(req.url);
    if (url.searchParams.get('travelers') === '1') {
      const { data, error } = await db
        .from('users')
        .select('id, name, username, avatar_url, bio, city, nationality, consult_price_cents, is_verified')
        .eq('role', 'traveler')
        .gt('consult_price_cents', 0)
        .order('name', { ascending: true });
      if (error) return bad(error.message, 500);
      return Response.json({ ok: true, travelers: data ?? [] });
    }

    const me = await requireUser();
    const { data, error } = await db
      .from('consultations')
      .select('*')
      .or(`client_id.eq.${me.id},traveler_id.eq.${me.id}`)
      .order('created_at', { ascending: false });
    if (error) return bad(error.message, 500);
    const rows = (data ?? []) as ConsultationRow[];
    const now = new Date().toISOString();
    // Lazily mark past-expiry rows as expired.
    const stale = rows.filter((c) => c.status === 'active' && c.expires_at <= now);
    if (stale.length > 0) {
      await db.from('consultations').update({ status: 'expired' }).in('id', stale.map((c) => c.id));
    }
    const otherIds = [...new Set(rows.map((c) => (c.client_id === me.id ? c.traveler_id : c.client_id)))];
    let others: Record<string, Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url'>> = {};
    if (otherIds.length > 0) {
      const { data: us } = await db.from('users').select('id, name, username, avatar_url').in('id', otherIds);
      others = Object.fromEntries(
        ((us ?? []) as Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url'>[]).map((u) => [u.id, u]),
      );
    }
    const out = rows.map((c) => ({
      ...c,
      status: c.status === 'active' && c.expires_at <= now ? 'expired' : c.status,
      role: c.client_id === me.id ? 'client' : 'traveler',
      other: others[c.client_id === me.id ? c.traveler_id : c.client_id] ?? null,
    }));
    return Response.json({ ok: true, consultations: out });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST bookconsultation — paid one-week chat.
// price = traveler's consult_price_cents, 30% Gold Club discount for members.
// Reuses an already-active consultation for the same pair (no double charge).
// TEST MODE: earnings_ledger kind='consult' for the traveler (no real payment).
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = await req.json().catch(() => ({}));
    const travelerId = String(body.traveler_id ?? '').trim();
    if (!travelerId) return bad('اختر مسافرًا للاستشارة');
    if (travelerId === me.id) return bad('لا يمكنك حجز استشارة مع نفسك');

    const db = getServerClient();
    const { data: traveler, error: tErr } = await db.from('users').select('*').eq('id', travelerId).maybeSingle();
    if (tErr) return bad(tErr.message, 500);
    if (!traveler) return bad('المسافر غير موجود', 404);
    const t = traveler as UserRow;
    if (t.role !== 'traveler') return bad('الاستشارات متاحة مع المسافرين فقط');
    if (!t.consult_price_cents || t.consult_price_cents <= 0) return bad('هذا المسافر لا يقدم استشارات مدفوعة');

    const now = new Date().toISOString();
    const { data: existing } = await db
      .from('consultations')
      .select('*')
      .eq('traveler_id', travelerId)
      .eq('client_id', me.id)
      .eq('status', 'active')
      .gt('expires_at', now)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) {
      return Response.json({ ok: true, consultation: existing, reused: true, note: 'لديك استشارة نشطة مع هذا المسافر — تم إعادة استخدامها بدون رسوم إضافية.' });
    }

    const isGold = await hasActiveGold(db, me.id);
    const priceCents = isGold
      ? Math.round(t.consult_price_cents * (1 - GOLD_CLUB_CONSULT_DISCOUNT))
      : t.consult_price_cents;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await db
      .from('consultations')
      .insert({ traveler_id: travelerId, client_id: me.id, price_cents: priceCents, status: 'active', expires_at: expiresAt })
      .select('*')
      .single();
    if (error) return bad(error.message, 500);
    const consultation = data as ConsultationRow;
    const { error: lErr } = await db.from('earnings_ledger').insert({
      user_id: travelerId,
      kind: 'consult',
      amount_cents: priceCents,
      ref_id: consultation.id,
    });
    if (lErr) return bad(`تم إنشاء الاستشارة لكن فشل تسجيل الأرباح (وضع تجريبي): ${lErr.message}`, 500);
    await db.from('notifications').insert({
      user_id: travelerId,
      kind: 'consultation',
      title: 'استشارة جديدة',
      body: `${me.name} حجز استشارة أسبوعية معك مقابل $${(priceCents / 100).toFixed(2)}${isGold ? ' (بخصم النادي الذهبي 30%)' : ''} (وضع تجريبي، لا يوجد دفع حقيقي).`,
      ref_id: consultation.id,
      is_read: false,
    });
    return Response.json({
      ok: true,
      consultation,
      reused: false,
      gold_discount_applied: isGold,
      note: 'وضع تجريبي: تم تسجيل المبلغ في سجل الأرباح، لا يوجد دفع حقيقي.',
    });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return bad('سجّل الدخول أولًا', 401);
    return bad(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
