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

async function notify(userId: string, kind: string, title: string, body: string | null, refId: string | null) {
  const db = getServerClient();
  await db.from('notifications').insert({ user_id: userId, kind, title, body, ref_id: refId, is_read: false });
}

async function threadParticipantIds(db: ReturnType<typeof getServerClient>, souvenirId: string): Promise<string[]> {
  const { data } = await db.from('souvenir_messages').select('sender_id').eq('souvenir_id', souvenirId);
  return [...new Set(((data ?? []) as Record<string, unknown>[]).map((m) => String(m.sender_id)))];
}

// GET getsouvenirthread — seller or a thread participant only.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const db = getServerClient();
    const { data: sov, error } = await db.from('souvenirs').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!sov) return err('التذكار غير موجود', 404);
    const row = sov as Record<string, unknown>;
    const participants = await threadParticipantIds(db, params.id);
    const allowed = String(row.seller_id) === me.id || participants.includes(me.id);
    if (!allowed) return err('هذه المحادثة خاصة بين البائع والمشتري', 403);
    const { data: msgs, error: mErr } = await db
      .from('souvenir_messages')
      .select('*')
      .eq('souvenir_id', params.id)
      .order('created_at', { ascending: true });
    if (mErr) return err(mErr.message, 500);
    const list = (msgs ?? []) as Record<string, unknown>[];
    const senderIds = [...new Set(list.map((m) => String(m.sender_id)))];
    let senders: Record<string, { name: string; username: string }> = {};
    if (senderIds.length > 0) {
      const { data: users } = await db.from('users').select('id, name, username').in('id', senderIds);
      for (const u of (users ?? []) as Record<string, unknown>[]) {
        senders[String(u.id)] = { name: String(u.name ?? ''), username: String(u.username ?? '') };
      }
    }
    return Response.json({
      ok: true,
      souvenir: row,
      messages: list.map((m) => ({ ...m, sender: senders[String(m.sender_id)] ?? null })),
    });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}

// POST sendsouvenirmessage — buyer/seller: any signed-in member may write
// to the seller; the seller's replies go to the other participants.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const text = String(body.body ?? body.message ?? '').trim();
    if (!text) return err('نص الرسالة مطلوب');
    const db = getServerClient();
    const { data: sov, error } = await db.from('souvenirs').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!sov) return err('التذكار غير موجود', 404);
    const row = sov as Record<string, unknown>;
    const { data, error: insErr } = await db
      .from('souvenir_messages')
      .insert({ souvenir_id: params.id, sender_id: me.id, body: text })
      .select()
      .single();
    if (insErr || !data) return err(insErr?.message ?? 'تعذر إرسال الرسالة', 500);
    if (String(row.seller_id) === me.id) {
      // Seller replying: notify the other thread participants.
      const others = (await threadParticipantIds(db, params.id)).filter((id) => id !== me.id);
      for (const id of others) {
        await notify(id, 'souvenir_message', `رد من بائع «${String(row.title)}»`, text, params.id);
      }
    } else {
      await notify(
        String(row.seller_id),
        'souvenir_message',
        `رسالة جديدة عن «${String(row.title)}»`,
        `${me.name}: ${text}`,
        params.id,
      );
    }
    return Response.json({ ok: true, message: data });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
