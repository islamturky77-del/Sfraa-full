import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireAdmin(): Promise<UserRow | null> {
  const user = await getSessionUser();
  return user && user.is_admin ? user : null;
}

/**
 * list users (admin dashboard) — basic stats per user: experiences count
 * and total views, so the admin sees who is actually publishing.
 */
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: 'هذه الصفحة للمشرفين فقط' }, { status: 403 });
    const db = getServerClient();
    const { data: users, error } = await db
      .from('users')
      .select('id, email, name, username, role, is_admin, is_verified, points, referral_code, created_at')
      .order('created_at', { ascending: false });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

    const { data: exps } = await db.from('experiences').select('author_id, views_count');
    const stats = new Map<string, { experiences: number; views: number }>();
    for (const e of (exps ?? []) as { author_id: string; views_count: number }[]) {
      const cur = stats.get(e.author_id) ?? { experiences: 0, views: 0 };
      cur.experiences += 1;
      cur.views += e.views_count || 0;
      stats.set(e.author_id, cur);
    }

    return Response.json({
      ok: true,
      total: (users ?? []).length,
      users: ((users ?? []) as Record<string, unknown>[]).map((u) => ({
        ...u,
        experiences: stats.get(u.id as string)?.experiences ?? 0,
        total_views: stats.get(u.id as string)?.views ?? 0,
      })),
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}

/**
 * setuseradmin — grant or revoke admin by email (admin only).
 * An admin cannot revoke their own admin rights.
 */
export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: 'هذه الصفحة للمشرفين فقط' }, { status: 403 });
    const body = (await req.json().catch(() => ({}))) as { email?: unknown; is_admin?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const isAdmin = body.is_admin === true;
    if (!email) return Response.json({ ok: false, error: 'البريد الإلكتروني مطلوب' }, { status: 400 });
    if (email === admin.email.toLowerCase() && !isAdmin) {
      return Response.json({ ok: false, error: 'لا يمكنك سحب صلاحية المشرف من نفسك' }, { status: 400 });
    }
    const db = getServerClient();
    const { data, error } = await db
      .from('users')
      .update({ is_admin: isAdmin })
      .eq('email', email)
      .select('id, email, name, username, is_admin')
      .maybeSingle();
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    if (!data) return Response.json({ ok: false, error: 'لا يوجد مستخدم بهذا البريد' }, { status: 404 });
    return Response.json({
      ok: true,
      user: data,
      message: isAdmin ? `أصبح ${email} مشرفاً` : `تم سحب صلاحية المشرف من ${email}`,
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
