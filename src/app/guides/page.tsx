'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import styles from './guides.module.css';

interface Guide {
  user_id: string;
  city: string;
  country_code: string;
  tour_types: string[];
  languages: string[];
  hourly_rate: number;
  years_residence: number;
  max_group: number;
  is_active: boolean;
  bio: string | null;
  rating_avg: number;
  rating_count: number;
  user: { id: string; name: string; username: string; avatar_url: string | null; is_verified: boolean } | null;
}

interface Booking {
  id: string;
  guide_id: string;
  client_id: string;
  tour_type: string;
  tour_date: string;
  start_time: string;
  hours: number;
  total_cents: number;
  status: string;
  role: 'client' | 'guide';
  other: { name: string; avatar_url: string | null } | null;
}

const TOUR_TYPES = ['مشي', 'طعام', 'تسوق', 'تاريخ', 'تصوير', 'مغامرة'];
const LANGS = ['ar', 'en', 'fr', 'es', 'tr', 'ja'];

const STATUS_AR: Record<string, string> = {
  pending: 'بانتظار الرد',
  accepted: 'مقبول',
  declined: 'مرفوض',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

interface LatestReview {
  body: string;
  stars: number;
  reviewer: string;
}

export default function GuidesPage() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [latestReviews, setLatestReviews] = useState<Record<string, LatestReview>>({});
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [myProfile, setMyProfile] = useState<Guide | null>(null);
  const [me, setMe] = useState<{ role: string } | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const [fCountry, setFCountry] = useState('');
  const [fTour, setFTour] = useState('');
  const [fLang, setFLang] = useState('');
  const [fMax, setFMax] = useState('');

  const [bookGuide, setBookGuide] = useState('');
  const [bookType, setBookType] = useState('مشي');
  const [bookDate, setBookDate] = useState('');
  const [bookTime, setBookTime] = useState('10:00');
  const [bookHours, setBookHours] = useState(2);

  const [pCity, setPCity] = useState('');
  const [pCountry, setPCountry] = useState('');
  const [pTypes, setPTypes] = useState('مشي');
  const [pLangs, setPLangs] = useState('ar,en');
  const [pRate, setPRate] = useState('');
  const [pYears, setPYears] = useState('');
  const [pMaxGroup, setPMaxGroup] = useState('4');
  const [pBio, setPBio] = useState('');
  const [pActive, setPActive] = useState(true);

  const [rateFor, setRateFor] = useState<string | null>(null);
  const [rateVal, setRateVal] = useState(5);
  const [rateComment, setRateComment] = useState('');

  const loadGuides = useCallback(async () => {
    const qs = new URLSearchParams();
    if (fCountry) qs.set('country', fCountry);
    if (fTour) qs.set('tour_type', fTour);
    if (fLang) qs.set('language', fLang);
    if (fMax) qs.set('max_rate', fMax);
    const r = await fetch(`/api/guides?${qs.toString()}`);
    const d = await r.json();
    if (d.ok) setGuides(d.guides);
    else setErr(d.error || 'تعذر تحميل المرشدين');
  }, [fCountry, fTour, fLang, fMax]);

  const loadMine = useCallback(async () => {
    const [b, m, u] = await Promise.all([
      fetch('/api/guides/bookings').then((r) => r.json()).catch(() => ({})),
      fetch('/api/guides/mine?mine=1').then((r) => r.json()).catch(() => ({})),
      fetch('/api/auth/me').then((r) => r.json()).catch(() => ({})),
    ]);
    if (b.ok) setBookings(b.bookings ?? []);
    if (m.ok && m.guide) {
      const g = m.guide as Guide;
      setMyProfile(g);
      setPCity(g.city);
      setPCountry(g.country_code);
      setPTypes(g.tour_types.join(','));
      setPLangs(g.languages.join(','));
      setPRate(String(g.hourly_rate));
      setPYears(String(g.years_residence));
      setPMaxGroup(String(g.max_group));
      setPBio(g.bio ?? '');
      setPActive(g.is_active);
    }
    if (u.ok && u.user) setMe(u.user);
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadGuides(), loadMine()]).finally(() => setLoading(false));
  }, [loadGuides, loadMine]);

  // Latest written review per guide (the guide-detail endpoint returns
  // reviews newest-first) — quoted on the guide card.
  useEffect(() => {
    if (guides.length === 0) return;
    let alive = true;
    Promise.all(
      guides.map((g) =>
        fetch(`/api/guides/${g.user_id}`)
          .then((r) => r.json())
          .then((d) => {
            const first = d.ok && Array.isArray(d.reviews) ? d.reviews[0] : null;
            return first && first.body
              ? [g.user_id, { body: String(first.body), stars: Number(first.stars ?? 5), reviewer: first.client?.name ?? 'مسافر' } as LatestReview]
              : null;
          })
          .catch(() => null),
      ),
    ).then((rows) => {
      if (!alive) return;
      const next: Record<string, LatestReview> = {};
      for (const row of rows) if (row) next[row[0] as string] = row[1] as LatestReview;
      setLatestReviews(next);
    });
    return () => {
      alive = false;
    };
  }, [guides]);

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    const r = await fetch('/api/guides/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guide_id: bookGuide, tour_type: bookType, tour_date: bookDate, start_time: bookTime, hours: bookHours }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر إرسال الحجز');
    setMsg(`تم إرسال طلب الحجز — الإجمالي $${(d.booking.total_cents / 100).toFixed(2)} (وضع تجريبي، لا يوجد دفع حقيقي).`);
    loadMine();
  }

  async function bookingAction(id: string, action: string, extra: Record<string, unknown> = {}) {
    setErr('');
    setMsg('');
    const r = await fetch(`/api/guides/bookings/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...extra }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر تنفيذ الإجراء');
    setMsg(d.note || 'تم تنفيذ الإجراء بنجاح.');
    loadMine();
  }

  async function submitRate(bookingId: string) {
    setErr('');
    const r = await fetch(`/api/guides/bookings/${bookingId}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: rateVal, comment: rateComment }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر إرسال التقييم');
    setMsg(`شكرًا! متوسط تقييم المرشد الآن ${Number(d.rating_avg).toFixed(1)} من 5.`);
    setRateFor(null);
    setRateComment('');
    loadGuides();
    loadMine();
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    const r = await fetch('/api/guides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: pCity,
        country_code: pCountry,
        tour_types: pTypes.split(',').map((s) => s.trim()).filter(Boolean),
        languages: pLangs.split(',').map((s) => s.trim()).filter(Boolean),
        hourly_rate: Number(pRate),
        years_residence: Number(pYears),
        max_group: Number(pMaxGroup),
        bio: pBio || null,
        is_active: pActive,
      }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر حفظ الملف');
    setMsg('تم حفظ ملف المرشد الخاص بك.');
    setMyProfile(d.guide);
    loadGuides();
  }

  const selectedGuide = guides.find((g) => g.user_id === bookGuide);

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>🧭 مرشد محلي بالساعة</h1>
        <p>جولات مع مقيمين يعرفون مدينتهم — بالساعة، والسعر ثابت عند الحجز. وضع تجريبي: لا يوجد دفع حقيقي.</p>
      </div>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}

      <Card>
        <h3>🔎 ابحث عن مرشد</h3>
        <div className={styles.filterGrid}>
          <div>
            <label>الدولة (رمز)</label>
            <input value={fCountry} onChange={(e) => setFCountry(e.target.value)} placeholder="مثال: EG" />
          </div>
          <div>
            <label>نوع الجولة</label>
            <select value={fTour} onChange={(e) => setFTour(e.target.value)}>
              <option value="">الكل</option>
              {TOUR_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label>اللغة</label>
            <select value={fLang} onChange={(e) => setFLang(e.target.value)}>
              <option value="">الكل</option>
              {LANGS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label>أقصى سعر/ساعة ($)</label>
            <input type="number" min={0} value={fMax} onChange={(e) => setFMax(e.target.value)} placeholder="مثال: 20" />
          </div>
        </div>
      </Card>

      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : guides.length === 0 ? (
        <p className="muted">لا يوجد مرشدون مطابقون للبحث.</p>
      ) : (
        <div className={styles.guideGrid}>
          {guides.map((g) => (
            <article key={g.user_id} className={styles.guideCard}>
              <div className={styles.guideHead}>
                {g.user?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.user.avatar_url} alt={g.user?.name ?? 'مرشد'} className={styles.avatar} />
                ) : (
                  <span className={styles.avatarFallback} aria-hidden>{(g.user?.name ?? 'م')[0]}</span>
                )}
                <div>
                  <span className={styles.guideName}>{g.user?.name ?? 'مرشد'} {g.user?.is_verified ? <span className={styles.verified}>✓</span> : ''}</span>
                  <br />
                  {g.rating_count > 0 ? (
                    <span className={styles.rating}>⭐ {Number(g.rating_avg).toFixed(1)} ({g.rating_count} تقييم)</span>
                  ) : (
                    <span className={styles.rating}>🌱 مرشد جديد — بلا تقييمات بعد</span>
                  )}
                </div>
              </div>
              <p className={styles.meta}>{g.city} · {g.country_code} · مقيم منذ {g.years_residence} سنة · مجموعة حتى {g.max_group}</p>
              {g.bio && <p className={styles.bio}>{g.bio}</p>}
              {latestReviews[g.user_id] && (
                <p className={styles.bio}>
                  ❝ {latestReviews[g.user_id].body} ❞ — {latestReviews[g.user_id].reviewer} {'⭐'.repeat(Math.max(1, Math.min(5, latestReviews[g.user_id].stars)))}
                </p>
              )}
              <p className={styles.chips}>
                {g.tour_types.map((t) => (
                  <span key={t} className="badge badge-purple">{t}</span>
                ))}
              </p>
              <p className={styles.langs}>اللغات: {g.languages.join('، ')}</p>
              <div className={styles.guideFoot}>
                <span className={styles.price}>${g.hourly_rate} <small>/ ساعة</small></span>
                <button className={styles.bookBtn} onClick={() => { setBookGuide(g.user_id); setBookType(g.tour_types[0] ?? 'مشي'); }}>
                  ✦ احجز مع {g.user?.name ?? 'المرشد'}
                </button>{' '}
                <Link href={`/api/guides/${g.user_id}`} className="btn btn-ghost">التفاصيل</Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Card>
        <h3>📅 احجز جولة</h3>
        {!me ? (
          <p className="muted">سجّل الدخول من <Link href="/auth">صفحة الدخول</Link> للحجز.</p>
        ) : (
          <form onSubmit={submitBooking}>
            <label>المرشد</label>
            <select value={bookGuide} onChange={(e) => { setBookGuide(e.target.value); const g = guides.find((x) => x.user_id === e.target.value); if (g) setBookType(g.tour_types[0] ?? 'مشي'); }} required>
              <option value="">اختر مرشدًا…</option>
              {guides.map((g) => (
                <option key={g.user_id} value={g.user_id}>{g.user?.name} — {g.city} (${g.hourly_rate}/ساعة)</option>
              ))}
            </select>
            <label>نوع الجولة</label>
            <select value={bookType} onChange={(e) => setBookType(e.target.value)}>
              {(selectedGuide?.tour_types ?? TOUR_TYPES).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <div className={styles.formRow}>
              <div>
                <label>التاريخ</label>
                <input type="date" value={bookDate} onChange={(e) => setBookDate(e.target.value)} required />
              </div>
              <div>
                <label>وقت البدء</label>
                <input type="time" value={bookTime} onChange={(e) => setBookTime(e.target.value)} required />
              </div>
              <div>
                <label>الساعات (1–8)</label>
                <input type="number" min={1} max={8} value={bookHours} onChange={(e) => setBookHours(Number(e.target.value))} required />
              </div>
            </div>
            {selectedGuide && (
              <p className={styles.total}>الإجمالي عند الحجز: <b>${(selectedGuide.hourly_rate * bookHours).toFixed(2)}</b> ({bookHours} ساعة × ${selectedGuide.hourly_rate})</p>
            )}
            <button className="btn btn-gold" type="submit" disabled={!bookGuide}>أرسل طلب الحجز</button>
          </form>
        )}
      </Card>

      {me && bookings.length > 0 && (
        <Card>
          <h3>🧾 حجوزاتي</h3>
          {bookings.map((b) => (
            <div key={b.id} className={styles.bookingRow}>
              <b>{b.tour_type}</b> · {b.tour_date} {b.start_time} · {b.hours} ساعة · ${(b.total_cents / 100).toFixed(2)} ·{' '}
              <span className="badge">{STATUS_AR[b.status] ?? b.status}</span>{' '}
              <span className="muted">{b.role === 'client' ? 'مع المرشد' : 'مع العميل'} {b.other?.name ?? ''}</span>
              <div className={styles.bookingActions}>
                {b.role === 'guide' && b.status === 'pending' && (
                  <>
                    <button className="btn" onClick={() => bookingAction(b.id, 'respondguidebooking', { decision: 'accept' })}>قبول</button>
                    <button className="btn btn-ghost" onClick={() => bookingAction(b.id, 'respondguidebooking', { decision: 'decline' })}>رفض</button>
                  </>
                )}
                {b.role === 'guide' && b.status === 'accepted' && (
                  <button className="btn btn-gold" onClick={() => bookingAction(b.id, 'completeguidebooking')}>تأكيد إتمام الجولة</button>
                )}
                {b.role === 'client' && (b.status === 'pending' || b.status === 'accepted') && (
                  <button className="btn btn-ghost" onClick={() => bookingAction(b.id, 'cancelguidebooking')}>إلغاء الحجز</button>
                )}
                {b.role === 'client' && b.status === 'completed' && rateFor !== b.id && (
                  <button className="btn" onClick={() => setRateFor(b.id)}>قيّم المرشد</button>
                )}
              </div>
              {rateFor === b.id && (
                <div className={styles.rateBox}>
                  <label>التقييم (1–5)</label>
                  <input type="number" min={1} max={5} value={rateVal} onChange={(e) => setRateVal(Number(e.target.value))} />
                  <label>تعليق</label>
                  <textarea value={rateComment} onChange={(e) => setRateComment(e.target.value)} rows={2} />
                  <button className="btn btn-gold" onClick={() => submitRate(b.id)}>أرسل التقييم</button>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      {me?.role === 'traveler' && (
        <Card>
          <h3>✏️ ملفي كمرشد {myProfile ? '(لديك ملف — عدّله هنا)' : '(أنشئ ملفك)'}</h3>
          <form onSubmit={saveProfile}>
            <div className={styles.formRow}>
              <div>
                <label>المدينة</label>
                <input value={pCity} onChange={(e) => setPCity(e.target.value)} required />
              </div>
              <div>
                <label>رمز الدولة</label>
                <input value={pCountry} onChange={(e) => setPCountry(e.target.value.toUpperCase())} placeholder="EG" required />
              </div>
            </div>
            <label>أنواع الجولات (مفصولة بفاصلة)</label>
            <input value={pTypes} onChange={(e) => setPTypes(e.target.value)} placeholder="مشي,طعام,تاريخ" />
            <label>اللغات (رموز مفصولة بفاصلة)</label>
            <input value={pLangs} onChange={(e) => setPLangs(e.target.value)} placeholder="ar,en" />
            <div className={styles.formRow}>
              <div>
                <label>السعر/ساعة ($)</label>
                <input type="number" min={1} step="0.5" value={pRate} onChange={(e) => setPRate(e.target.value)} required />
              </div>
              <div>
                <label>سنوات الإقامة</label>
                <input type="number" min={0} value={pYears} onChange={(e) => setPYears(e.target.value)} required />
              </div>
              <div>
                <label>أقصى حجم مجموعة</label>
                <input type="number" min={1} value={pMaxGroup} onChange={(e) => setPMaxGroup(e.target.value)} required />
              </div>
            </div>
            <label>نبذة عنك</label>
            <textarea value={pBio} onChange={(e) => setPBio(e.target.value)} rows={3} />
            <label>
              <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} style={{ width: 'auto' }} /> ملفي نشط ويظهر في الدليل
            </label>
            <br />
            <button className="btn" type="submit">حفظ ملف المرشد</button>
          </form>
        </Card>
      )}
      {me && me.role !== 'traveler' && (
        <p className="muted">ملف المرشد متاح لحسابات المسافرين (traveler) فقط.</p>
      )}
    </Shell>
  );
}
