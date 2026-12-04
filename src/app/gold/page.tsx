'use client';

import { useEffect, useState } from 'react';
import { Card, ErrorBox, Shell } from '@/components/ui';
import styles from './gold.module.css';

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
      <div className={styles.hero}>
        <h1>⭐ النادي الذهبي</h1>
        <p>عضوية شهرية بمزايا حصرية للمسافرين — وضع تجريبي، لا يوجد دفع حقيقي.</p>
        {data && (
          <>
            <div>
              <span className={styles.priceTag}>
                <b>{data.monthly_price}</b>
                <span>/ شهرياً</span>
              </span>
            </div>
            {data.is_member && (
              <div>
                <span className={styles.memberPill}>عضو ذهبي ⭐</span>
                {data.membership && (
                  <p className={styles.validUntil}>
                    عضويتك سارية حتى {new Date(data.membership.ends_at).toLocaleDateString('ar-EG')}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <ErrorBox msg={error} />
      {msg && <div className="notice">{msg}</div>}
      {!data ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : (
        <>
          <Card>
            <h2 className={styles.sectionTitle}>✦ مزايا العضوية الذهبية</h2>
            <div className={styles.benefitsGrid}>
              {data.benefits.map((b) => (
                <div key={b} className={styles.benefitCard}>
                  <span className={styles.benefitIcon} aria-hidden="true">✦</span>
                  <p>{b}</p>
                </div>
              ))}
            </div>
            <div className={styles.ctaWrap}>
              <button className="btn btn-gold" onClick={join} disabled={busy}>
                {busy ? 'جارٍ المعالجة…' : data.is_member ? 'تجديد شهر إضافي' : '👑 انضم للنادي الذهبي'}
              </button>
              <p className={styles.ctaNote}>التجديد أثناء سريان العضوية يمدّدها شهراً إضافياً.</p>
            </div>
          </Card>

          <Card>
            <h2 className={styles.sectionTitle}>🎟️ عروض الأعضاء</h2>
            {!data.is_member && (
              <p className="muted">أكواد الخصم تظهر للأعضاء فقط — انضم للنادي الذهبي لعرضها.</p>
            )}
            <div className={styles.offersGrid}>
              {data.offers.map((o) => (
                <div key={o.id} className={`${styles.offerCard} ${data.is_member ? styles.member : ''}`}>
                  <div className={styles.offerTop}>
                    <span className={styles.category}>{o.category_ar}</span>
                    <span className={styles.discount}>{o.discount}</span>
                  </div>
                  <div className={styles.offerBody}>
                    <h3>{o.title_ar}</h3>
                    {o.code ? (
                      <p className={styles.offerCode}>
                        الكود: <b>{o.code}</b>
                      </p>
                    ) : (
                      <p className={styles.lockedNote}>🔒 الكود مخفي — للأعضاء فقط</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className={styles.sectionTitle}>🌟 محتوى حصري — أفضل المسافرين الموثّقين</h2>
            {data.exclusive_content.length === 0 ? (
              <p className={styles.empty}>لا يوجد محتوى حصري بعد — بانتظار تجارب المسافرين الموثّقين.</p>
            ) : (
              <ul className={styles.exclusiveList}>
                {data.exclusive_content.map((t) => (
                  <li key={t.id} className={styles.exclusiveRow}>
                    <span className={styles.exclusiveAvatar}>{t.name.charAt(0)}</span>
                    <span className={styles.exclusiveInfo}>
                      <b>{t.name}</b> <span className="muted">@{t.username}</span>
                      {t.top_experience && <span className="muted"> · «{t.top_experience}»</span>}
                    </span>
                    <span className={styles.exclusiveViews}>👁 {t.total_views.toLocaleString('ar-EG')} مشاهدة</span>
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.note}>{data.note}</p>
          </Card>
        </>
      )}
    </Shell>
  );
}
