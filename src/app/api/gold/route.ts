import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import {
  GOLD_CLUB_CONSULT_DISCOUNT,
  GOLD_CLUB_MONTHLY_CENTS,
  REFERRAL_REWARD_RATE,
  formatUsd,
} from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Gold Club — TEST MODE only: no real payment gateway is connected.
 * A membership row in gold_memberships is the gold badge; joining costs
 * GOLD_CLUB_MONTHLY_CENTS ($9.99) for one month, and renewing while
 * active extends ends_at by one month.
 */

interface Offer {
  id: string;
  category: 'trips' | 'flights' | 'hotels' | 'restaurants';
  category_ar: string;
  title: string;
  title_ar: string;
  discount: string;
  code: string;
}

// Member offers — the discount CODES are revealed to members only
// (non-members get code: null). Static list, as in the original app.
const OFFERS: Offer[] = [
  { id: 'trip-greece', category: 'trips', category_ar: 'رحلات جماعية', title: 'Greece group trip', title_ar: 'رحلة اليونان الجماعية', discount: 'خصم 15%', code: 'GOLD-TRIP15' },
  { id: 'trip-santorini', category: 'trips', category_ar: 'رحلات جماعية', title: 'Santorini sunset tour', title_ar: 'جولة سانتوريني وقت الغروب', discount: 'خصم 10%', code: 'GOLD-SANTORINI10' },
  { id: 'flight-cairo', category: 'flights', category_ar: 'طيران', title: 'Cairo – Istanbul flights', title_ar: 'رحلات القاهرة – إسطنبول', discount: 'خصم 12%', code: 'GOLD-FLY12' },
  { id: 'flight-dubai', category: 'flights', category_ar: 'طيران', title: 'Dubai weekend flights', title_ar: 'رحلات دبي لعطلة نهاية الأسبوع', discount: 'خصم 8%', code: 'GOLD-FLY08' },
  { id: 'hotel-marrakech', category: 'hotels', category_ar: 'فنادق', title: 'Marrakech riads', title_ar: 'رياضات مراكش', discount: 'خصم 20%', code: 'GOLD-RIAD20' },
  { id: 'hotel-kyoto', category: 'hotels', category_ar: 'فنادق', title: 'Kyoto machiya stays', title_ar: 'إقامات كيوتو التقليدية', discount: 'خصم 15%', code: 'GOLD-KYOTO15' },
  { id: 'rest-cairo', category: 'restaurants', category_ar: 'مطاعم', title: 'Cairo Nile restaurants', title_ar: 'مطاعم النيل في القاهرة', discount: 'خصم 10%', code: 'GOLD-NILE10' },
  { id: 'rest-istanbul', category: 'restaurants', category_ar: 'مطاعم', title: 'Istanbul Bosphorus restaurants', title_ar: 'مطاعم البوسفور في إسطنبول', discount: 'خصم 10%', code: 'GOLD-BOS10' },
];

const BENEFITS = [
  'شارة ذهبية على ملفك وتجاربك',
  `خصم ${Math.round(GOLD_CLUB_CONSULT_DISCOUNT * 100)}% على الاستشارات مع المسافرين الموثّقين`,
  'أكواد خصم حصرية على الرحلات والطيران والفنادق والمطاعم',
  'محتوى حصري من أفضل المسافرين الموثّقين',
  'أولوية في الظهور في قوائم المسافرين',
];

interface MembershipRow {
  id: string;
  user_id: string;
  status: string;
  starts_at: string;
  ends_at: string;
  created_at: string;
}

function isActive(m: MembershipRow | null): boolean {
  return !!m && m.status === 'active' && new Date(m.ends_at).getTime() > Date.now();
}

