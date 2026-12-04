'use client';

import { useEffect, useState } from 'react';
import { Card, ErrorBox, Shell } from '@/components/ui';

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

  return (
    <Shell>
      <h1>💰 أرباحي</h1>
      <p className="muted">
        أرباح المشاهدات والهدايا — <b>وضع تجريبي</b>: لا يوجد دفع حقيقي، وكل المبالغ تُسجَّل في دفتر الأرباح فقط.
      </p>
      <ErrorBox msg={error} />
      {msg && <div className="notice">{msg}</div>}
      {!data ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : (
        <>
          <div className="stat-row">
            <div className="card" style={{ flex: 1, minWidth: 180 }}>
              <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{data.views.toLocaleString('ar-EG')}</b>
              <div className="muted">مشاهدة فريدة لتجاربك</div>
            </div>
            <div className="card" style={{ flex: 1, minWidth: 180 }}>
              <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{data.view_revenue}</b>
              <div className="muted">أرباح المشاهدات (5$ لكل 1000 مشاهدة)</div>
            </div>
            <div className="card" style={{ flex: 1, minWidth: 180 }}>
              <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{data.tips}</b>
              <div className="muted">هدايا وإكراميات مستلمة</div>
            </div>
            <div className="card" style={{ flex: 1, minWidth: 180, background: '#fef3c7' }}>
              <b style={{ fontSize: '1.4rem', color: '#92400e' }}>{data.balance}</b>
              <div className="muted">رصيدك الحالي</div>
            </div>
          </div>

          <Card>
            <h2>طلب سحب</h2>
            <p className="muted">
              الحد الأدنى للسحب {data.min_withdrawal}. يُخصم المبلغ من رصيدك فقط عند موافقة المشرف — لا يُخصم عند الطلب.
            </p>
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
          </Card>

          <Card>
            <h2>سجل السحوبات</h2>
            {data.withdrawals.length === 0 ? (
              <p className="muted">لا توجد طلبات سحب بعد.</p>
            ) : (
              <table>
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
                      <td>{STATUS_AR[w.status] ?? w.status}</td>
                      <td>{new Date(w.created_at).toLocaleDateString('ar-EG')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          {ref && (
            <Card>
              <h2>🎁 دعوة الأصدقاء</h2>
              <p>
                كود الدعوة الخاص بك: <b style={{ color: '#6d28d9', fontSize: '1.2rem' }}>{ref.referral_code}</b>
              </p>
              <p className="muted">
                دعوت {ref.invited_count} عضواً — تكسب {ref.reward_per_first_payment} (10%) من أول دفعة لكل عضو تدعوه.
                مكافآتك المضافة حتى الآن: <b>{ref.rewards_earned}</b>
              </p>
            </Card>
          )}
        </>
      )}
    </Shell>
  );
}
