export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

// POST /api/countries/follow — togglecountryfollow { country_code }
export async function POST(req: Request) {
  try {
    const me = await requireUser();
    const body = (await req.json().catch(() => null)) as { country_code?: unknown } | null;
    const code = String(body?.country_code ?? '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return Response.json({ ok: false, error: 'رمز الدولة غير صالح' }, { status: 400 });
    const db = getServerClient();
    const { data: country } = await db.from('countries').select('code').eq('code', code).maybeSingle();
    if (!country) return Response.json({ ok: false, error: 'الدولة غير موجودة' }, { status: 404 });
    const { data: existing } = await db.from('country_follows').select('user_id').eq('user_id', me.id).eq('country_code', code).maybeSingle();
    let following: boolean;
    if (existing) {
      await db.from('country_follows').delete().eq('user_id', me.id).eq('country_code', code);
      following = false;
    } else {
      const { error } = await db.from('country_follows').insert({ user_id: me.id, country_code: code });
      if (error) throw new Error(error.message);
      following = true;
    }
    const { count } = await db.from('country_follows').select('country_code', { count: 'exact', head: true }).eq('country_code', code);
    return Response.json({ ok: true, following, followers_count: count ?? 0 });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'togglecountryfollow failed' }, { status: 500 });
  }
}
