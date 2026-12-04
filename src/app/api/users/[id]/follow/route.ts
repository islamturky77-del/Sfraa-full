export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';

/**
 * POST /api/users/[id]/follow — togglefollow.
 * Toggles the current user's follow on the target user and returns the new
 * state plus the updated follower count. Following yourself is rejected.
 * A new follow inserts a notification row for the followed user.
 */
export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
): Promise<Response> {
  const me = await getSessionUser();
  if (!me) {
    return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  }
  if (me.id === params.id) {
    return Response.json({ ok: false, error: 'لا يمكنك متابعة نفسك' }, { status: 400 });
  }
  const db = getServerClient();
  const { data: target } = await db.from('users').select('id, name').eq('id', params.id).maybeSingle();
  if (!target) {
    return Response.json({ ok: false, error: 'المستخدم غير موجود' }, { status: 404 });
  }

  const { data: existing } = await db
    .from('follows')
    .select('follower_id')
    .eq('follower_id', me.id)
    .eq('following_id', params.id)
    .maybeSingle();

  let following: boolean;
  if (existing) {
    const { error } = await db
      .from('follows')
      .delete()
      .eq('follower_id', me.id)
      .eq('following_id', params.id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    following = false;
  } else {
    const { error } = await db
      .from('follows')
      .insert({ follower_id: me.id, following_id: params.id });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    following = true;
    await db.from('notifications').insert({
      user_id: params.id,
      kind: 'follow',
      title: 'متابع جديد',
      body: `${me.name} بدأ بمتابعتك`,
      ref_id: me.id,
      is_read: false,
    });
  }

  const { count } = await db
    .from('follows')
    .select('follower_id', { count: 'exact', head: true })
    .eq('following_id', params.id);

  return Response.json({ ok: true, following, followers_count: count ?? 0 });
}
