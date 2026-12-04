'use client';

import { useEffect, useState } from 'react';
import { Card, ErrorBox, Shell } from '@/components/ui';

interface AdminUser {
  id: string;
  email: string;
  name: string;
  username: string;
  role: string;
  is_admin: boolean;
  is_verified: boolean;
  points: number;
  experiences: number;
  total_views: number;
  created_at: string;
}

interface PendingWithdrawal {
  id: string;
  user_name: string;
  user_email: string;
  amount: string;
  created_at: string;
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [pending, setPending] = useState<PendingWithdrawal[]>([]);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [seedResult, setSeedResult] = useState('');

  const load = () => {
    fetch('/api/admin/users')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setUsers(d.users);
          setTotal(d.total);
        } else setError(d.error ?? 'تعذّر تحميل المستخدمين');
      })
      .catch(() => setError('تعذّر الاتصال بالخادم'));
    fetch('/api/admin/withdrawals')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setPending(d.pending);
      })
      .catch(() => undefined);
  };

  useEffect(load, []);

  const setAdmin = async (targetEmail: string, isAdmin: boolean) => {
    setError('');
    setMsg('');
    const r = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, is_admin: isAdmin }),
    });
    const d = await r.json();
    if (!d.ok) setError(d.error ?? 'تعذّر تحديث الصلاحية');
    else {
      setMsg(d.message ?? 'تم التحديث');
      load();
    }
  };

  const decideWithdrawal = async (id: string, action: 'approve' | 'reject') => {
    setError('');
    setMsg('');
    const r = await fetch('/api/admin/withdrawals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, withdrawal_id: id }),
    });
    const d = await r.json();
    if (!d.ok) setError(d.error ?? 'تعذّر معالجة الطلب');
    else {
      setMsg(d.message ?? 'تمت المعالجة');
      load();
    }
  };

  const runSeed = async (action: string) => {
    setSeedResult('');
    setError('');
    setBusy(true);
    try {
      const r = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const d = await r.json();
      setSeedResult(
        d.ok
          ? `✅ ${action}: ${JSON.stringify(d, null, 0)}`
          : `❌ ${action}: ${d.error ?? 'فشل'}`,
      );
      load();
    } catch {
      setSeedResult(`❌ ${action}: تعذّر الاتصال بالخادم`);
    } finally {
      setBusy(false);
    }
  };

  const warmPlaces = async () => {
    setSeedResult('');
    setBusy(true);
    try {
      const r = await fetch('/api/admin/warm-places', { method: 'POST' });
      const d = await r.json();
      setSeedResult(
        d.ok
          ? `✅ warmplacescache: ${d.cached} مكاناً محفوظاً — ${d.note}`
          : `❌ warmplacescache: ${d.error ?? 'فشل'}`,
      );
    } catch {
      setSeedResult('❌ warmplacescache: تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  };

  const totalExperiences = users.reduce((s, u) => s + u.experiences, 0);
  const totalViews = users.reduce((s, u) => s + u.total_views, 0);

  return (
    <Shell>
      <h1>🛡️ لوحة المشرف</h1>
      <p className="muted">إحصاءات المنصة وإدارة المستخدمين والسحوبات والبيانات الأولية.</p>
      <ErrorBox msg={error} />
      {msg && <div className="notice">{msg}</div>}

      <div className="stat-row">
        <div className="card" style={{ flex: 1, minWidth: 150 }}>
          <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{total}</b>
          <div className="muted">حساب</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 150 }}>
          <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{totalExperiences}</b>
          <div className="muted">تجربة منشورة</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 150 }}>
          <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{totalViews.toLocaleString('ar-EG')}</b>
          <div className="muted">إجمالي المشاهدات</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 150 }}>
          <b style={{ fontSize: '1.4rem', color: '#6d28d9' }}>{pending.length}</b>
          <div className="muted">طلب سحب معلّق</div>
        </div>
      </div>

      <Card>
        <h2>طلبات السحب المعلّقة</h2>
        {pending.length === 0 ? (
          <p className="muted">لا توجد طلبات سحب معلّقة.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>المستخدم</th>
                <th>المبلغ</th>
                <th>التاريخ</th>
                <th>الإجراء</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((w) => (
                <tr key={w.id}>
                  <td>
                    {w.user_name} <span className="muted">({w.user_email})</span>
                  </td>
                  <td>{w.amount}</td>
                  <td>{new Date(w.created_at).toLocaleDateString('ar-EG')}</td>
                  <td>
                    <button className="btn" style={{ marginInlineEnd: '0.4rem' }} onClick={() => decideWithdrawal(w.id, 'approve')}>
                      موافقة
                    </button>
                    <button className="btn btn-ghost" onClick={() => decideWithdrawal(w.id, 'reject')}>
                      رفض
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted">الموافقة تخصم المبلغ من رصيد المستخدم عبر دفتر الأرباح — وضع تجريبي، لا يوجد تحويل حقيقي.</p>
      </Card>

      <Card>
        <h2>المستخدمون</h2>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.8rem' }}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="بريد المستخدم لمنحه/سحب صلاحية المشرف"
            style={{ flex: 1 }}
          />
          <button className="btn" onClick={() => setAdmin(email, true)}>
            منح مشرف
          </button>
          <button className="btn btn-ghost" onClick={() => setAdmin(email, false)}>
            سحب مشرف
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>الاسم</th>
              <th>البريد</th>
              <th>الدور</th>
              <th>تجارب / مشاهدات</th>
              <th>مشرف</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.name} <span className="muted">@{u.username}</span>
                  {u.is_verified && <span className="badge" style={{ marginInlineStart: '0.3rem' }}>موثّق ✓</span>}
                </td>
                <td>{u.email}</td>
                <td>{u.role === 'traveler' ? 'مسافر' : 'مستكشف'}</td>
                <td>
                  {u.experiences} / {u.total_views.toLocaleString('ar-EG')}
                </td>
                <td>{u.is_admin ? 'نعم' : 'لا'}</td>
                <td>
                  <button className="btn btn-ghost" onClick={() => setAdmin(u.email, !u.is_admin)}>
                    {u.is_admin ? 'سحب مشرف' : 'منح مشرف'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card>
        <h2>البيانات الأولية والأماكن</h2>
        <p className="muted">
          أزرار التهيئة تعمل فقط على الجداول الفارغة (ما عدا المرشدين: تكمّل الناقص فقط). البيانات الكاملة في
          supabase/seed.sql — هذه الأزرار للتشغيل السريع من اللوحة.
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn" disabled={busy} onClick={() => runSeed('seeddemo')}>
            تهيئة المستخدمين التجريبيين
          </button>
          <button className="btn" disabled={busy} onClick={() => runSeed('seedguides')}>
            تهيئة المرشدين
          </button>
          <button className="btn" disabled={busy} onClick={() => runSeed('seedmarketplace')}>
            تهيئة السوق
          </button>
          <button className="btn" disabled={busy} onClick={() => runSeed('seedphrases')}>
            تهيئة العبارات
          </button>
          <button className="btn btn-gold" disabled={busy} onClick={warmPlaces}>
            إحصاء الأماكن المحفوظة
          </button>
        </div>
        {seedResult && (
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', background: '#f9fafb', padding: '0.8rem', borderRadius: '0.6rem', marginTop: '0.8rem', fontSize: '0.9rem' }}>
            {seedResult}
          </pre>
        )}
        <p className="muted">
          زر «إحصاء الأماكن المحفوظة» يعدّ الصفوف الموجودة في places_cache فقط — لا يوجد جلب حي من OpenStreetMap في
          هذه النسخة.
        </p>
      </Card>
    </Shell>
  );
}
