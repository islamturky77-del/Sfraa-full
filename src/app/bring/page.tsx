'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { formatUsd } from '@/lib/money';
import { coverFor } from '@/lib/images';
import styles from './bring.module.css';

interface Trip {
  id: string; traveler_id: string; country_code: string; depart_date: string;
  return_date: string | null; status: string; created_at: string;
  traveler: { name: string; username: string } | null;
  traveler_rating: number | null; open_requests: number; is_mine: boolean;
}
interface BringRequest {
  id: string; trip_id: string; requester_id: string; item_name: string;
  category: string | null; description: string | null; photo_url: string | null;
  max_budget_cents: number; agreed_price_cents: number | null;
  status: string; purchase_photo_url: string | null; created_at: string;
  trip: Trip | null; other_user: { name: string; username: string } | null; side: string;
}

const STATUS_AR: Record<string, string> = {
  pending: 'قيد الانتظار', accepted: 'مقبول', declined: 'مرفوض',
  purchased: 'تم الشراء', delivered: 'تم الاستلام', cancelled: 'ملغى',
};

export default function BringPage() {
  const [me, setMe] = useState<{ id: string; name: string; role: string } | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [requests, setRequests] = useState<BringRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tripForm, setTripForm] = useState({ country_code: '', depart_date: '', return_date: '' });
  const [reqTripId, setReqTripId] = useState<string | null>(null);
  const [reqForm, setReqForm] = useState({ item_name: '', category: '', description: '', photo_url: '', max_budget: '' });
  const [acceptFor, setAcceptFor] = useState<string | null>(null);
  const [acceptPrice, setAcceptPrice] = useState('');
  const [purchaseFor, setPurchaseFor] = useState<string | null>(null);
  const [purchasePhoto, setPurchasePhoto] = useState('');
  const [rateFor, setRateFor] = useState<{ id: string; ratedId: string; name: string } | null>(null);
  const [rateVal, setRateVal] = useState(5);
  const [rateComment, setRateComment] = useState('');

  const loadTrips = useCallback(async () => {
    const res = await fetch('/api/bring');
    const d = await res.json();
    if (d.ok) setTrips(d.trips as Trip[]);
    else setError(d.error || 'تعذر تحميل الرحلات');
  }, []);

  const loadRequests = useCallback(async () => {
    const res = await fetch('/api/bring/requests');
    const d = await res.json();
    if (d.ok) setRequests(d.requests as BringRequest[]);
  }, []);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => { if (d.ok && d.user) setMe(d.user); }).catch(() => undefined);
    Promise.all([loadTrips(), loadRequests()]).finally(() => setLoading(false));
  }, [loadTrips, loadRequests]);

  async function announceTrip(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/bring', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        country_code: tripForm.country_code, depart_date: tripForm.depart_date,
        return_date: tripForm.return_date || undefined,
      }),
    });
    const d = await res.json();
    if (d.ok) { setTripForm({ country_code: '', depart_date: '', return_date: '' }); setNotice('تم الإعلان عن رحلتك!'); loadTrips(); }
    else setError(d.error || 'تعذر الإعلان عن الرحلة');
  }

  async function createRequest(e: React.FormEvent, tripId: string) {
    e.preventDefault();
    const res = await fetch(`/api/bring/${tripId}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'createbringrequest', item_name: reqForm.item_name,
        category: reqForm.category || undefined, description: reqForm.description || undefined,
        photo_url: reqForm.photo_url || undefined,
        max_budget_cents: Math.round(Number(reqForm.max_budget) * 100),
      }),
    });
    const d = await res.json();
    if (d.ok) { setReqTripId(null); setReqForm({ item_name: '', category: '', description: '', photo_url: '', max_budget: '' }); setNotice('تم إرسال طلبك إلى المسافر.'); loadRequests(); loadTrips(); }
    else setError(d.error || 'تعذر إرسال الطلب');
  }

  async function closeTrip(tripId: string) {
    const res = await fetch(`/api/bring/${tripId}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'closebringtrip' }),
    });
    const d = await res.json();
    if (d.ok) { setNotice('تم إغلاق الرحلة.'); loadTrips(); }
    else setError(d.error || 'تعذر إغلاق الرحلة');
  }

  async function actOnRequest(action: string, id: string, extra?: Record<string, unknown>) {
    const res = await fetch('/api/bring/requests', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id, ...extra }),
    });
    const d = await res.json();
    if (d.ok) {
      setNotice(d.note || 'تم تنفيذ الإجراء بنجاح.');
      if (action === 'confirmbringdelivery' && d.paid_cents) setNotice(`تم تأكيد الاستلام — سُجّل ${formatUsd(d.paid_cents)} في أرباح المسافر (وضع تجريبي).`);
      loadRequests(); loadTrips();
    } else setError(d.error || 'تعذر تنفيذ الإجراء');
  }

  async function submitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!rateFor) return;
    const res = await fetch('/api/bring/requests', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ratedeal', id: rateFor.id, rating: rateVal, comment: rateComment || undefined, rated_user_id: rateFor.ratedId }),
    });
    const d = await res.json();
    if (d.ok) { setNotice('شكرًا! تم حفظ تقييمك.'); setRateFor(null); setRateComment(''); }
    else setError(d.error || 'تعذر حفظ التقييم');
  }

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>🎒 جبلي معاك</h1>
        <p>مسافر رايح بلد؟ اطلب منه يجيب لك حاجة — عمولة المسافر 10%، وكل المدفوعات في وضع تجريبي.</p>
      </div>
      <ErrorBox msg={error} />
      {notice && <div className="notice">{notice}</div>}

      {me && (
        <Card>
          <h3>✈️ أعلن عن رحلتك</h3>
          <form onSubmit={announceTrip}>
            <div className={styles.announceRow}>
              <input required maxLength={2} placeholder="رمز الدولة (مثال: JP)" value={tripForm.country_code} onChange={(e) => setTripForm({ ...tripForm, country_code: e.target.value.toUpperCase() })} />
              <input required type="date" value={tripForm.depart_date} onChange={(e) => setTripForm({ ...tripForm, depart_date: e.target.value })} />
              <input type="date" value={tripForm.return_date} onChange={(e) => setTripForm({ ...tripForm, return_date: e.target.value })} />
              <button className="btn btn-gold" type="submit">أعلن عن الرحلة</button>
            </div>
          </form>
        </Card>
      )}

      <h2 className={styles.sectionTitle}>رحلات معلنة</h2>
      {loading ? <p className="muted">جارٍ التحميل…</p> : trips.length === 0 ? (
        <p className="muted">لا توجد رحلات معلنة بعد.</p>
      ) : (
        <div className={styles.tripGrid}>
          {trips.map((t) => {
            const banner = coverFor(t.country_code, null);
            return (
            <article key={t.id} className={styles.tripCard}>
              <div className={banner ? styles.tripBanner : styles.tripBannerFallback} style={banner ? { backgroundImage: `url(${banner})` } : undefined}>
                <span className={styles.tripBannerShade} />
                <span className={styles.tripCountry}>🌍 {t.country_code} <small>{t.status === 'open' ? '· مفتوحة' : '· مغلقة'}</small></span>
              </div>
              <div className={styles.tripBody}>
              <p className={styles.travelerRow}>
                <span className={styles.travelerAvatar} aria-hidden>{(t.traveler?.name ?? '؟')[0]}</span>
                المسافر: {t.traveler?.name ?? '—'} {t.traveler_rating !== null ? `· ⭐ ${t.traveler_rating}` : '· بدون تقييمات بعد'}
              </p>
              <p>السفر: {t.depart_date}{t.return_date ? ` — العودة: ${t.return_date}` : ''}</p>
              <p className="muted">طلبات مفتوحة: <b>{t.open_requests}</b></p>
              <div className={styles.tripActions}>
                {me && !t.is_mine && t.status === 'open' && (
                  <button className="btn btn-gold" onClick={() => setReqTripId(reqTripId === t.id ? null : t.id)}>🛍️ اطلب شيئًا</button>
                )}
                {me && t.is_mine && t.status === 'open' && (
                  <button className="btn btn-ghost" onClick={() => closeTrip(t.id)}>إغلاق الرحلة</button>
                )}
              </div>
              {reqTripId === t.id && (
                <form onSubmit={(e) => createRequest(e, t.id)}>
                  <label>اسم الشيء المطلوب</label>
                  <input required value={reqForm.item_name} onChange={(e) => setReqForm({ ...reqForm, item_name: e.target.value })} />
                  <label>الفئة (اختياري)</label>
                  <input value={reqForm.category} onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })} />
                  <label>الوصف (اختياري)</label>
                  <textarea value={reqForm.description} onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })} rows={2} />
                  <label>رابط صورة (اختياري)</label>
                  <input value={reqForm.photo_url} onChange={(e) => setReqForm({ ...reqForm, photo_url: e.target.value })} />
                  <label>الحد الأقصى للميزانية ($)</label>
                  <input required type="number" min="0.01" step="0.01" value={reqForm.max_budget} onChange={(e) => setReqForm({ ...reqForm, max_budget: e.target.value })} />
                  <div style={{ marginTop: '0.75rem' }}><button className="btn" type="submit">إرسال الطلب</button></div>
                </form>
              )}
              </div>
            </article>
            );
          })}
        </div>
      )}

      {me && (
        <>
          <h2 className={styles.sectionTitle}>📦 طلباتي</h2>
          {requests.length === 0 ? <p className="muted">لا توجد طلبات بعد — اطلب شيئًا من رحلة معلنة أعلاه.</p> : <div className={styles.reqList}>{requests.map((r) => {
            const thumb = coverFor(r.trip?.country_code, r.photo_url);
            return (
            <article key={r.id} className={styles.reqCard}>
              <div className={styles.reqHead}>
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt={r.item_name} className={styles.reqThumb} />
                ) : (
                  <span className={styles.reqThumbFallback} aria-hidden>🎁</span>
                )}
                <div>
                  <h3 className={styles.reqTitle}>{r.item_name}</h3>
                  <span className="badge badge-purple">{STATUS_AR[r.status] ?? r.status}</span>
                </div>
              </div>
              <p className={styles.reqMeta}>
                {r.side === 'requester' ? `المسافر: ${r.other_user?.name ?? '—'}` : `الطالب: ${r.other_user?.name ?? '—'}`} · الدولة: {r.trip?.country_code ?? '—'}
              </p>
              <p className={styles.reqMoney}>
                <span className={styles.moneyChip}>الميزانية القصوى: {formatUsd(r.max_budget_cents)}</span>
                {r.agreed_price_cents !== null && <span className={styles.moneyChipPurple}>السعر المتفق عليه (شامل عمولة 10%): {formatUsd(r.agreed_price_cents)}</span>}
              </p>
              {r.description && <p className={styles.reqDesc}>{r.description}</p>}
              {r.purchase_photo_url && <p className="muted">📸 صورة الشراء: <a href={r.purchase_photo_url} target="_blank" rel="noreferrer">{r.purchase_photo_url}</a></p>}
              <div className={styles.reqActions}>
                {r.side === 'traveler' && r.status === 'pending' && (
                  <>
                    <button className="btn" onClick={() => setAcceptFor(acceptFor === r.id ? null : r.id)}>✅ قبول (حدّد السعر)</button>
                    <button className="btn btn-ghost" onClick={() => actOnRequest('respondbringrequest', r.id, { decision: 'decline' })}>❌ رفض</button>
                  </>
                )}
                {r.side === 'traveler' && r.status === 'accepted' && (
                  <button className="btn" onClick={() => setPurchaseFor(purchaseFor === r.id ? null : r.id)}>🛍️ تأكيد الشراء</button>
                )}
                {r.side === 'requester' && r.status === 'purchased' && (
                  <button className="btn btn-gold" onClick={() => { if (confirm('تأكيد استلام الطلب؟ سيُسجَّل السعر المتفق عليه في أرباح المسافر (وضع تجريبي).')) actOnRequest('confirmbringdelivery', r.id); }}>📦 تأكيد الاستلام</button>
                )}
                {(r.status === 'pending' || r.status === 'accepted') && r.side === 'requester' && (
                  <button className="btn btn-ghost" onClick={() => actOnRequest('cancelbringrequest', r.id)}>إلغاء الطلب</button>
                )}
                {r.status === 'delivered' && (
                  <button className="btn btn-ghost" onClick={() => {
                    const otherId = r.side === 'requester' ? (r.trip?.traveler_id ?? '') : r.requester_id;
                    setRateFor({ id: r.id, ratedId: otherId, name: r.other_user?.name ?? 'الطرف الآخر' });
                  }}>⭐ قيّم التعامل</button>
                )}
              </div>
              {acceptFor === r.id && (
                <form onSubmit={(e) => { e.preventDefault(); actOnRequest('respondbringrequest', r.id, { decision: 'accept', item_price_cents: Math.round(Number(acceptPrice) * 100) }); setAcceptFor(null); setAcceptPrice(''); }}>
                  <label>سعر الشراء الفعلي ($) — سيُضاف 10% عمولة، ويجب ألا يتجاوز الإجمالي ميزانية الطالب</label>
                  <input required type="number" min="0.01" step="0.01" value={acceptPrice} onChange={(e) => setAcceptPrice(e.target.value)} />
                  <div style={{ marginTop: '0.5rem' }}><button className="btn" type="submit">تأكيد القبول بالسعر</button></div>
                </form>
              )}
              {purchaseFor === r.id && (
                <form onSubmit={(e) => { e.preventDefault(); actOnRequest('confirmbringpurchase', r.id, { purchase_photo_url: purchasePhoto }); setPurchaseFor(null); setPurchasePhoto(''); }}>
                  <label>رابط صورة إثبات الشراء</label>
                  <input required value={purchasePhoto} onChange={(e) => setPurchasePhoto(e.target.value)} placeholder="https://…" />
                  <div style={{ marginTop: '0.5rem' }}><button className="btn" type="submit">تأكيد الشراء</button></div>
                </form>
              )}
            </article>
            );
          })}</div>}

          {rateFor && (
            <Card>
              <h3>⭐ تقييم التعامل — {rateFor.name}</h3>
              <form onSubmit={submitRating}>
                <label>التقييم (1–5)</label>
                <select value={rateVal} onChange={(e) => setRateVal(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'⭐'.repeat(n)} ({n})</option>)}
                </select>
                <label>تعليق (اختياري)</label>
                <input value={rateComment} onChange={(e) => setRateComment(e.target.value)} />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                  <button className="btn" type="submit">حفظ التقييم</button>
                  <button className="btn btn-ghost" type="button" onClick={() => setRateFor(null)}>إلغاء</button>
                </div>
              </form>
            </Card>
          )}
        </>
      )}
      {!me && <p className="muted">سجّل دخولك للإعلان عن رحلة أو طلب شيء من مسافر.</p>}
    </Shell>
  );
}
