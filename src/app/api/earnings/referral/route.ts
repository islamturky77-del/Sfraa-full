import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { GOLD_CLUB_MONTHLY_CENTS, REFERRAL_REWARD_RATE, formatUsd } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * getreferralinfo — the user's referral code, how many members they
 * invited, and the rewards earned: 10% of each invited member's first
 * payment (REFERRAL_REWARD_RATE). Rewards are credited to the ledger
 * (kind 'referral') when the invited member makes their first payment
 * (currently: joining the Gold Club — see /api/gold).
 * All money is TEST MODE.
 */
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
    const db = getServerClient();

    const { data: refs } = await db
      .from('referrals')
      .select('*')
      .eq('referrer_id', user.id)
      .order('created_at', { ascending: false });
    const referralRows = (refs ?? []) as {
      id: string;
      referrer_id: string;
      referred_id: string;
      created_at: string;
    }[];
    const invitedIds = referralRows.map((r) => r.referred_id);

    let invited: { id: string; name: string; username: string; created_at: string }[] = [];
    if (invitedIds.length > 0) {
      const { data: users } = await db
        .from('users')
        .select('id, name, username, created_at')
        .in('id', invitedIds);
      invited = (users ?? []) as typeof invited;
    }
    const invitedById = new Map(invited.map((u) => [u.id, u]));

    // First payment per invited member: an active/ever Gold membership
    // counts as a first payment of GOLD_CLUB_MONTHLY_CENTS (test mode).
    let goldMembers: { user_id: string }[] = [];
    if (invitedIds.length > 0) {
      const { data: memberships } = await db
        .from('gold_memberships')
        .select('user_id')
        .in('user_id', invitedIds);
      goldMembers = (memberships ?? []) as typeof goldMembers;
    }
    const paidIds = new Set(goldMembers.map((m) => m.user_id));
    const rewardPerFirstPayment = Math.round(GOLD_CLUB_MONTHLY_CENTS * REFERRAL_REWARD_RATE);

    const invitedDetail = referralRows.map((r) => {
      const u = invitedById.get(r.referred_id);
      const paid = paidIds.has(r.referred_id);
      return {
        id: r.referred_id,
        name: u?.name ?? '—',
        username: u?.username ?? '—',
        joined_at: u?.created_at ?? r.created_at,
        first_payment_cents: paid ? GOLD_CLUB_MONTHLY_CENTS : 0,
        reward_cents: paid ? rewardPerFirstPayment : 0,
        reward: formatUsd(paid ? rewardPerFirstPayment : 0),
      };
    });

    // Actually credited rewards (ledger kind 'referral').
    const { data: ledger } = await db
      .from('earnings_ledger')
      .select('amount_cents')
      .eq('user_id', user.id)
      .eq('kind', 'referral');
    const rewardsEarned = ((ledger ?? []) as { amount_cents: number }[]).reduce(
      (s, r) => s + r.amount_cents,
      0,
    );

    return Response.json({
      ok: true,
      test_mode: true,
      referral_code: user.referral_code,
      invited_count: referralRows.length,
      invited: invitedDetail,
      reward_rate: REFERRAL_REWARD_RATE,
      reward_per_first_payment_cents: rewardPerFirstPayment,
      reward_per_first_payment: formatUsd(rewardPerFirstPayment),
      rewards_earned_cents: rewardsEarned,
      rewards_earned: formatUsd(rewardsEarned),
      note: 'المكافأة 10% من أول دفعة لكل عضو تدعوه — تُضاف للرصيد عند أول اشتراك ذهبي له (وضع تجريبي).',
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