async function getMembership(db: ReturnType<typeof getServerClient>, userId: string) {
  const { data } = await db
    .from('gold_memberships')
    .select('*')
    .eq('user_id', userId)
    .order('ends_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as MembershipRow | null) ?? null;
}

/**
 * getgoldclub — price, membership state, member offers (codes only for
 * members), and exclusive content: top verified travelers by total views.
 */
export async function GET() {
  try {
    const user = await getSessionUser();
    const db = getServerClient();
    const membership = user ? await getMembership(db, user.id) : null;
    const member = isActive(membership);

    // Exclusive content: top verified travelers ranked by total views.
    const { data: exps } = await db
      .from('experiences')
      .select('author_id, views_count, title')
      .order('views_count', { ascending: false })
      .limit(50);
    const byAuthor = new Map<string, { views: number; top_title: string }>();
    for (const e of (exps ?? []) as { author_id: string; views_count: number; title: string }[]) {
      const cur = byAuthor.get(e.author_id);
      if (cur) cur.views += e.views_count || 0;
      else byAuthor.set(e.author_id, { views: e.views_count || 0, top_title: e.title });
    }
    const topIds = [...byAuthor.entries()]
      .sort((a, b) => b[1].views - a[1].views)
      .slice(0, 5)
      .map(([id]) => id);
    let topTravelers: { id: string; name: string; username: string; total_views: number; top_experience: string }[] = [];
    if (topIds.length > 0) {
      const { data: users } = await db
        .from('users')
        .select('id, name, username, is_verified')
        .in('id', topIds)
        .eq('is_verified', true);
      const order = new Map(topIds.map((id, i) => [id, i]));
      topTravelers = ((users ?? []) as { id: string; name: string; username: string; is_verified: boolean }[])
        .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99))
        .map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          total_views: byAuthor.get(u.id)?.views ?? 0,
          top_experience: byAuthor.get(u.id)?.top_title ?? '',
        }));
    }

    return Response.json({
      ok: true,
      test_mode: true,
      monthly_price_cents: GOLD_CLUB_MONTHLY_CENTS,
      monthly_price: formatUsd(GOLD_CLUB_MONTHLY_CENTS),
      consult_discount: GOLD_CLUB_CONSULT_DISCOUNT,
      benefits: BENEFITS,
      is_member: member,
      membership: membership
        ? { id: membership.id, status: membership.status, starts_at: membership.starts_at, ends_at: membership.ends_at, active: member }
        : null,
      offers: OFFERS.map((o) => ({ ...o, code: member ? o.code : null })),
      exclusive_content: topTravelers,
      note: member
        ? 'أنت عضو ذهبي — الأكواد ظاهرة لك فقط.'
        : 'انضم للنادي الذهبي لعرض أكواد الخصم والمحتوى الحصري (وضع تجريبي — لا يوجد دفع حقيقي).',
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}

/**
 * joingoldclub — test-mode one-month subscription. Renewing while active
 * extends ends_at by one month. On a FIRST join, if the user was invited
 * (referred_by), the referrer earns 10% of the price in their ledger
 * (kind 'referral') — once only.
 */
export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
    const db = getServerClient();
    const now = new Date();
    const existing = await getMembership(db, user.id);
    const active = isActive(existing);

    let membership: MembershipRow;
    if (active && existing) {
      const ends = new Date(existing.ends_at);
      ends.setMonth(ends.getMonth() + 1);
      const { data, error } = await db
        .from('gold_memberships')
        .update({ ends_at: ends.toISOString() })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error || !data) return Response.json({ ok: false, error: error?.message ?? 'تعذّر التجديد' }, { status: 500 });
      membership = data as MembershipRow;
    } else {
      const ends = new Date(now);
      ends.setMonth(ends.getMonth() + 1);
      const { data, error } = await db
        .from('gold_memberships')
        .insert({
          user_id: user.id,
          status: 'active',
          starts_at: now.toISOString(),
          ends_at: ends.toISOString(),
        })
        .select('*')
        .single();
      if (error || !data) return Response.json({ ok: false, error: error?.message ?? 'تعذّر الاشتراك' }, { status: 500 });
      membership = data as MembershipRow;

      // First payment → referral reward for the inviter (once).
      if (user.referred_by) {
        const { data: prior } = await db
          .from('earnings_ledger')
          .select('id')
          .eq('user_id', user.referred_by)
          .eq('kind', 'referral')
          .eq('ref_id', user.id)
          .limit(1);
        if (!prior || prior.length === 0) {
          const reward = Math.round(GOLD_CLUB_MONTHLY_CENTS * REFERRAL_REWARD_RATE);
          await db.from('earnings_ledger').insert({
            user_id: user.referred_by,
            kind: 'referral',
            amount_cents: reward,
            ref_id: user.id,
          });
          await db.from('notifications').insert({
            user_id: user.referred_by,
            kind: 'referral',
            title: 'مكافأة إحالة جديدة',
            body: `انضم ${user.name} للنادي الذهبي — أُضيفت لك مكافأة ${formatUsd(reward)} (وضع تجريبي).`,
            ref_id: user.id,
          });
        }
      }
    }

    return Response.json({
      ok: true,
      test_mode: true,
      renewed: active,
      is_member: true,
      membership: {
        id: membership.id,
        status: membership.status,
        starts_at: membership.starts_at,
        ends_at: membership.ends_at,
        active: true,
      },
      note: active
        ? 'تم تجديد اشتراكك الذهبي شهراً إضافياً (وضع تجريبي).'
        : 'أهلاً بك في النادي الذهبي! اشتراك شهر واحد (وضع تجريبي — لا يوجد دفع حقيقي).',
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
