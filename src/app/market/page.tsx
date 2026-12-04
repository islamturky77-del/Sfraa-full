'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { GIFTS, AD_CREATOR_SHARE, formatUsd } from '@/lib/money';
import { coverFor } from '@/lib/images';
import styles from './market.module.css';

interface Seller { name: string; username: string; avatar_url: string | null }
interface Souvenir {
  id: string; seller_id: string; country_code: string; title: string;
  story: string | null; place_bought: string | null; price_cents: number;
  photo_url: string | null; category: string | null; status: string;
  created_at: string; seller: Seller | null;
}
interface Msg { id: string; sender_id: string; body: string; created_at: string; sender: { name: string } | null }
interface RatingRow { rating: number; comment: string | null; rater: { name: string } | null; created_at: string }

const CATEGORIES = ['تذكار', 'ملابس', 'طعام', 'حرف يدوية', 'فن', 'أخرى'];

interface Campaign {
  id: string;
  title: string | null;
  body: string | null;
  target_country_code: string | null;
  price_cents: number;
  traveler_name: string | null;
  first_experience: { id: string; title: string } | null;
  expires_at: string | null;
}

export default function MarketPage() {
  const [me, setMe] = useState<{ id: string; name: string; role: string } | null>(null);
  const [items, setItems] = useState<Souvenir[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', country_code: '', price: '', category: 'تذكار', story: '', place_bought: '', photo_url: '' });
  const [threadId, setThreadId] = useState<string | null>(null);
  const [thread, setThread] = useState<Msg[]>([]);
  // True while a thread's messages are being fetched — until then the
  // empty thread array must not render as "لا توجد رسائل بعد".
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadTitle, setThreadTitle] = useState('');
  const [msgText, setMsgText] = useState('');
  const [ratings, setRatings] = useState<Record<string, { average: number | null; count: number; rows: RatingRow[] }>>({});
  const [rateFor, setRateFor] = useState<{ souvenirId: string; ratedId: string; name: string } | null>(null);
  const [rateVal, setRateVal] = useState(5);
  const [rateComment, setRateComment] = useState('');
  const [giftFor, setGiftFor] = useState<{ id: string; name: string } | null>(null);
  const [giftKey, setGiftKey] = useState('postcard');
  const [tipAmount, setTipAmount] = useState('');
  const [ads, setAds] = useState<Record<string, unknown>[]>([]);
  // True until /api/ads settles — until then the empty ads array must not
  // render as "لا توجد إعلانات بعد" as if it were real data.
  const [adsLoading, setAdsLoading] = useState(true);
  // Live public campaigns (the 3 seeded ones + any bought later) + the
  // 60/40 split calculator input (campaign price in $).
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [calcPrice, setCalcPrice] = useState('300');
  const [adForm, setAdForm] = useState({ traveler_id: '', experience_id: '', price: '', title: '' });
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (country) qs.set('country_code', country);
    if (category) qs.set('category', category);
    if (maxPrice) qs.set('max_price_cents', String(Math.round(Number(maxPrice) * 100)));
    const res = await fetch(`/api/market?${qs.toString()}`);
    const d = await res.json();
    if (d.ok) setItems(d.souvenirs as Souvenir[]);
    else setError(d.error || 'تعذر تحميل السوق');
    setLoading(false);
  }, [country, category, maxPrice]);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => { if (d.ok && d.user) setMe(d.user); }).catch(() => undefined);
    fetch('/api/ads').then((r) => r.json()).then((d) => { if (d.ok) setAds(d.ads as Record<string, unknown>[]); }).catch(() => undefined).finally(() => setAdsLoading(false));
    fetch('/api/ads?public=1').then((r) => r.json()).then((d) => { if (d.ok) setCampaigns(d.ads as Campaign[]); }).catch(() => undefined).finally(() => setCampaignsLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function loadRatings(userId: string) {
    if (ratings[userId]) return;
    const res = await fetch(`/api/market/ratings?user_id=${userId}`);
    const d = await res.json();
    if (d.ok) setRatings((p) => ({ ...p, [userId]: { average: d.average, count: d.count, rows: d.ratings } }));
  }

  async function openThread(s: Souvenir) {
    setThreadId(s.id);
    setThreadTitle(s.title);
    setThread([]);
    setThreadLoading(true);
    try {
      const res = await fetch(`/api/market/${s.id}/messages`);
      const d = await res.json();
      if (d.ok) setThread(d.messages as Msg[]);
      else setError(d.error || 'تعذر فتح المحادثة');
    } finally {
      setThreadLoading(false);
    }
  }

  async function sendMessage() {
    if (!threadId || !msgText.trim()) return;
    const res = await fetch(`/api/market/${threadId}/messages`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: msgText }),
    });
    const d = await res.json();
    if (d.ok) { setMsgText(''); setThread((t) => [...t, d.message as Msg]); }
    else setError(d.error || 'تعذر إرسال الرسالة');
  }

  async function buy(s: Souvenir) {
    if (!confirm(`تأكيد الشراء: «${s.title}» مقابل ${formatUsd(s.price_cents)}؟ (وضع تجريبي — لا يوجد دفع حقيقي)`)) return;
    const res = await fetch(`/api/market/${s.id}`, { method: 'POST' });
    const d = await res.json();
    if (d.ok) { setNotice(d.note || 'تم الشراء بنجاح'); load(); setRateFor({ souvenirId: s.id, ratedId: s.seller_id, name: s.seller?.name ?? 'البائع' }); }
    else setError(d.error || 'تعذر إتمام الشراء');
  }

  async function submitSouvenir(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/market', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title, country_code: form.country_code,
        price_cents: Math.round(Number(form.price) * 100),
        category: form.category, story: form.story || undefined,
        place_bought: form.place_bought || undefined, photo_url: form.photo_url || undefined,
      }),
    });
    const d = await res.json();
    if (d.ok) { setShowForm(false); setForm({ title: '', country_code: '', price: '', category: 'تذكار', story: '', place_bought: '', photo_url: '' }); load(); }
    else setError(d.error || 'تعذر إضافة التذكار');
  }

  async function submitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!rateFor) return;
    const res = await fetch(`/api/market/${rateFor.souvenirId}/rate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: rateVal, comment: rateComment || undefined, rated_user_id: rateFor.ratedId }),
    });
    const d = await res.json();
    if (d.ok) { setNotice('شكرًا! تم حفظ تقييمك.'); setRateFor(null); setRateComment(''); }
    else setError(d.error || 'تعذر حفظ التقييم');
  }

  async function sendGift() {
    if (!giftFor) return;
    const res = await fetch('/api/earnings/gifts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sendgift', traveler_id: giftFor.id, gift_key: giftKey }),
    });
    const d = await res.json();
    if (d.ok) { setNotice(d.note || 'تم إرسال الهدية'); setGiftFor(null); }
    else setError(d.error || 'تعذر إرسال الهدية');
  }

  async function sendTip() {
    if (!giftFor || !tipAmount) return;
    const res = await fetch('/api/earnings/gifts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sendtip', traveler_id: giftFor.id, amount_cents: Math.round(Number(tipAmount) * 100) }),
    });
    const d = await res.json();
    if (d.ok) { setNotice(d.note || 'تم إرسال البقشيش'); setGiftFor(null); setTipAmount(''); }
    else setError(d.error || 'تعذر إرسال البقشيش');
  }

  async function createAd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/ads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        traveler_id: adForm.traveler_id, experience_id: adForm.experience_id,
        price_cents: Math.round(Number(adForm.price) * 100), title: adForm.title || undefined,
      }),
    });
    const d = await res.json();
    if (d.ok) { setNotice(d.note || 'تم إنشاء الإعلان'); setAdForm({ traveler_id: '', experience_id: '', price: '', title: '' }); }
    else setError(d.error || 'تعذر إنشاء الإعلان');
  }

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>🛍️ سوق الهدايا والتذكارات</h1>
        <p>تذكارات أصلية من رحلات حقيقية — كل المدفوعات هنا في وضع تجريبي، وتُسجَّل في أرباح البائع فقط.</p>
      </div>
      <ErrorBox msg={error} />
      {notice && <div className="notice">{notice}</div>}

      <Card>
        <h3>🔍 تصفية</h3>
        <div className={styles.filterRow}>
          <input placeholder="رمز الدولة (مثال: EG)" value={country} onChange={(e) => setCountry(e.target.value)} />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">كل الفئات</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="أقصى سعر ($)" type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <button className="btn" onClick={load}>بحث</button>
        </div>
      </Card>

      {me?.role === 'traveler' && (
        <Card>
          <button className="btn btn-gold" onClick={() => setShowForm(!showForm)}>{showForm ? 'إغلاق النموذج' : '➕ اعرض تذكارًا للبيع'}</button>
          {showForm && (
            <form onSubmit={submitSouvenir}>
              <label>العنوان</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <label>رمز الدولة (حرفان)</label>
              <input required maxLength={2} value={form.country_code} onChange={(e) => setForm({ ...form, country_code: e.target.value.toUpperCase() })} />
              <label>السعر ($)</label>
              <input required type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <label>الفئة</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <label>قصة التذكار</label>
              <textarea value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} rows={3} />
              <label>مكان الشراء</label>
              <input value={form.place_bought} onChange={(e) => setForm({ ...form, place_bought: e.target.value })} />
              <label>رابط الصورة</label>
              <input value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://… (ارفع الصورة من صفحة الرفع)" />
              <div style={{ marginTop: '0.75rem' }}><button className="btn" type="submit">نشر التذكار</button></div>
            </form>
          )}
        </Card>
      )}

      {loading ? <p className="muted">جارٍ التحميل…</p> : items.length === 0 ? (
        <p className="muted">لا توجد تذكارات مطابقة — جرّب تصفية مختلفة.</p>
      ) : (
        <div className={styles.itemGrid}>
          {items.map((s) => {
            const photo = coverFor(s.country_code, s.photo_url);
            return (
            <article key={s.id} className={styles.item}>
              <div className={styles.photoWrap}>
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt={s.title} />
                ) : (
                  <span className={styles.photoFallback} aria-hidden>🎁</span>
                )}
                {s.status === 'sold' && <span className={styles.soldTag}>مُباع</span>}
                <span className={styles.priceTag}>{formatUsd(s.price_cents)}</span>
              </div>
              <div className={styles.body}>
              <h3>{s.title}</h3>
              <p className={styles.badges}><span className="badge">{s.country_code}</span> {s.category && <span className="badge badge-purple">{s.category}</span>} {s.status === 'sold' ? <span className="badge">مُباع</span> : <span className="badge">متاح</span>}</p>
              <p className={styles.story}>{s.story || 'بدون قصة.'}</p>
              {s.place_bought && <p className={styles.place}>📍 اشتراه من: {s.place_bought}</p>}
              <p className={styles.price}>{formatUsd(s.price_cents)}</p>
              <p className={styles.seller}>
                {s.seller?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.seller.avatar_url} alt={s.seller?.name ?? ''} className={styles.sellerAvatar} />
                ) : (
                  <span className={styles.sellerInitial} aria-hidden>{(s.seller?.name ?? '؟')[0]}</span>
                )}
                البائع: {s.seller?.name ?? '—'} (@{s.seller?.username ?? '—'})
              </p>
              <button className="btn btn-ghost" onClick={() => { loadRatings(s.seller_id); }}>⭐ تقييمات البائع</button>
              {ratings[s.seller_id] && (
                <p className={styles.ratingLine}>
                  {ratings[s.seller_id].average !== null ? `متوسط التقييم: ${ratings[s.seller_id].average} ⭐ (${ratings[s.seller_id].count})` : 'لا توجد تقييمات بعد.'}
                </p>
              )}
              <div className={styles.actions}>
                {me && me.id !== s.seller_id && s.status === 'available' && (
                  <>
                    <button className="btn btn-gold" onClick={() => buy(s)}>🛒 شراء (تجريبي)</button>
                    <button className="btn btn-ghost" onClick={() => openThread(s)}>💬 مراسلة البائع</button>
                  </>
                )}
                {me && me.id !== s.seller_id && (
                  <button className="btn btn-gold" onClick={() => setGiftFor({ id: s.seller_id, name: s.seller?.name ?? 'البائع' })}>🎁 هدية / بقشيش</button>
                )}
                {me && me.id === s.seller_id && s.status === 'available' && (
                  <button className="btn btn-ghost" onClick={async () => {
                    const res = await fetch(`/api/market/${s.id}`, { method: 'DELETE' });
                    const d = await res.json();
                    if (d.ok) load(); else setError(d.error || 'تعذر الحذف');
                  }}>🗑️ حذف</button>
                )}
                {s.status === 'sold' && me && (
                  <button className="btn btn-ghost" onClick={() => setRateFor({ souvenirId: s.id, ratedId: me.id === s.seller_id ? '' : s.seller_id, name: me.id === s.seller_id ? 'المشتري' : (s.seller?.name ?? 'البائع') })}>
                    ⭐ قيّم الصفقة
                  </button>
                )}
              </div>
              </div>
            </article>
            );
          })}
        </div>
      )}

      {rateFor && rateFor.ratedId && (
        <Card>
          <h3>⭐ تقييم الصفقة — {rateFor.name}</h3>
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
      {rateFor && !rateFor.ratedId && (
        <Card>
          <p className="muted">لتقييم المشتري، افتح محادثة الصفقة واختر المشتري من الرسائل — معرّف المشتري يُسجَّل في المحادثة عند الشراء.</p>
          <button className="btn btn-ghost" onClick={() => setRateFor(null)}>إغلاق</button>
        </Card>
      )}

      {giftFor && (
        <Card>
          <h3>🎁 هدية أو بقشيش إلى {giftFor.name}</h3>
          <p className="muted">وضع تجريبي — تُسجَّل القيمة في أرباح المسافر فقط، ولا يوجد دفع حقيقي.</p>
          <label>اختر هدية (سعر ثابت من الكتالوج)</label>
          <select value={giftKey} onChange={(e) => setGiftKey(e.target.value)}>
            {GIFTS.map((g) => <option key={g.key} value={g.key}>{g.luxury ? '👑 ' : ''}{g.emoji} {g.name_ar} — {formatUsd(g.price_cents)}</option>)}
          </select>
          <div style={{ marginTop: '0.5rem' }}><button className="btn btn-gold" onClick={sendGift}>إرسال الهدية</button></div>
          <label>أو بقشيش بمبلغ حر ($)</label>
          <input type="number" min="0.01" step="0.01" value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} />
          <div style={{ marginTop: '0.5rem' }}><button className="btn" onClick={sendTip}>إرسال البقشيش</button></div>
          <div style={{ marginTop: '0.5rem' }}><button className="btn btn-ghost" onClick={() => setGiftFor(null)}>إغلاق</button></div>
        </Card>
      )}

      {threadId && (
        <Card>
          <h3>💬 محادثة: {threadTitle}</h3>
          {threadLoading ? <p className="muted">جارٍ تحميل الرسائل…</p> : thread.length === 0 ? <p className="muted">لا توجد رسائل بعد.</p> : thread.map((m) => (
            <p key={m.id}><b>{m.sender?.name ?? '—'}:</b> {m.body} <span className="muted">· {new Date(m.created_at).toLocaleString('ar')}</span></p>
          ))}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="اكتب رسالتك…" />
            <button className="btn" onClick={sendMessage}>إرسال</button>
            <button className="btn btn-ghost" onClick={() => { setThreadId(null); setThread([]); }}>إغلاق</button>
          </div>
        </Card>
      )}

      <Card>
        <h3>📣 الحملات المموّلة الحية</h3>
        <p className="muted">كل حملة تظهر فقط في تجارب مسافر واحد في دولة واحدة — نصيب المسافر 60% من سعر الحملة، ونصيب إدارة sfraa هو 40%.</p>
        {campaignsLoading ? <p className="muted">جارٍ تحميل الحملات…</p> : campaigns.length === 0 ? <p className="muted">لا توجد حملات مموّلة حية الآن.</p> : campaigns.map((c) => {
          const travShare = Math.round(c.price_cents * AD_CREATOR_SHARE);
          return (
            <div key={c.id} style={{ borderBottom: '1px solid var(--hatch-widget-border, #e5e7eb)', padding: '0.6rem 0' }}>
              <p style={{ margin: '0 0 0.25rem' }}><b>📣 {c.title ?? 'إعلان مموّل'}</b> · {c.target_country_code ?? ''}</p>
              {c.body && <p className="muted" style={{ margin: '0 0 0.25rem' }}>{c.body}</p>}
              <p style={{ margin: '0 0 0.25rem' }}>
                يظهر في تجارب {c.traveler_name ?? 'المسافر'} فقط · سعر الحملة {formatUsd(c.price_cents)} ·{' '}
                <b>{formatUsd(travShare)}</b> (60%) للمسافر و <b>{formatUsd(c.price_cents - travShare)}</b> (40%) لإدارة sfraa
              </p>
              {c.first_experience && (
                <p style={{ margin: '0.25rem 0 0' }}>
                  <Link href={`/experience/${c.first_experience.id}`} className="btn btn-ghost">👀 شاهد الإعلان حيًّا في «{c.first_experience.title}»</Link>
                </p>
              )}
            </div>
          );
        })}
        <h4 style={{ marginTop: '1rem' }}>🧮 حاسبة تقسيم الإعلان</h4>
        <p className="muted">اكتب سعر الحملة لتعرف نصيب المسافر (60%) ونصيب إدارة sfraa (40%).</p>
        <label>سعر الحملة ($)</label>
        <input type="number" min="0" step="1" value={calcPrice} onChange={(e) => setCalcPrice(e.target.value)} placeholder="مثال: 300" />
        {(() => {
          const cents = Math.max(0, Math.round(Number(calcPrice || 0) * 100));
          const trav = Math.round(cents * AD_CREATOR_SHARE);
          return (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <span className="badge">💰 سعر الحملة: {formatUsd(cents)}</span>
              <span className="badge badge-purple">✈️ نصيب المسافر (60%): {formatUsd(trav)}</span>
              <span className="badge">🏛️ نصيب إدارة sfraa (40%): {formatUsd(cents - trav)}</span>
            </div>
          );
        })()}
      </Card>

      <Card>
        <h3>📣 إعلاناتي المموّلة</h3>
        <p className="muted">الإعلان يظهر فقط في تجارب مسافر واحد في دولة واحدة لمدة 30 يومًا، ويحصل المسافر على 60% فورًا (وضع تجريبي).</p>
        {adsLoading ? <p className="muted">جارٍ تحميل الإعلانات…</p> : ads.length === 0 ? <p className="muted">لا توجد إعلانات بعد.</p> : ads.map((a) => (
          <p key={String(a.id)}>
            <b>{String((a as Record<string, unknown>).title ?? 'إعلان')}</b> · {String((a as Record<string, unknown>).country_code ?? '')} · {formatUsd(Number((a as Record<string, unknown>).price_cents ?? 0))} · {String((a as Record<string, unknown>).status ?? '')} · ينتهي {new Date(String((a as Record<string, unknown>).expires_at ?? '')).toLocaleDateString('ar')} · {String((a as Record<string, unknown>).side) === 'buyer' ? 'اشتريتُه' : 'في تجاربي'}
          </p>
        ))}
        {me && (
          <form onSubmit={createAd}>
            <label>معرّف المسافر (traveler_id)</label>
            <input required value={adForm.traveler_id} onChange={(e) => setAdForm({ ...adForm, traveler_id: e.target.value })} />
            <label>معرّف التجربة (experience_id)</label>
            <input required value={adForm.experience_id} onChange={(e) => setAdForm({ ...adForm, experience_id: e.target.value })} />
            <label>عنوان الإعلان (اختياري)</label>
            <input value={adForm.title} onChange={(e) => setAdForm({ ...adForm, title: e.target.value })} />
            <label>السعر ($)</label>
            <input required type="number" min="0.01" step="0.01" value={adForm.price} onChange={(e) => setAdForm({ ...adForm, price: e.target.value })} />
            <div style={{ marginTop: '0.75rem' }}><button className="btn" type="submit">إنشاء إعلان مموّل (تجريبي)</button></div>
          </form>
        )}
      </Card>
    </Shell>
  );
}
