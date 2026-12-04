import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { AD_CREATOR_SHARE, formatUsd } from '@/lib/money';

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

// GET getmysponsoredads — ads I bought + ads running in my experiences.
// GET ?public=1 — public list of live campaigns (active + unexpired) with
// the traveler name and the first experience the ad runs in, for the market
// page's live-campaigns section. No auth needed; read-only.
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    if (url.searchParams.get('public') === '1') {
      const db = getServerClient();
      const now = new Date().toISOString();
      const { data, error } = await db
        .from('sponsored_ads')
        .select('*')
        .eq('status', 'active')
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order('created_at', { ascending: true });
      if (error) return err(error.message, 500);
      const rows = (data ?? []) as Record<string, unknown>[];
      const travelerIds = [...new Set(rows.map((r) => String(r.traveler_id)).filter(Boolean))];
      let travelers: Record<string, string> = {};
      if (travelerIds.length > 0) {
        const { data: u } = await db.from('users').select('id,name').in('id', travelerIds);
        travelers = Object.fromEntries(((u ?? []) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
      }
      const out = [];
      for (const r of rows) {
        const travelerId = String(r.traveler_id ?? '');
        const country = String(r.target_country_code ?? '');
        let firstExp: { id: string; title: string } | null = null;
        if (travelerId && country) {
          const { data: e } = await db
            .from('experiences')
            .select('id,title')
            .eq('author_id', travelerId)
            .eq('country_code', country)
            .order('published_at', { ascending: true })
            .limit(1)
            .maybeSingle();
          if (e) firstExp = { id: String((e as Record<string, unknown>).id), title: String((e as Record<string, unknown>).title ?? '') };
        }
        out.push({ ...r, traveler_name: travelers[travelerId] ?? null, first_experience: firstExp });
      }
      return Response.json({ ok: true, ads: out });
    }
    const me = await requireUser();
    const db = getServerClient();
    const { data, error } = await db
      .from('sponsored_ads')
      .select('*')
      .or(`creator_id.eq.${me.id},traveler_id.eq.${me.id}`)
      .order('created_at', { ascending: false });
    if (error) return err(error.message, 500);
    const rows = (data ?? []) as Record<string, unknown>[];
    const expIds = [...new Set(rows.map((r) => String(r.experience_id)).filter(Boolean))];
    let exps: Record<string, { title: string; country_code: string }> = {};
    if (expIds.length > 0) {
      const { data: eRows } = await db.from('experiences').select('id, title, country_code').in('id', expIds);
      for (const e of (eRows ?? []) as Record<string, unknown>[]) {
        exps[String(e.id)] = { title: String(e.title ?? ''), country_code: String(e.country_code ?? '') };
      }
    }
    return Response.json({
      ok: true,
      ads: rows.map((r) => ({
        ...r,
        experience: exps[String(r.experience_id)] ?? null,
        side: String(r.buyer_id) === me.id ? 'buyer' : 'traveler',
      })),
    });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST createsponsoredad — test-mode payment. The ad runs only in ONE
// traveler's experiences in ONE country for 30 days; the traveler earns
// 60% immediately (ledger kind='ad').
// Body: traveler_id, experience_id, price_cents, title?
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const travelerId = String(body.traveler_id ?? '').trim();
    const experienceId = String(body.experience_id ?? '').trim();
    const price = Number(body.price_cents);
    if (!travelerId || !experienceId) return err('traveler_id و experience_id مطلوبان');
    if (travelerId === me.id) return err('لا يمكنك شراء إعلان في تجاربك الخاصة');
    if (!Number.isInteger(price) || price <= 0) return err('price_cents يجب أن يكون عددًا صحيحًا موجبًا');
    const db = getServerClient();
    const { data: exp, error } = await db.from('experiences').select('*').eq('id', experienceId).maybeSingle();
    if (error) return err(error.message, 500);
    if (!exp) return err('التجربة غير موجودة', 404);
    const expRow = exp as Record<string, unknown>;
    if (String(expRow.author_id) !== travelerId) return err('هذه التجربة ليست لهذا المسافر');
    const creatorShare = Math.round(price * AD_CREATOR_SHARE);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error: insErr } = await db
      .from('sponsored_ads')
      .insert({
        creator_id: me.id,
        traveler_id: travelerId,
        experience_id: experienceId,
        target_country_code: String(expRow.country_code),
        title: body.title ? String(body.title) : null,
        price_cents: price,
        status: 'active',
        expires_at: expiresAt,
      })
      .select()
      .single();
    if (insErr || !data) return err(insErr?.message ?? 'تعذر إنشاء الإعلان', 500);
    // Test-mode payment: 60% to the traveler immediately.
    await db.from('earnings_ledger').insert({
      user_id: travelerId,
      kind: 'ad',
      amount_cents: creatorShare,
      ref_id: String((data as Record<string, unknown>).id ?? ''),
    });
    await notify(
      travelerId,
      'sponsored_ad',
      '📣 إعلان مموّل جديد في تجاربك!',
      `${me.name} اشترى إعلانًا مموّلًا في تجربة «${String(expRow.title)}» مقابل ${formatUsd(price)} — نصيبك 60% (${formatUsd(creatorShare)}) لمدة 30 يومًا (وضع تجريبي).`,
      String((data as Record<string, unknown>).id ?? ''),
    );
    return Response.json({
      ok: true,
      ad: data,
      creator_share_cents: creatorShare,
      test_mode: true,
      note: `الإعلان يظهر فقط في تجارب هذا المسافر في ${String(expRow.country_code)} لمدة 30 يومًا — وضع تجريبي، لا يوجد دفع حقيقي`,
    });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
