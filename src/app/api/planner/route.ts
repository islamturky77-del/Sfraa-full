export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser, getSessionUser } from '@/lib/auth';
import type { ExperienceRow, TripPlanRow } from '@/lib/types';

// Trip plans live under /api/planner/*:
//   POST /api/planner { action: 'buildtripplan', ... } → buildtripplan (no save)
//   POST /api/planner { action: 'savetripplan', ... }  → savetripplan (persist)
//   GET  /api/planner?id=<id>  → gettripplan (one plan, owner only)
//   GET  /api/planner          → getmytripplans (signed-in user)
//   PUT  /api/planner { id, ... } → updatetripplan (owner only)
//   DELETE /api/planner?id=<id>   → deletetripplan (owner only)
// /api/planner/[id] mirrors GET/PUT/DELETE for a single plan.

type PlanDay = { day: number; title: string; places: string[]; notes?: string; cost_usd?: number | null };

// Extract day-by-day entries from an economy/luxury plan jsonb, tolerating
// the shapes the seed and the publish form produce:
//   { days: [{ day, title, places: [...], notes }] }
//   { days: [{ title, places }] } | [{ places: [...] }] (array of days)
//   { places: [...] } (flat list — split across days)
function extractPlanDays(plan: unknown, days: number, pad = true): PlanDay[] {
  const out: PlanDay[] = [];
  if (!plan) return out;
  const asDay = (raw: unknown, i: number): PlanDay => {
    if (typeof raw === 'string') return { day: i + 1, title: raw, places: [raw] };
    if (raw && typeof raw === 'object') {
      const r = raw as Record<string, unknown>;
      const places = Array.isArray(r.places)
        ? (r.places as unknown[]).map((p) => (typeof p === 'string' ? p : String((p as Record<string, unknown>).name ?? p))).filter(Boolean)
        : [];
      const acts = Array.isArray(r.activities) ? (r.activities as unknown[]).map((a) => String(a)) : [];
      return {
        day: typeof r.day === 'number' ? r.day : i + 1,
        title: String(r.title ?? r.name ?? `اليوم ${i + 1}`),
        places: places.length ? places : acts,
        notes: typeof r.notes === 'string' ? r.notes : undefined,
        cost_usd: typeof r.cost_usd === 'number' ? r.cost_usd : null,
      };
    }
    return { day: i + 1, title: `اليوم ${i + 1}`, places: [] };
  };
  if (Array.isArray(plan)) {
    plan.forEach((d, i) => out.push(asDay(d, i)));
  } else if (typeof plan === 'object') {
    const p = plan as Record<string, unknown>;
    if (Array.isArray(p.days)) p.days.forEach((d, i) => out.push(asDay(d, i)));
    else if (Array.isArray(p.places)) {
      const places = (p.places as unknown[]).map((x) => String(typeof x === 'string' ? x : (x as Record<string, unknown>).name ?? x));
      const perDay = Math.max(1, Math.ceil(places.length / Math.max(1, days)));
      for (let d = 0; d < days; d++) {
        out.push({ day: d + 1, title: `اليوم ${d + 1}`, places: places.slice(d * perDay, (d + 1) * perDay) });
      }
    }
  }
  // Drop content-free days (no title beyond the placeholder, no places).
  const real = out.filter((d) => d.places.length > 0 || !/^اليوم \d+$/.test(d.title.trim()));
  if (!pad) return real;
  // Pad / trim to the requested number of days.
  while (real.length < days) real.push({ day: real.length + 1, title: `اليوم ${real.length + 1}`, places: [] });
  return real.slice(0, Math.max(1, days));
}

function pickTier(exp: ExperienceRow, budgetUsd: number | null): 'economy' | 'luxury' {
  if (budgetUsd === null) return 'economy';
  const eco = exp.economy_total ?? null;
  const lux = exp.luxury_total ?? null;
  if (lux !== null && budgetUsd >= lux) return 'luxury';
  if (eco !== null && budgetUsd < eco && lux !== null) return 'economy';
  if (eco !== null && lux !== null) return Math.abs(budgetUsd - eco) <= Math.abs(budgetUsd - lux) ? 'economy' : 'luxury';
  return 'economy';
}

