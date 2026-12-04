import { getServerClient } from '@/lib/supabase';
import { requireUser, getSessionUser } from '@/lib/auth';
import { formatUsd } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

function isUnauth(e: unknown): boolean {
  return e instanceof Error && e.message === 'UNAUTHENTICATED';
}

// GET getsouvenirs — public list, filters: country / category / max price.
// Query params: country_code, category, max_price_cents
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const country = url.searchParams.get('country_code') || undefined;
    const category = url.searchParams.get('category') || undefined;
    const maxPrice = url.searchParams.get('max_price_cents');
    const db = getServerClient();
    let q = db.from('souvenirs').select('*').order('created_at', { ascending: false });
    if (country) q = q.eq('country_code', country.toUpperCase());
    if (category) q = q.eq('category', category);
    if (maxPrice) {
      const n = Number(maxPrice);
      if (!Number.isNaN(n)) q = q.lte('price_cents', Math.floor(n));
    }
    const { data, error } = await q;
    if (error) return err(error.message, 500);
    const rows = (data ?? []) as Record<string, unknown>[];
    const sellerIds = [...new Set(rows.map((r) => String(r.seller_id)))];
    let sellers: Record<string, { name: string; username: string; avatar_url: string | null }> = {};
    if (sellerIds.length > 0) {
      const { data: users } = await db.from('users').select('id, name, username, avatar_url').in('id', sellerIds);
      for (const u of (users ?? []) as Record<string, unknown>[]) {
        sellers[String(u.id)] = {
          name: String(u.name ?? ''),
          username: String(u.username ?? ''),
          avatar_url: (u.avatar_url as string | null) ?? null,
        };
      }
    }
    return Response.json({
      ok: true,
      souvenirs: rows.map((r) => ({ ...r, seller: sellers[String(r.seller_id)] ?? null })),
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST createsouvenir — traveler only. Body: title, country_code,
// price_cents, category?, story?, place_bought?, photo_url?
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    if (me.role !== 'traveler') return err('إنشاء تذكار متاح للمسافرين فقط', 403);
    const body = (await req.json()) as Record<string, unknown>;
    const title = String(body.title ?? '').trim();
    const countryCode = String(body.country_code ?? '').trim().toUpperCase();
    const priceCents = Number(body.price_cents);
    if (!title) return err('عنوان التذكار مطلوب');
    if (countryCode.length !== 2) return err('رمز الدولة مطلوب (حرفان)');
    if (!Number.isInteger(priceCents) || priceCents <= 0) return err('السعر يجب أن يكون عددًا صحيحًا موجبًا بالسنت');
    const db = getServerClient();
    const { data, error } = await db
      .from('souvenirs')
      .insert({
        seller_id: me.id,
        country_code: countryCode,
        title,
        story: body.story ? String(body.story) : null,
        place_bought: body.place_bought ? String(body.place_bought) : null,
        price_cents: priceCents,
        photo_url: body.photo_url ? String(body.photo_url) : null,
        category: body.category ? String(body.category) : null,
        status: 'available',
      })
      .select()
      .single();
    if (error || !data) return err(error?.message ?? 'تعذر إنشاء التذكار', 500);
    return Response.json({ ok: true, souvenir: data, note: `سعر العرض ${formatUsd(priceCents)} — وضع تجريبي، لا يوجد دفع حقيقي` });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
