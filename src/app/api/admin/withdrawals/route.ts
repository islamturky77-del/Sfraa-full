import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import { formatUsd } from '@/lib/money';
import type { UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireAdmin(): Promise<UserRow | null> {
  const user = await getSessionUser();
  return user && user.is_admin ? user : null;
}

interface WithdrawalRow {
  id: string;
  user_id: string;
  amount_cents: number;
  status: string;
  created_at: string;
}

/** List pending withdrawals (admin only), with the requester's name/email. */
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: 'هذه الصفحة للمشرفين فقط' }, { status: 403 });
    const db = getServerClient();
    const { data, error } = await db
      .from('withdrawals')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    const rows = (data ?? []) as WithdrawalRow[];
    const userIds = [...new Set(rows.map((r) => r.user_id))];
    let users: { id: string; name: string; email: string }[] = [];
    if (userIds.length > 0) {
      const { data: u } = await db.from('users').select('id, name, email').in('id', userIds);
      users = (u ?? []) as typeof users;
    }
    const byId = new Map(users.map((u) => [u.id, u]));
    return Response.json({
      ok: true,
      test_mode: true,
      pending: rows.map((r) => ({
        ...r,
        amount: formatUsd(r.amount_cents),
        user_name: byId.get(r.user_id)?.name ?? '—',
        user_email: byId.get(r.user_id)?.email ?? '—',
      })),
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}

/**
 * Approve or reject a withdrawal (admin only).
 * - approve: deducts the balance NOW via a ledger row kind 'withdrawal'
 *   (negative amount) and marks the withdrawal 'approved'. The balance is
 *   re-checked at approval time.
 * - reject: just marks the withdrawal 'rejected' — nothing is deducted.
 * TEST MODE: no real money moves; approval only records the deduction.
 */
export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: 'هذه الصفحة للمشرفين فقط' }, { status: 403 });
    const body = (await req.json().catch(() => ({}))) as { action?: unknown; withdrawal_id?: unknown };
    const action = body.action === 'approve' ? 'approve' : body.action === 'reject' ? 'reject' : null;
    const withdrawalId = typeof body.withdrawal_id === 'string' ? body.withdrawal_id : '';
    if (!action || !withdrawalId) {
      return Response.json({ ok: false, error: 'action يجب أن يكون approve أو reject مع withdrawal_id' }, { status: 400 });
    }
    const db = getServerClient();
    const { data: w, error: wErr } = await db
      .from('withdrawals')
      .select('*')
      .eq('id', withdrawalId)
      .maybeSingle();
    if (wErr) return Response.json({ ok: false, error: wErr.message }, { status: 500 });
    const withdrawal = w as WithdrawalRow | null;
    if (!withdrawal) return Response.json({ ok: false, error: 'طلب السحب غير موجود' }, { status: 404 });
    if (withdrawal.status !== 'pending') {
      return Response.json({ ok: false, error: `هذا الطلب سبق أن تمت معالجته (الحالة: ${withdrawal.status})` }, { status: 400 });
    }

    if (action === 'reject') {
      await db.from('withdrawals').update({ status: 'rejected' }).eq('id', withdrawalId);
      await db.from('notifications').insert({
        user_id: withdrawal.user_id,
        kind: 'withdrawal',
        title: 'تم رفض طلب السحب',
        body: `تم رفض طلب سحب ${formatUsd(withdrawal.amount_cents)} — لم يُخصم أي مبلغ من رصيدك.`,
        ref_id: withdrawalId,
      });
      return Response.json({ ok: true, test_mode: true, status: 'rejected', message: 'تم رفض الطلب — لم يُخصم شيء.' });
    }

    // approve: re-check balance, then deduct via the ledger.
    const { data: ledger } = await db
      .from('earnings_ledger')
      .select('amount_cents')
      .eq('user_id', withdrawal.user_id);
    const balance = ((ledger ?? []) as { amount_cents: number }[]).reduce((s, r) => s + r.amount_cents, 0);
    if (withdrawal.amount_cents > balance) {
      return Response.json(
        { ok: false, error: `رصيد المستخدم الحالي ${formatUsd(balance)} — أقل من مبلغ السحب ${formatUsd(withdrawal.amount_cents)}` },
        { status: 400 },
      );
    }
    const { error: ledgerErr } = await db.from('earnings_ledger').insert({
      user_id: withdrawal.user_id,
      kind: 'withdrawal',
      amount_cents: -withdrawal.amount_cents,
      ref_id: withdrawalId,
    });
    if (ledgerErr) return Response.json({ ok: false, error: ledgerErr.message }, { status: 500 });
    await db.from('withdrawals').update({ status: 'approved' }).eq('id', withdrawalId);
    await db.from('notifications').insert({
      user_id: withdrawal.user_id,
      kind: 'withdrawal',
      title: 'تمت الموافقة على طلب السحب',
      body: `تمت الموافقة على سحب ${formatUsd(withdrawal.amount_cents)} — وضع تجريبي، لا يوجد تحويل حقيقي.`,
      ref_id: withdrawalId,
    });
    return Response.json({
      ok: true,
      test_mode: true,
      status: 'approved',
      message: `تمت الموافقة وخصم ${formatUsd(withdrawal.amount_cents)} من الرصيد (وضع تجريبي).`,
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
