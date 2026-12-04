import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import type { NotificationRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

// GET getnotifications — newest first.
export async function GET(req: NextRequest) {
  try {
    const action = new URL(req.url).searchParams.get('action') || 'getnotifications';
    if (action !== 'getnotifications') return err('إجراء غير معروف');
    const user = await requireUser();
    const db = getServerClient();
    const { data, error } = await db
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as NotificationRow[];
    return Response.json({ ok: true, notifications: rows, unread_count: rows.filter((n) => !n.is_read).length });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST marknotificationsread — all unread, or only the given ids.
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? 'marknotificationsread');
    if (action !== 'marknotificationsread') return err('إجراء غير معروف');
    const user = await requireUser();
    const db = getServerClient();
    const ids = Array.isArray(body.ids) ? (body.ids as unknown[]).map(String).filter(Boolean) : [];
    let query = db.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    if (ids.length > 0) query = query.in('id', ids);
    const { error } = await query;
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, marked: true });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
