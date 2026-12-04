export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { requireUser, getSessionUser } from '@/lib/auth';
import type { TripPlanRow } from '@/lib/types';

// /api/planner/[id] — mirrors the single-plan CRUD from /api/planner:
//   GET gettripplan, PUT updatetripplan, DELETE deletetripplan (owner only).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await getSessionUser().catch(() => null);
    const db = getServerClient();
    const { data, error } = await db.from('trip_plans').select('*').eq('id', params.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return Response.json({ ok: false, error: 'الخطة غير موجودة' }, { status: 404 });
    const plan = data as TripPlanRow;
    if (!me || plan.user_id !== me.id) return Response.json({ ok: false, error: 'هذه الخطة خاصة بصاحبها' }, { status: 403 });
    return Response.json({ ok: true, trip_plan: plan });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'gettripplan failed' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const db = getServerClient();
    const { data: existing } = await db.from('trip_plans').select('*').eq('id', params.id).maybeSingle();
    if (!existing) return Response.json({ ok: false, error: 'الخطة غير موجودة' }, { status: 404 });
    if ((existing as TripPlanRow).user_id !== me.id) return Response.json({ ok: false, error: 'لا يمكنك تعديل خطة شخص آخر' }, { status: 403 });
    const patch: Record<string, unknown> = {};
    if (body?.country_code) patch.country_code = String(body.country_code).toUpperCase();
    if (body?.days !== undefined) patch.days = Math.min(Math.max(parseInt(String(body.days), 10) || 1, 1), 30);
    if (body?.budget_cents !== undefined) patch.budget_cents = Math.round(Number(body.budget_cents));
    if (body?.tier !== undefined) patch.tier = body.tier ? String(body.tier) : null;
    if (body?.title !== undefined) patch.title = body.title ? String(body.title) : null;
    if (body?.notes !== undefined) patch.notes = body.notes ? String(body.notes) : null;
    if (body?.plan_json !== undefined) patch.plan_json = body.plan_json;
    const { data, error } = await db.from('trip_plans').update(patch).eq('id', params.id).select().single();
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, trip_plan: data as TripPlanRow });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'updatetripplan failed' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data: existing } = await db.from('trip_plans').select('user_id').eq('id', params.id).maybeSingle();
    if (!existing) return Response.json({ ok: false, error: 'الخطة غير موجودة' }, { status: 404 });
    if ((existing as { user_id: string }).user_id !== me.id) return Response.json({ ok: false, error: 'لا يمكنك حذف خطة شخص آخر' }, { status: 403 });
    const { error } = await db.from('trip_plans').delete().eq('id', params.id);
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, deleted: true });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'deletetripplan failed' }, { status: 500 });
  }
}
