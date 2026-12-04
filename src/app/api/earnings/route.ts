import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { MIN_WITHDRAWAL_CENTS, VIEW_RATE_PER_1000, formatUsd, viewEarningsCents } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TIP_KINDS = ['gift', 'tip'];

/**
 * getearnings — earnings dashboard data for the signed-in user.
 * - unique views: rows in experience_views for the user's own experiences
 *   (unique per visitor per day by the DB constraint).
 * - view revenue: (uniqueViews / 1000) * $5, via viewEarningsCents.
 * - tips: ledger rows kind 'gift' / 'tip' (sendgift/sendtip are owned by
 *   the MARKET batch under /api/earnings/gifts — this route only reads).
 * - balance: sum of ALL earnings_ledger rows for the user.
 * All money is TEST MODE — no real payment gateway is involved.
 */
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
    const db = getServerClient();

    const { data: myExperiences } = await db
      .from('experiences')
      .select('id, views_count')
      .eq('author_id', user.id);
    const expIds = (myExperiences ?? []).map((e) => e.id as string);
    const viewsCountSum = (myExperiences ?? []).reduce(
      (s, e) => s + ((e.views_count as number) || 0),
      0,
    );

    let uniqueViews = 0;
    if (expIds.length > 0) {
      const { count } = await db
        .from('experience_views')
        .select('*', { count: 'exact', head: true })
        .in('experience_id', expIds);
      uniqueViews = count ?? 0;
      // Fall back to the denormalised counter if no per-view rows exist yet
      // (e.g. data seeded only with views_count).
      if (uniqueViews === 0) uniqueViews = viewsCountSum;
    }

    const { data: ledger } = await db
      .from('earnings_ledger')
      .select('kind, amount_cents')
      .eq('user_id', user.id);
    const rows = (ledger ?? []) as { kind: string; amount_cents: number }[];
    const balance = rows.reduce((s, r) => s + r.amount_cents, 0);
    const tips = rows.filter((r) => TIP_KINDS.includes(r.kind)).reduce((s, r) => s + r.amount_cents, 0);
    const referralRewards = rows
      .filter((r) => r.kind === 'referral')
      .reduce((s, r) => s + r.amount_cents, 0);
    const viewRevenue = viewEarningsCents(uniqueViews);

    const { data: withdrawals } = await db
      .from('withdrawals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    return Response.json({
      ok: true,
      test_mode: true,
      views: uniqueViews,
      views_count_sum: viewsCountSum,
      view_rate_per_1000_usd: VIEW_RATE_PER_1000,
      view_revenue_cents: viewRevenue,
      view_revenue: formatUsd(viewRevenue),
      tips_cents: tips,
      tips: formatUsd(tips),
      referral_rewards_cents: referralRewards,
      balance_cents: balance,
      balance: formatUsd(balance),
      min_withdrawal_cents: MIN_WITHDRAWAL_CENTS,
      min_withdrawal: formatUsd(MIN_WITHDRAWAL_CENTS),
      withdrawals: withdrawals ?? [],
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}

/**
 * requestwithdrawal — creates a withdrawals row with status 'pending'.
 * The balance is NOT deducted here: the ledger row (kind 'withdrawal',
 * negative) is written only when an admin approves it
 * (see /api/admin/withdrawals).
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
    const body = (await req.json().catch(() => ({}))) as { amount_cents?: unknown };
    const amount = Number(body.amount_cents);
    if (!Number.isInteger(amount) || amount <= 0) {
      return Response.json({ ok: false, error: 'المبلغ غير صحيح' }, { status: 400 });
    }
    if (amount < MIN_WITHDRAWAL_CENTS) {
      return Response.json(
        { ok: false, error: `الحد الأدنى للسحب ${formatUsd(MIN_WITHDRAWAL_CENTS)}` },
        { status: 400 },
      );
    }
    const db = getServerClient();
    const { data: ledger } = await db
      .from('earnings_ledger')
      .select('amount_cents')
      .eq('user_id', user.id);
    const balance = ((ledger ?? []) as { amount_cents: number }[]).reduce(
      (s, r) => s + r.amount_cents,
      0,
    );
    if (amount > balance) {
      return Response.json(
        { ok: false, error: `رصيدك الحالي ${formatUsd(balance)} — أقل من المبلغ المطلوب` },
        { status: 400 },
      );
    }
    const { data, error } = await db
      .from('withdrawals')
      .insert({ user_id: user.id, amount_cents: amount, status: 'pending' })
      .select('*')
      .single();
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({
      ok: true,
      test_mode: true,
      withdrawal: data,
      note: 'طلب السحب قيد المراجعة — يُخصم الرصيد فقط عند الموافقة (وضع تجريبي، لا يوجد تحويل حقيقي).',
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
