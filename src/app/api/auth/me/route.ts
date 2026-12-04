export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getSessionUser, publicUser } from '@/lib/auth';

/** GET /api/auth/me — current session user (getme), or { ok: false }. */
export async function GET(): Promise<Response> {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ ok: false, error: 'غير مسجّل الدخول' }, { status: 401 });
  }
  return Response.json({ ok: true, user: publicUser(user) });
}
