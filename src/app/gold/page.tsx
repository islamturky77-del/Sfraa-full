'use client';

import { useEffect, useState } from 'react';
import { Card, ErrorBox, Shell } from '@/components/ui';

interface Offer {
  id: string;
  category_ar: string;
  title_ar: string;
  discount: string;
  code: string | null;
}

interface GoldData {
  monthly_price: string;
  consult_discount: number;
  benefits: string[];
  is_member: boolean;
  membership: { ends_at: string; active: boolean } | null;
  offers: Offer[];
  exclusive_content: { id: string; name: string; username: string; total_views: number; top_experience: string }[];
  note: string;
}

export default function GoldPage() {
  const [data, setData] = useState<GoldData | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    fetch('/api/gold')
      .then((r) => r.json())
      .then((d) => (d.ok ? setData(d) : setError(d.error ?? 'تعذّر تحميل النادي الذهبي')))
      .catch(() => setError('تعذّر الاتصال بالخادم'));
  };

  useEffect(load, []);

  const join = async () => {
    setError('');
    setMsg('');
    setBusy(true);
    try {
      const r = await fetch('/api/gold', { method: 'POST' });
      const d = await r.json();
      if (!d.ok) setError(d.error ?? 'تعذّر الاشتراك');
      else {
        setMsg(d.note ?? 'تم الاشتراك.');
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
      <div className="hero">
        <h1>⭐ النادي الذهبي</h1>
        <p>عضوية شهرية بمزايا حصرية للمسافرين — وضع تجريبي، لا يوجد دفع حقيقي.</p>
      </div>
      <ErrorBox msg={error} />
      {msg && <div className="notice">{msg}</div>}
      {!data ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : (
        <>
          <Card>
            <h2>
              الاشتراك: {data.monthly_price} / شهرياً
              {data.is_member && <span className="badge" style={{ marginInlineStart: '0.5rem' }}>عضو ذهبي ⭐</span>}
            </h2>
            {data.membership && data.is_member && (
              <p className="muted">عضويتك سارية حتى {new Date(data.membership.ends_at).toLocaleDateString('ar-EG')}</p>
            )}
            <ul>
              {data.benefits.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <button className="btn btn-gold" onClick={join} disabled={busy}>
              {busy ? 'جارٍ المعالجة…' : data.is_member ? 'تجديد شهر إضافي' : 'انضم للنادي الذهبي'}
            </button>
            <p className="muted" style={{ marginTop: '0.5rem' }}>
              التجديد أثناء سريان العضوية يمدّدها شهراً إضافياً.
            </p>
          </Card>

          <Card>
            <h2>🎟️ عروض الأعضاء</h2>
            {!data.is_member && (
              <p className="muted">أكواد الخصم تظهر للأعضاء فقط — انضم للنادي الذهبي لعرضها.</p>
            )}
            <div className="grid">
              {data.offers.map((o) => (
                <div key={o.id} className="card" style={{ margin: 0 }}>
                  <span className="badge badge-purple">{o.category_ar}</span>
                  <h3 style={{ margin: '0.5rem 0 0.2rem' }}>{o.title_ar}</h3>
                  <p className="muted">{o.discount}</p>
                  {o.code ? (
                    <p>
                      الكود: <b style={{ color: '#6d28d9' }}>{o.code}</b>
                    </p>
                  ) : (
                    <p className="muted">🔒 الكود مخفي — للأعضاء فقط</p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2>🌟 محتوى حصري — أفضل المسافرين الموثّقين</h2>
            {data.exclusive_content.length === 0 ? (
              <p className="muted">لا يوجد محتوى حصري بعد — بانتظار تجارب المسافرين الموثّقين.</p>
            ) : (
              <ul>
                {data.exclusive_content.map((t) => (
                  <li key={t.id}>
                    <b>{t.name}</b> <span className="muted">@{t.username}</span> —{' '}
                    {t.total_views.toLocaleString('ar-EG')} مشاهدة
                    {t.top_experience && <span className="muted"> · «{t.top_experience}»</span>}
                  </li>
                ))}
              </ul>
            )}
            <p className="muted">{data.note}</p>
          </Card>
        </>
      )}
    </Shell>
  );
}
