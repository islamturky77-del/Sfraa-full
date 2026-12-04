import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

function isUnauth(e: unknown): boolean {
  return e instanceof Error && e.message === 'UNAUTHENTICATED';
}

// GET getuserdealratings — ratings RECEIVED by a user across both deal types.
// Query: ?user_id=<uuid>
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const userId = url.searchParams.get('user_id') || '';
    if (!userId) return err('user_id مطلوب');
    const db = getServerClient();
    const { data, error } = await db
      .from('deal_ratings')
      .select('*')
      .eq('rated_id', userId)
      .order('created_at', { ascending: false });
    if (error) return err(error.message, 500);
    const rows = (data ?? []) as Record<string, unknown>[];
    const raterIds = [...new Set(rows.map((r) => String(r.rater_id)))];
    let raters: Record<string, { name: string; username: string }> = {};
    if (raterIds.length > 0) {
      const { data: users } = await db.from('users').select('id, name, username').in('id', raterIds);
      for (const u of (users ?? []) as Record<string, unknown>[]) {
        raters[String(u.id)] = { name: String(u.name ?? ''), username: String(u.username ?? '') };
      }
    }
    const avg = rows.length > 0 ? rows.reduce((s, r) => s + Number(r.rating), 0) / rows.length : null;
    return Response.json({
      ok: true,
      user_id: userId,
      count: rows.length,
      average: avg === null ? null : Math.round(avg * 10) / 10,
      ratings: rows.map((r) => ({ ...r, rater: raters[String(r.rater_id)] ?? null })),
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
