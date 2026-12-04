'use client';

import { useEffect, useState } from 'react';
import { Card, ErrorBox, Shell } from '@/components/ui';
import styles from './earnings.module.css';

interface EarningsData {
  views: number;
  view_revenue: string;
  view_revenue_cents: number;
  tips: string;
  tips_cents: number;
  referral_rewards_cents: number;
  balance: string;
  balance_cents: number;
  min_withdrawal: string;
  min_withdrawal_cents: number;
  withdrawals: { id: string; amount_cents: number; status: string; created_at: string }[];
}

interface ReferralData {
  referral_code: string;
  invited_count: number;
  rewards_earned: string;
  reward_per_first_payment: string;
}

const STATUS_AR: Record<string, string> = {
  pending: 'قيد المراجعة',
  approved: 'تمت الموافقة',
  rejected: 'مرفوض',
};

const STATUS_CLASS: Record<string, string> = {
  pending: styles.statusPending,
  approved: styles.statusApproved,
  rejected: styles.statusRejected,
};

export default function EarningsPage() {
  const [data, setData] = useState<EarningsData | null>(null);
  const [ref, setRef] = useState<ReferralData | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    fetch('/api/earnings')
      .then((r) => r.json())
      .then((d) => (d.ok ? setData(d) : setError(d.error ?? 'تعذّر تحميل الأرباح')))
      .catch(() => setError('تعذّر الاتصال بالخادم'));
    fetch('/api/earnings/referral')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setRef(d);
      })
      .catch(() => undefined);
  };

  useEffect(load, []);

  const requestWithdrawal = async () => {
    setError('');
    setMsg('');
    const cents = Math.round(Number(amount) * 100);
    if (!cents || cents <= 0) {
      setError('أدخل مبلغاً صحيحاً بالدولار');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch('/api/earnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_cents: cents }),
      });
      const d = await r.json();
      if (!d.ok) setError(d.error ?? 'تعذّر إرسال الطلب');
      else {
        setMsg(d.note ?? 'تم إرسال طلب السحب — قيد المراجعة.');
        setAmount('');
        load();
      }
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  };

  const withdrawPct = data
    ? Math.min(100, Math.round((data.balance_cents / Math.max(1, data.min_withdrawal_cents)) * 100))
    : 0;
  const totalEarnedCents = data
    ? data.view_revenue_cents + data.tips_cents + data.referral_rewards_cents
    : 0;

  return (
    <Shell>
      <h1 className={styles.pageTitle}>💰 أرباحي</h1>
      <p className={styles.subtitle}>
        أرباح المشاهدات والهدايا — <b>وضع تجريبي</b>: لا يوجد دفع حقيقي، وكل المبالغ تُسجَّل في دفتر الأرباح فقط.
      </p>
      <ErrorBox msg={error} />
      {msg && <div className="notice">{msg}</div>}
      {!data ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : (
        <>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>👁️</span>
              <b>{data.views.toLocaleString('ar-EG')}</b>
              <span>مشاهدة فريدة لتجاربك</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>📈</span>
              <b>{data.view_revenue}</b>
              <span>أرباح المشاهدات (5$ لكل 1000 مشاهدة)</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>🎁</span>
              <b>{data.tips}</b>
              <span>هدايا وإكراميات مستلمة</span>
            </div>
            <div className={`${styles.statCard} ${styles.balanceCard}`}>
              <span className={styles.statIcon}>💰</span>
              <b>{data.balance}</b>
              <span>رصيدك الحالي</span>
            </div>
          </div>

          <Card>
            <h2 className={styles.sectionTitle}>📊 من أين تأتي أرباحك؟</h2>
            <div className={styles.breakdown}>
              <div className={styles.barRow}>
                <span className={styles.barLabel}>المشاهدات</span>
                <div className={styles.barTrack}>
                  <div
                    className={styles.barFill}
                    style={{ width: `${totalEarnedCents > 0 ? Math.round((data.view_revenue_cents / totalEarnedCents) * 100) : 0}%` }}
                  />
                </div>
                <span className={styles.barValue}>{data.view_revenue}</span>
              </div>
              <div className={styles.barRow}>
                <span className={styles.barLabel}>الهدايا</span>
                <div className={styles.barTrack}>
                  <div
                    className={styles.barFillGold}
                    style={{ width: `${totalEarnedCents > 0 ? Math.round((data.tips_cents / totalEarnedCents) * 100) : 0}%` }}
                  />
                </div>
                <span className={styles.barValue}>{data.tips}</span>
              </div>
              <div className={styles.barRow}>
                <span className={styles.barLabel}>الإحالات</span>
                <div className={styles.barTrack}>
                  <div
                    className={styles.barFillGold}
                    style={{ width: `${totalEarnedCents > 0 ? Math.round((data.referral_rewards_cents / totalEarnedCents) * 100) : 0}%` }}
                  />
                </div>
                <span className={styles.barValue}>${(data.referral_rewards_cents / 100).toFixed(2)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className={styles.sectionTitle}>طلب سحب</h2>
            <p className="muted">
              الحد الأدنى للسحب {data.min_withdrawal}. يُخصم المبلغ من رصيدك فقط عند موافقة المشرف — لا يُخصم عند الطلب.
            </p>
            <div className={styles.withdrawProgress}>
              <div className={styles.withdrawProgressLabel}>
                <span>تقدّمك نحو الحد الأدنى للسحب</span>
                <span>
                  {data.balance} / {data.min_withdrawal}
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${withdrawPct}%` }} />
              </div>
              <p className={styles.withdrawHint}>
                {data.balance_cents >= data.min_withdrawal_cents
                  ? '🎉 وصلت للحد الأدنى — يمكنك طلب السحب الآن.'
                  : `باقي $${((data.min_withdrawal_cents - data.balance_cents) / 100).toFixed(2)} لتصل إلى الحد الأدنى للسحب.`}
              </p>
            </div>
            <div className={styles.withdrawForm}>
              <label>المبلغ بالدولار</label>
              <input
                type="number"
                min={data.min_withdrawal_cents / 100}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="مثال: 25"
              />
              <div style={{ marginTop: '0.8rem' }}>
                <button className="btn btn-gold" onClick={requestWithdrawal} disabled={busy}>
                  {busy ? 'جارٍ الإرسال…' : 'إرسال طلب السحب'}
                </button>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className={styles.sectionTitle}>🧾 سجل السحوبات</h2>
            {data.withdrawals.length === 0 ? (
              <p className={styles.empty}>لا توجد طلبات سحب بعد.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>المبلغ</th>
                      <th>الحالة</th>
                      <th>التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.withdrawals.map((w) => (
                      <tr key={w.id}>
                        <td>${(w.amount_cents / 100).toFixed(2)}</td>
                        <td>
                          <span className={`${styles.statusPill} ${STATUS_CLASS[w.status] ?? styles.statusPending}`}>
                            {STATUS_AR[w.status] ?? w.status}
                          </span>
                        </td>
                        <td>{new Date(w.created_at).toLocaleDateString('ar-EG')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {ref && (
            <Card>
              <h2 className={styles.sectionTitle}>🎁 دعوة الأصدقاء</h2>
              <p>
                كود الدعوة الخاص بك: <span className={styles.referralCode}>{ref.referral_code}</span>
              </p>
              <div className={styles.referralStats}>
                <span className={styles.referralStat}>
                  دعوت <b>{ref.invited_count}</b> عضواً
                </span>
                <span className={styles.referralStat}>
                  تكسب <b>{ref.reward_per_first_payment}</b> (10%) من أول دفعة لكل عضو
                </span>
                <span className={styles.referralStat}>
                  مكافآتك حتى الآن: <b>{ref.rewards_earned}</b>
                </span>
              </div>
            </Card>
          )}
        </>
      )}
    </Shell>
  );
}
