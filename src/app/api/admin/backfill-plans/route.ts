export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { ExperienceRow } from '@/lib/types';

// POST /api/admin/backfill-plans — backfillplans (admin only)
// Fills missing economy/luxury plans on SEEDED DEMO experiences only —
// never overwrites an existing plan (user plans included).
// A seeded demo experience is one whose author is a demo account
// (@sfraa.demo) or one of the contract's demo authors. Plans are built
// from the seeded places_cache rows for the experience's country.
const DEMO_AUTHOR_NAMES = ['ليلى حسن', 'عمر خليل', 'يوسف أمين', 'Islam', 'Kenji Watanabe', 'Elena Papadopoulos'];

export async function POST() {
  try {
    const me = await requireUser();
    if (!me.is_admin) return Response.json({ ok: false, error: 'للمشرفين فقط' }, { status: 403 });
    const db = getServerClient();

    const { data: users } = await db.from('users').select('id,email,name');
    const demoAuthorIds = new Set(
      ((users ?? []) as { id: string; email: string; name: string }[])
        .filter((u) => u.email.endsWith('@sfraa.demo') || DEMO_AUTHOR_NAMES.includes(u.name))
        .map((u) => u.id),
    );
    const { data: exps, error } = await db.from('experiences').select('*');
    if (error) throw new Error(error.message);
    const list = ((exps ?? []) as ExperienceRow[]).filter((e) => demoAuthorIds.has(e.author_id));
    const { data: places } = await db.from('places_cache').select('country_code,name').eq('source', 'seed');
    const placesByCountry = new Map<string, string[]>();
    for (const p of (places ?? []) as { country_code: string; name: string }[]) {
      if (!placesByCountry.has(p.country_code)) placesByCountry.set(p.country_code, []);
      placesByCountry.get(p.country_code)!.push(p.name);
    }

    let filled = 0;
    const skipped: string[] = [];
    for (const exp of list) {
      if (exp.economy_plan && exp.luxury_plan) { skipped.push(exp.id); continue; }
      const days = Math.min(Math.max(exp.days ?? 3, 1), 14);
      const names = placesByCountry.get(exp.country_code) ?? [];
      const perDay = Math.max(1, Math.ceil(names.length / days));
      const buildPlan = (tier: 'economy' | 'luxury') => {
        const total = tier === 'luxury' ? exp.luxury_total : exp.economy_total;
        const dayList = [];
        for (let d = 0; d < days; d++) {
          const dayPlaces = names.slice(d * perDay, (d + 1) * perDay);
          dayList.push({
            day: d + 1,
            title: dayPlaces[0] ?? `اليوم ${d + 1}`,
            places: dayPlaces.length ? dayPlaces : [`استكشاف ${exp.country_code} — اليوم ${d + 1}`],
            notes: tier === 'luxury' ? 'خطة فاخرة مقترحة من بيانات تجريبية' : 'خطة اقتصادية مقترحة من بيانات تجريبية',
          });
        }
        return { tier, total_usd: total, days: dayList, seeded: true };
      };
      const patch: Record<string, unknown> = {};
      if (!exp.economy_plan) patch.economy_plan = buildPlan('economy');
      if (!exp.luxury_plan) patch.luxury_plan = buildPlan('luxury');
      const { error: updErr } = await db.from('experiences').update(patch).eq('id', exp.id);
      if (updErr) throw new Error(updErr.message);
      filled++;
    }
    return Response.json({
      ok: true,
      demo_experiences: list.length,
      filled,
      already_had_plans: skipped.length,
      note: 'تم ملء الخطط الناقصة للتجارب التجريبية فقط؛ خطط المستخدمين لم تُمس.',
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'backfillplans failed' }, { status: 500 });
  }
}
