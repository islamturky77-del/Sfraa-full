'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox, EmptyState } from '@/components/ui';
import { ReportButton, BlockButton } from '@/components/ReportBlock';
import styles from '@/components/community.module.css';

interface UserLite { id: string; name: string; username: string; avatar_url: string | null; is_verified?: boolean }
interface Trip {
  id: string; destination: string; title: string; start_date: string; end_date: string;
  days: number; price_per_person: number; seats_total: number; seats_taken: number; seats_left: number;
  includes: string[]; status: string; description: string; rules: string;
  cost_breakdown: { label: string; amount: number }[];
  organizer: UserLite | null; is_organizer: boolean; my_status: string | null;
  pending_count: number; members: UserLite[];
  requests: { booking_id: string; user: UserLite | null; created_at: string }[];
}

export default function GroupTripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [fTitle, setFTitle] = useState('');
  const [fDest, setFDest] = useState('');
  const [fStart, setFStart] = useState('');
  const [fEnd, setFEnd] = useState('');
  const [fSeats, setFSeats] = useState('6');
  const [fDesc, setFDesc] = useState('');
  const [fRules, setFRules] = useState('');
  const [fIncludes, setFIncludes] = useState('');
  const [breakdown, setBreakdown] = useState<{ label: string; amount: string }[]>([
    { label: 'إقامة', amount: '' },
    { label: 'مواصلات داخلية', amount: '' },
    { label: 'أكل وأنشطة', amount: '' },
  ]);

  const load = useCallback(async () => {
    const r = await fetch('/api/group-trips');
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
      setTrips(d.trips);
      setSignedIn(d.signed_in);
    } else setErr(d.error || 'تعذر تحميل الرحلات');
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  async function act(tripId: string, action: string, bookingId?: string) {
    setErr(''); setMsg('');
    const r = await fetch(`/api/group-trips/${tripId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, booking_id: bookingId }),
    });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) return setErr(d.error || 'تعذر تنفيذ الإجراء');
    const messages: Record<string, string> = {
      request: 'اتبعت طلبك للمنظم ✓ هيوصلك إشعار لما يرد',
      cancel_request: 'اتلغى طلبك',
      leave: 'خرجت من الرحلة',
      accept: 'قبلت الطلب ✓',
      reject: 'رفضت الطلب',
      close: 'اتقفلت الرحلة لطلبات جديدة',
      cancel_trip: 'اتلغت الرحلة واتبلغ المقبولين',
    };
    setMsg(messages[action] || 'تم ✓');
    load();
  }

  async function createTrip(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setMsg('');
    const r = await fetch('/api/group-trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: fTitle, destination: fDest, start_date: fStart, end_date: fEnd,
        seats_total: Number(fSeats), description: fDesc, rules: fRules,
        includes: fIncludes.split(',').map((s) => s.trim()).filter(Boolean),
        cost_breakdown: breakdown.map((b) => ({ label: b.label, amount: Number(b.amount) })),
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) return setErr(d.error || 'تعذر إنشاء الرحلة');
    setMsg('رحلتك اتنشرت 🎉 المسافرين يقدروا يطلبوا الانضمام دلوقتي');
    setShowForm(false);
    load();
  }

  const total = breakdown.reduce((s, b) => s + (Number(b.amount) || 0), 0);

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>👥 رحلات جماعية مفتوحة</h1>
        <p>
          أي مسافر يقدر ينظم رحلة ويدعو الشبكة تنضم له، بتقسيم تكلفة تقديري شفاف للفرد.
          مفيش دفع جوه سفرة — التكلفة تقديرية معلنة، والاتفاق والدفع بينكم برة التطبيق بعد القبول.
          بيانات التواصل ما بتظهرش لحد قبل القبول.
        </p>
      </div>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}

      <div className={styles.row} style={{ marginBottom: '1rem' }}>
        {signedIn ? (
          <button className="btn btn-gold" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'إخفاء النموذج' : '➕ نظّم رحلة جديدة'}
          </button>
        ) : (
          <p className="muted">سجّل الدخول من <Link href="/auth">صفحة الدخول</Link> عشان تنظم رحلة أو تطلب الانضمام.</p>
        )}
      </div>

      {showForm && (
        <Card>
          <h3>🗺️ رحلة جديدة</h3>
          <form onSubmit={createTrip}>
            <div className={styles.formGrid}>
              <div><label>عنوان الرحلة</label><input value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="أسبوع في إسطنبول على الهادي" required /></div>
              <div><label>الوجهة</label><input value={fDest} onChange={(e) => setFDest(e.target.value)} placeholder="تركيا — إسطنبول" required /></div>
              <div><label>من</label><input type="date" value={fStart} onChange={(e) => setFStart(e.target.value)} required /></div>
              <div><label>إلى</label><input type="date" value={fEnd} onChange={(e) => setFEnd(e.target.value)} required /></div>
              <div><label>عدد الأماكن (شاملك)</label><input type="number" min={2} max={50} value={fSeats} onChange={(e) => setFSeats(e.target.value)} required /></div>
            </div>
            <div className={styles.field}>
              <label>وصف الرحلة وبرنامجها</label>
              <textarea rows={3} value={fDesc} onChange={(e) => setFDesc(e.target.value)} placeholder="هنزور إيه، هنقعد فين، إيقاع الرحلة عامل إزاي…" />
            </div>
            <div className={styles.field}>
              <label>يشمل (مفصولة بفاصلة)</label>
              <input value={fIncludes} onChange={(e) => setFIncludes(e.target.value)} placeholder="إقامة مشتركة، جولات، مواصلات داخلية" />
            </div>
            <div className={styles.field}>
              <label>قواعد الرحلة</label>
              <textarea rows={2} value={fRules} onChange={(e) => setFRules(e.target.value)} placeholder="مثال: التأكيد قبل السفر بأسبوع، كل واحد يحجز طيرانه بنفسه…" />
            </div>
            <div className={styles.field}>
              <label>تقسيم التكلفة التقديرية للفرد ($) — الشفافية هي اللي بتخلي الناس تثق وتنضم</label>
              {breakdown.map((b, i) => (
                <div key={i} className={styles.row} style={{ marginTop: '0.4rem' }}>
                  <input style={{ flex: 2 }} value={b.label} placeholder="البند"
                    onChange={(e) => setBreakdown((arr) => arr.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input style={{ flex: 1 }} type="number" min={0} value={b.amount} placeholder="$"
                    onChange={(e) => setBreakdown((arr) => arr.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} />
                  {breakdown.length > 1 && (
                    <button type="button" className="btn btn-ghost" onClick={() => setBreakdown((arr) => arr.filter((_, j) => j !== i))}>✕</button>
                  )}
                </div>
              ))}
              <div className={styles.row}>
                <button type="button" className="btn btn-ghost" onClick={() => setBreakdown((arr) => [...arr, { label: '', amount: '' }])}>➕ بند</button>
                <b>الإجمالي التقديري للفرد: ${total}</b>
              </div>
            </div>
            <button className="btn btn-gold" type="submit">انشر الرحلة</button>
          </form>
        </Card>
      )}

      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : trips.length === 0 ? (
        <EmptyState icon="👥" title="لسه مفيش رحلات مفتوحة"
          description="كن أول منظم: انشر رحلتك الجاية وادعُ الشبكة تنضم لك بتقسيم تكلفة شفاف." />
      ) : (
        <div className={styles.grid}>
          {trips.map((t) => {
            const pct = t.seats_total ? Math.round((t.seats_taken / t.seats_total) * 100) : 0;
            return (
              <Card key={t.id}>
                <h3 style={{ margin: '0 0 0.3rem' }}>{t.title}</h3>
                <div className={styles.facts}>
                  <span>📍 {t.destination}</span>
                  <span>📅 {t.start_date} ← {t.end_date}</span>
                  <span>🗓️ {t.days} أيام</span>
                  <span>💺 باقي {t.seats_left} من {t.seats_total}</span>
                </div>
                <span className="badge">
                  {t.status === 'cancelled' ? '❌ ملغية' : t.status === 'open' ? (t.seats_left > 0 ? '🟢 مفتوحة' : '🔴 اكتملت') : '⚪ مغلقة'}
                </span>{' '}
                {t.my_status === 'confirmed' && <span className="badge badge-purple">✅ أنت مقبول</span>}
                {t.my_status === 'pending' && <span className="badge badge-purple">⏳ طلبك قيد المراجعة</span>}
                {t.is_organizer && <span className="badge badge-purple">👑 أنت المنظم</span>}
                <div className={styles.seatsBar}><div className={styles.seatsFill} style={{ width: `${pct}%` }} /></div>
                {t.organizer && (
                  <p className="muted" style={{ margin: '0.4rem 0' }}>
                    المنظم:{' '}
                    <Link href={`/creators/${t.organizer.id}`}>{t.organizer.name}</Link>
                    {t.organizer.is_verified ? ' ✔️' : ''} @{t.organizer.username}
                  </p>
                )}
                {t.description && <p style={{ lineHeight: 1.7 }}>{t.description}</p>}
                {t.includes.length > 0 && (
                  <div className={styles.chips}>
                    {t.includes.map((inc) => <span key={inc} className="badge badge-purple">✓ {inc}</span>)}
                  </div>
                )}
                <table className={styles.breakdown}>
                  <tbody>
                    {t.cost_breakdown.map((r, i) => (
                      <tr key={i}><td>{r.label}</td><td style={{ textAlign: 'left' }}>${r.amount}</td></tr>
                    ))}
                    <tr><td><b>التكلفة التقديرية للفرد</b></td><td style={{ textAlign: 'left' }}><b>${t.price_per_person}</b></td></tr>
                  </tbody>
                </table>
                <p className="muted" style={{ fontSize: '0.85rem' }}>تقديرية ومعلنة من المنظم — مفيش دفع جوه سفرة.</p>
                {t.rules && <p style={{ lineHeight: 1.7 }}><b>القواعد:</b> {t.rules}</p>}
                {t.members.length > 0 && (
                  <p className="muted">المقبولون: {t.members.map((m) => m.name).join('، ')}</p>
                )}

                <div className={styles.row}>
                  {signedIn && !t.is_organizer && t.status === 'open' && t.seats_left > 0 &&
                    t.my_status !== 'pending' && t.my_status !== 'confirmed' && (
                      <button className="btn btn-gold" onClick={() => act(t.id, 'request')}>🙋 اطلب الانضمام</button>
                    )}
                  {t.my_status === 'pending' && (
                    <button className="btn btn-ghost" onClick={() => act(t.id, 'cancel_request')}>إلغاء الطلب</button>
                  )}
                  {t.my_status === 'confirmed' && (
                    <button className="btn btn-ghost" onClick={() => act(t.id, 'leave')}>الخروج من الرحلة</button>
                  )}
                  {!signedIn && <Link className="btn btn-gold" href="/auth">سجّل الدخول للانضمام</Link>}
                  {t.organizer && !t.is_organizer && (
                    <>
                      <ReportButton targetType="user" targetId={t.organizer.id} />
                      <BlockButton userId={t.organizer.id} userName={t.organizer.name} />
                    </>
                  )}
                </div>

                {t.is_organizer && (
                  <div style={{ marginTop: '0.8rem', borderTop: '1px dashed #e5e7eb', paddingTop: '0.7rem' }}>
                    <b>طلبات الانضمام ({t.pending_count})</b>
                    {t.requests.length === 0 ? (
                      <p className="muted">مفيش طلبات لسه — شارك رحلتك مع الشبكة.</p>
                    ) : (
                      t.requests.map((r) => (
                        <div key={r.booking_id} className={styles.row}>
                          <span>{r.user ? <Link href={`/creators/${r.user.id}`}>{r.user.name}</Link> : 'مسافر'} @{r.user?.username}</span>
                          <button className="btn btn-gold" onClick={() => act(t.id, 'accept', r.booking_id)}>✅ قبول</button>
                          <button className="btn btn-ghost" onClick={() => act(t.id, 'reject', r.booking_id)}>رفض</button>
                        </div>
                      ))
                    )}
                    <div className={styles.row}>
                      {t.status === 'open' && <button className="btn btn-ghost" onClick={() => act(t.id, 'close')}>إغلاق الطلبات</button>}
                      {t.status !== 'cancelled' && (
                        <button className="btn btn-ghost" onClick={() => { if (window.confirm('إلغاء الرحلة نهائيًا وإبلاغ المقبولين؟')) act(t.id, 'cancel_trip'); }}>
                          إلغاء الرحلة
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </Shell>
  );
}
