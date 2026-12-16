import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';
import { isMissingNotificationsTable, syncDerivedNotifications } from '@/lib/notifications';
import type { NotificationRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

// GET getnotifications — newest first. Before listing, derived notifications
// (this week's challenge, new experiences in followed countries) are
// materialized once each. If the notifications table is not in the live DB
// yet, returns an empty list with table_missing instead of failing — run
// supabase/migrations/20261217_notifications.sql to enable the center.
export async function GET(req: NextRequest) {
  try {
    const params = new URL(req.url).searchParams;
    const action = params.get('action') || 'getnotifications';
    if (action !== 'getnotifications') return err('إجراء غير معروف');
    const user = await requireUser();
    const db = getServerClient();
    const limit = Math.min(Math.max(parseInt(params.get('limit') ?? '100', 10) || 100, 1), 100);

    await syncDerivedNotifications(db, user.id);

    const { data, error } = await db
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) {
      if (isMissingNotificationsTable(error)) {
        return Response.json({ ok: true, notifications: [], unread_count: 0, table_missing: true });
      }
      throw new Error(error.message);
    }
    const rows = (data ?? []) as NotificationRow[];
    // True unread total, not just within the returned page.
    const { count, error: countError } = await db
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    const unread = countError ? rows.filter((n) => !n.is_read).length : (count ?? 0);
    return Response.json({ ok: true, notifications: rows, unread_count: unread });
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
    const ids = Array.isArray(body.ids) ? (body.ids as unknown[]).map(String).filter(Boolean).slice(0, 200) : [];
    let query = db.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    if (ids.length > 0) query = query.in('id', ids);
    const { data, error } = await query.select('id');
    if (error) {
      if (isMissingNotificationsTable(error)) {
        return Response.json({ ok: true, marked: false, marked_count: 0, table_missing: true });
      }
      throw new Error(error.message);
    }
    return Response.json({ ok: true, marked: true, marked_count: (data ?? []).length });
  } catch (e) {
    if (e instanceof Error && e.message === 'UNAUTHENTICATED') return err('سجّل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