function scoreFit(exp: ExperienceRow, days: number, budgetUsd: number | null, tier: 'economy' | 'luxury'): number {
  const total = tier === 'luxury' ? exp.luxury_total : exp.economy_total;
  let score = Math.abs((exp.days ?? days) - days) * 8;
  if (budgetUsd !== null && budgetUsd > 0 && total !== null) {
    // Over budget hurts far more than under budget (relative, scale-free).
    score += total > budgetUsd ? ((total - budgetUsd) / budgetUsd) * 100 : ((budgetUsd - total) / budgetUsd) * 10;
  } else if (budgetUsd !== null && total === null) {
    score += 5; // unknown cost is a mild risk when a budget was given
  }
  score -= (exp.rating_avg ?? 0) * 4;
  score -= Math.min(exp.views_count ?? 0, 10000) / 10000 * 2;
  return score;
}

type PooledDay = PlanDay & {
  source_experience_id: string;
  source_experience_title: string;
  tier: 'economy' | 'luxury';
};

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return Response.json({ ok: false, error: 'بيانات غير صالحة' }, { status: 400 });
    const action = String(body.action ?? 'buildtripplan');
    const db = getServerClient();

    if (action === 'buildtripplan') {
      const countryCode = String(body.country_code ?? '').trim().toUpperCase();
      const days = Math.min(Math.max(parseInt(String(body.days ?? '3'), 10) || 3, 1), 30);
      const budgetUsd = body.budget_usd !== undefined && body.budget_usd !== null && body.budget_usd !== ''
        ? Number(body.budget_usd)
        : body.budget_cents !== undefined && body.budget_cents !== null
          ? Number(body.budget_cents) / 100
          : null;
      const budget = Number.isFinite(budgetUsd) ? budgetUsd : null;
      const tierReq = body.tier === 'luxury' ? 'luxury' : body.tier === 'economy' ? 'economy' : null;
      if (!/^[A-Z]{2}$/.test(countryCode)) return Response.json({ ok: false, error: 'رمز الدولة غير صالح' }, { status: 400 });

      const [{ data: exps, error }, { data: countryRow }] = await Promise.all([
        db.from('experiences').select('*').eq('country_code', countryCode),
        db.from('countries').select('code,name_ar,name_en').eq('code', countryCode).maybeSingle(),
      ]);
      if (error) throw new Error(error.message);
      const list = (exps ?? []) as ExperienceRow[];
      const countryName = (countryRow as { name_ar?: string } | null)?.name_ar ?? countryCode;

      if (list.length === 0) {
        // Honest empty state + deterministic suggestions (countries that DO
        // have experiences, most first, code as tiebreak) instead of a dead
        // 404 — the planner page renders these as one-tap alternatives.
        const { data: all } = await db.from('experiences').select('country_code');
        const counts = new Map<string, number>();
        for (const r of (all ?? []) as { country_code: string }[]) {
          counts.set(r.country_code, (counts.get(r.country_code) ?? 0) + 1);
        }
        const topCodes = [...counts.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 6);
        const { data: sugCountries } = topCodes.length
          ? await db.from('countries').select('code,name_ar,name_en').in('code', topCodes.map(([c]) => c))
          : { data: [] };
        const nameByCode = new Map(
          ((sugCountries ?? []) as { code: string; name_ar: string; name_en: string }[]).map((c) => [c.code, c]),
        );
        return Response.json({
          ok: true,
          plan: null,
          empty: true,
          message: `لا توجد تجارب منشورة عن ${countryName} بعد — جرّب دولة من اللي عليها تجارب حقيقية:`,
          suggestions: topCodes.map(([code, count]) => ({
            code,
            name_ar: nameByCode.get(code)?.name_ar ?? code,
            name_en: nameByCode.get(code)?.name_en ?? code,
            experience_count: count,
          })),
        });
      }

      // Deterministic ranking: same inputs -> same plan, always.
      const ranked = list
        .map((e) => {
          const tier = tierReq ?? pickTier(e, budget);
          return { exp: e, tier, score: scoreFit(e, days, budget, tier) };
        })
        .sort((a, b) => a.score - b.score || a.exp.id.localeCompare(b.exp.id));
      const best = ranked[0];

      // Pool real day entries from the ranked experiences (best first).
      // A coherent single-experience plan wins when it covers all days;
      // otherwise later experiences fill the remaining days. Places are
      // de-duplicated so the same sight never appears twice.
      const seenPlaces = new Set<string>();
      const pool: PooledDay[] = [];
      for (const r of ranked) {
        const planJson = r.tier === 'luxury' ? r.exp.luxury_plan : r.exp.economy_plan;
        const total = r.tier === 'luxury' ? r.exp.luxury_total : r.exp.economy_total;
        const realDays = extractPlanDays(planJson, r.exp.days ?? days, false);
        const perDay = total !== null
          ? Math.round(total / Math.max(1, r.exp.days ?? realDays.length ?? days))
          : null;
        const entries: PlanDay[] = realDays.length > 0
          ? realDays
          : [{
              day: 1,
              title: r.exp.city ? `استكشاف ${r.exp.city}` : r.exp.title,
              places: [r.exp.city ?? r.exp.title].filter(Boolean) as string[],
              notes: r.exp.tip ?? r.exp.best_time ?? undefined,
              cost_usd: perDay,
            }];
        for (const d of entries) {
          const key = d.places.map((x) => x.trim().toLowerCase()).sort().join('|') || d.title.trim().toLowerCase();
          if (seenPlaces.has(key)) continue;
          seenPlaces.add(key);
          pool.push({
            ...d,
            cost_usd: d.cost_usd ?? perDay,
            source_experience_id: r.exp.id,
            source_experience_title: r.exp.title,
            tier: r.tier,
          });
        }
        if (pool.length >= days && r === best) break;
      }

      const itinerary: PooledDay[] = [];
      for (let i = 0; i < days; i++) {
        if (i < pool.length) {
          itinerary.push({ ...pool[i], day: i + 1 });
        } else {
          // More days requested than real plan-days exist: revisit the best
          // source's area as a free-exploration day, clearly labelled —
          // never invent sights.
          const src = pool[i % pool.length];
          itinerary.push({
            ...src,
            day: i + 1,
            title: `يوم حر حول: ${src.title}`,
            notes: [src.notes, 'يوم إضافي للاستكشاف الحر وإعادة زيارة ما أعجبك — من نفس التجربة المصدر.']
              .filter(Boolean).join(' '),
          });
        }
      }

      const knownCosts = itinerary.map((d) => d.cost_usd).filter((c): c is number => typeof c === 'number');
      const totalUsd = knownCosts.length ? knownCosts.reduce((s, c) => s + c, 0) : null;
      const sources = [...new Map(
        itinerary.map((d) => [d.source_experience_id, { id: d.source_experience_id, title: d.source_experience_title }]),
      ).values()];

      return Response.json({
        ok: true,
        empty: false,
        plan: {
          country_code: countryCode,
          country_name: countryName,
          days,
          budget_usd: budget,
          tier: best.tier,
          total_usd: totalUsd,
          estimate_partial: knownCosts.length < itinerary.length,
          within_budget: budget !== null && totalUsd !== null ? totalUsd <= budget : null,
          source_experience_id: best.exp.id,
          source_experience_title: best.exp.title,
          sources,
          itinerary,
        },
        alternatives: ranked.slice(1, 4).map((r) => ({
          id: r.exp.id, title: r.exp.title, tier: r.tier,
          days: r.exp.days, rating_avg: r.exp.rating_avg,
          total_usd: r.tier === 'luxury' ? r.exp.luxury_total : r.exp.economy_total,
        })),
      });
    }

    if (action === 'savetripplan') {
      const me = await requireUser();
      const countryCode = String(body.country_code ?? '').trim().toUpperCase();
      const days = Math.min(Math.max(parseInt(String(body.days ?? '3'), 10) || 3, 1), 30);
      const budgetCents = body.budget_cents !== undefined && body.budget_cents !== null
        ? Math.round(Number(body.budget_cents))
        : body.budget_usd !== undefined && body.budget_usd !== null
          ? Math.round(Number(body.budget_usd) * 100)
          : 0;
      if (!/^[A-Z]{2}$/.test(countryCode)) return Response.json({ ok: false, error: 'رمز الدولة غير صالح' }, { status: 400 });
      const planJson = (body.plan_json ?? body.plan ?? body.itinerary ?? null) as Record<string, unknown> | null;
      const { data, error } = await db.from('trip_plans').insert({
        user_id: me.id,
        country_code: countryCode,
        days,
        budget_cents: Number.isFinite(budgetCents) ? budgetCents : 0,
        tier: body.tier ? String(body.tier) : null,
        title: body.title ? String(body.title) : null,
        notes: body.notes ? String(body.notes) : null,
        plan_json: planJson,
      }).select().single();
      if (error) throw new Error(error.message);
      return Response.json({ ok: true, trip_plan: data as TripPlanRow });
    }

    return Response.json({ ok: false, error: `إجراء غير معروف: ${action}` }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'planner failed' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const me = await getSessionUser().catch(() => null);
    const db = getServerClient();
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (id) {
      // gettripplan — one plan; private to its owner.
      const { data, error } = await db.from('trip_plans').select('*').eq('id', id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return Response.json({ ok: false, error: 'الخطة غير موجودة' }, { status: 404 });
      const plan = data as TripPlanRow;
      if (!me || plan.user_id !== me.id) return Response.json({ ok: false, error: 'هذه الخطة خاصة بصاحبها' }, { status: 403 });
      return Response.json({ ok: true, trip_plan: plan });
    }
    // getmytripplans
    if (!me) return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    const { data, error } = await db.from('trip_plans').select('*').eq('user_id', me.id).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, trip_plans: (data ?? []) as TripPlanRow[] });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'planner failed' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const me = await requireUser();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return Response.json({ ok: false, error: 'بيانات غير صالحة' }, { status: 400 });
    const id = String(body.id ?? '');
    if (!id) return Response.json({ ok: false, error: 'معرّف الخطة مطلوب' }, { status: 400 });
    const db = getServerClient();
    const { data: existing } = await db.from('trip_plans').select('*').eq('id', id).maybeSingle();
    if (!existing) return Response.json({ ok: false, error: 'الخطة غير موجودة' }, { status: 404 });
    if ((existing as TripPlanRow).user_id !== me.id) return Response.json({ ok: false, error: 'لا يمكنك تعديل خطة شخص آخر' }, { status: 403 });
    const patch: Record<string, unknown> = {};
    if (body.country_code) patch.country_code = String(body.country_code).toUpperCase();
    if (body.days !== undefined) patch.days = Math.min(Math.max(parseInt(String(body.days), 10) || 1, 1), 30);
    if (body.budget_cents !== undefined) patch.budget_cents = Math.round(Number(body.budget_cents));
    if (body.tier !== undefined) patch.tier = body.tier ? String(body.tier) : null;
    if (body.title !== undefined) patch.title = body.title ? String(body.title) : null;
    if (body.notes !== undefined) patch.notes = body.notes ? String(body.notes) : null;
    if (body.plan_json !== undefined) patch.plan_json = body.plan_json;
    const { data, error } = await db.from('trip_plans').update(patch).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, trip_plan: data as TripPlanRow });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'updatetripplan failed' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const me = await requireUser();
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) return Response.json({ ok: false, error: 'معرّف الخطة مطلوب' }, { status: 400 });
    const db = getServerClient();
    const { data: existing } = await db.from('trip_plans').select('user_id').eq('id', id).maybeSingle();
    if (!existing) return Response.json({ ok: false, error: 'الخطة غير موجودة' }, { status: 404 });
    if ((existing as { user_id: string }).user_id !== me.id) return Response.json({ ok: false, error: 'لا يمكنك حذف خطة شخص آخر' }, { status: 403 });
    const { error } = await db.from('trip_plans').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, deleted: true });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'deletetripplan failed' }, { status: 500 });
  }
}
