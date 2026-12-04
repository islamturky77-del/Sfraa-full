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

// POST ratedeal (deal_type='souvenir') — one rating per person per deal.
// Body: rating (1-5), comment?, rated_user_id.
// Only the two parties of a SOLD souvenir may rate each other: the seller,
// or a thread participant (the buyer is recorded in the thread by the
// purchase note that buysouvenir writes).
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser();
    const body = (await req.json()) as Record<string, unknown>;
    const rating = Number(body.rating);
    const ratedUserId = String(body.rated_user_id ?? '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return err('التقييم يجب أن يكون من 1 إلى 5');
    if (!ratedUserId) return err('rated_user_id مطلوب');
    if (ratedUserId === me.id) return err('لا يمكنك تقييم نفسك');
    const db = getServerClient();
    const { data: sov, error } = await db.from('souvenirs').select('*').eq('id', params.id).maybeSingle();
    if (error) return err(error.message, 500);
    if (!sov) return err('التذكار غير موجود', 404);
    const row = sov as Record<string, unknown>;
    if (row.status !== 'sold') return err('التقييم متاح فقط بعد إتمام البيع', 409);
    const { data: msgs } = await db.from('souvenir_messages').select('sender_id').eq('souvenir_id', params.id);
    const participants = [...new Set(((msgs ?? []) as Record<string, unknown>[]).map((m) => String(m.sender_id)))];
    const sellerId = String(row.seller_id);
    const raterIsParty = me.id === sellerId || participants.includes(me.id);
    const ratedIsParty = ratedUserId === sellerId || participants.includes(ratedUserId);
    if (!raterIsParty || !ratedIsParty) return err('التقييم متاح فقط لطرفي الصفقة', 403);
    const { data: existing } = await db
      .from('deal_ratings')
      .select('id')
      .eq('deal_type', 'souvenir')
      .eq('deal_id', params.id)
      .eq('rater_id', me.id)
      .maybeSingle();
    if (existing) return err('لقد قيّمت هذه الصفقة بالفعل', 409);
    const { data, error: insErr } = await db
      .from('deal_ratings')
      .insert({
        deal_type: 'souvenir',
        deal_id: params.id,
        rater_id: me.id,
        rated_id: ratedUserId,
        stars: rating,
        body: body.comment ? String(body.comment) : null,
      })
      .select()
      .single();
    if (insErr || !data) return err(insErr?.message ?? 'تعذر حفظ التقييم', 500);
    await notify(ratedUserId, 'deal_rated', `تقييم جديد ${'⭐'.repeat(rating)}`, `${me.name} قيّم تعاملك في صفقة «${String(row.title)}»`, params.id);
    return Response.json({ ok: true, rating: data });
  } catch (e) {
    if (isUnauth(e)) return err('يجب تسجيل الدخول أولاً', 401);
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
