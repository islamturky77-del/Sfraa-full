'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';

interface Trip {
  id: string;
  destination: string;
  title: string;
  start_date: string;
  end_date: string;
  days: number;
  price_cents: number;
  seats_total: number;
  seats_taken: number;
  remaining_seats: number;
  program: Record<string, unknown> | null;
  includes: string[];
  poster_url: string | null;
  status: 'open' | 'closed';
  created_at: string;
}

interface TripBooking {
  id: string;
  trip_id: string;
  user_id: string;
  seats: number;
  total_cents: number;
  status: 'active' | 'cancelled';
  created_at: string;
}

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [myBookings, setMyBookings] = useState<TripBooking[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [me, setMe] = useState<{ id: string } | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const [seats, setSeats] = useState<Record<string, number>>({});

  // Admin poster editor
  const [editId, setEditId] = useState('');
  const [fDest, setFDest] = useState('');
  const [fTitle, setFTitle] = useState('');
  const [fStart, setFStart] = useState('');
  const [fEnd, setFEnd] = useState('');
  const [fDays, setFDays] = useState('5');
  const [fPrice, setFPrice] = useState(''); // dollars, converted to cents
  const [fSeatsTotal, setFSeatsTotal] = useState('12');
  const [fIncludes, setFIncludes] = useState('');
  const [fPoster, setFPoster] = useState('');
  const [fStatus, setFStatus] = useState('open');

  const load = useCallback(async () => {
    const r = await fetch('/api/trips');
    const d = await r.json();
    if (d.ok) {
      setTrips(d.trips);
      setMyBookings(d.my_bookings ?? []);
      setIsAdmin(d.is_admin ?? false);
    } else {
      setErr(d.error || 'تعذر تحميل الرحلات');
    }
    const u = await fetch('/api/auth/me').then((x) => x.json()).catch(() => ({}));
    if (u.ok && u.user) setMe(u.user);
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  function startEdit(t?: Trip) {
    setEditId(t?.id ?? '');
    setFDest(t?.destination ?? '');
    setFTitle(t?.title ?? '');
    setFStart(t?.start_date ?? '');
    setFEnd(t?.end_date ?? '');
    setFDays(String(t?.days ?? 5));
    setFPrice(t ? String(t.price_cents / 100) : '');
    setFSeatsTotal(String(t?.seats_total ?? 12));
    setFIncludes((t?.includes ?? []).join(', '));
    setFPoster(t?.poster_url ?? '');
    setFStatus(t?.status ?? 'open');
    setErr('');
    setMsg('');
  }

  async function saveTrip(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    const r = await fetch('/api/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editId || undefined,
        destination: fDest,
        title: fTitle,
        start_date: fStart,
        end_date: fEnd,
        days: Number(fDays),
        price_cents: Math.round(Number(fPrice) * 100),
        seats_total: Number(fSeatsTotal),
        includes: fIncludes.split(',').map((s) => s.trim()).filter(Boolean),
        poster_url: fPoster || null,
        status: fStatus,
      }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر حفظ الرحلة');
    setMsg(editId ? 'تم تحديث الرحلة.' : 'تم إنشاء الرحلة الجماعية.');
    setEditId('');
    load();
  }

  async function bookTrip(trip: Trip) {
    setErr('');
    setMsg('');
    const n = seats[trip.id] ?? 1;
    const r = await fetch(`/api/trips/${trip.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'bookgrouptrip', seats: n }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر الحجز');
    setMsg(`تم حجز ${n} مقعد في «${trip.title}» — الإجمالي $${(d.booking.total_cents / 100).toFixed(2)} (وضع تجريبي، لا يوجد دفع حقيقي).`);
    load();
  }

  async function cancelBooking(tripId: string, bookingId: string) {
    setErr('');
    setMsg('');
    const r = await fetch(`/api/trips/${tripId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancelgrouptripbooking', booking_id: bookingId }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر إلغاء الحجز');
    setMsg('تم إلغاء الحجز واسترداد كامل المبلغ (وضع تجريبي).');
    load();
  }

  async function deleteTrip(tripId: string) {
    if (!window.confirm('حذف هذه الرحلة نهائيًا؟')) return;
    setErr('');
    setMsg('');
    const r = await fetch(`/api/trips/${tripId}`, { method: 'DELETE' });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر حذف الرحلة');
    setMsg('تم حذف الرحلة.');
    load();
  }

  return (
    <Shell>
      <h1>👥 رحلات جماعية</h1>
      <p className="muted">سافر مع مجموعة — المقاعد محدودة والسعر ثابت عند الحجز. وضع تجريبي: لا يوجد دفع حقيقي.</p>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}

      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : trips.length === 0 ? (
        <p className="muted">لا توجد رحلات جماعية حاليًا.</p>
      ) : (
        <div className="grid">
          {trips.map((t) => {
            const mine = myBookings.filter((b) => b.trip_id === t.id && b.status === 'active');
            return (
              <Card key={t.id}>
                {t.poster_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.poster_url} alt={t.title} style={{ width: '100%', borderRadius: '0.8rem', marginBottom: '0.6rem' }} />
                )}
                <b>{t.title}</b>{' '}
                <span className="badge">{t.status === 'open' ? 'مفتوحة' : 'مغلقة'}</span>
                <p className="muted">
                  📍 {t.destination} · {t.start_date} → {t.end_date} · {t.days} أيام
                </p>
                <p>
                  <b>${(t.price_cents / 100).toFixed(2)}</b> للشخص · المقاعد المتبقية: <b>{t.remaining_seats}</b> من {t.seats_total}
                </p>
                {t.includes.length > 0 && <p className="muted">يشمل: {t.includes.join('، ')}</p>}
                {t.program && (
                  <details>
                    <summary>البرنامج</summary>
                    <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>{JSON.stringify(t.program, null, 2)}</pre>
                  </details>
                )}
                {me && t.status === 'open' && t.remaining_seats > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.6rem' }}>
                    <input
                      type="number"
                      min={1}
                      max={t.remaining_seats}
                      value={seats[t.id] ?? 1}
                      onChange={(e) => setSeats((s) => ({ ...s, [t.id]: Number(e.target.value) }))}
                      style={{ width: '90px' }}
                      aria-label="عدد المقاعد"
                    />
                    <button className="btn btn-gold" onClick={() => bookTrip(t)}>
                      احجز ({((seats[t.id] ?? 1) * t.price_cents / 100).toFixed(2)}$)
                    </button>
                  </div>
                )}
                {!me && <p className="muted">سجّل الدخول من <Link href="/auth">صفحة الدخول</Link> للحجز.</p>}
                {mine.length > 0 && (
                  <div style={{ marginTop: '0.6rem' }}>
                    {mine.map((b) => (
                      <p key={b.id} className="muted">
                        ✅ حجزك: {b.seats} مقعد — ${(b.total_cents / 100).toFixed(2)}{' '}
                        <button className="btn btn-ghost" onClick={() => cancelBooking(t.id, b.id)}>إلغاء الحجز (استرداد كامل)</button>
                      </p>
                    ))}
                  </div>
                )}
                {isAdmin && (
                  <div style={{ marginTop: '0.6rem', display: 'flex', gap: '0.5rem' }}>
                    <button className="btn" onClick={() => startEdit(t)}>تعديل الملصق</button>
                    <button className="btn btn-ghost" onClick={() => deleteTrip(t.id)}>حذف</button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <Card>
          <h3>🛠️ محرر ملصق رحلة جماعية (للمشرف فقط)</h3>
          <p className="muted">
            {editId ? 'تعديل رحلة موجودة — اترك الحقل فارغًا لإنشاء رحلة جديدة من زر «جديد».' : 'إنشاء رحلة جديدة.'}{' '}
            <button className="btn btn-ghost" onClick={() => startEdit(undefined)}>رحلة جديدة</button>
          </p>
          <form onSubmit={saveTrip}>
            <label>الوجهة</label>
            <input value={fDest} onChange={(e) => setFDest(e.target.value)} placeholder="اليونان — أثينا وسانتوريني" required />
            <label>عنوان الرحلة</label>
            <input value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="أثينا وسانتوريني" required />
            <div style={{ display: 'flex', gap: '0.7rem' }}>
              <div style={{ flex: 1 }}>
                <label>من</label>
                <input type="date" value={fStart} onChange={(e) => setFStart(e.target.value)} required />
              </div>
              <div style={{ flex: 1 }}>
                <label>إلى</label>
                <input type="date" value={fEnd} onChange={(e) => setFEnd(e.target.value)} required />
              </div>
              <div style={{ flex: 1 }}>
                <label>الأيام</label>
                <input type="number" min={1} value={fDays} onChange={(e) => setFDays(e.target.value)} required />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.7rem' }}>
              <div style={{ flex: 1 }}>
                <label>السعر للشخص ($)</label>
                <input type="number" min={0} step="0.01" value={fPrice} onChange={(e) => setFPrice(e.target.value)} placeholder="1450" required />
              </div>
              <div style={{ flex: 1 }}>
                <label>إجمالي المقاعد</label>
                <input type="number" min={1} value={fSeatsTotal} onChange={(e) => setFSeatsTotal(e.target.value)} required />
              </div>
              <div style={{ flex: 1 }}>
                <label>الحالة</label>
                <select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                  <option value="open">مفتوحة</option>
                  <option value="closed">مغلقة</option>
                </select>
              </div>
            </div>
            <label>يشمل (مفصولة بفاصلة)</label>
            <input value={fIncludes} onChange={(e) => setFIncludes(e.target.value)} placeholder="طيران، فندق 4 نجوم، جولات" />
            <label>رابط صورة الملصق (ارفعها عبر /api/uploads ثم الصق الرابط)</label>
            <input value={fPoster} onChange={(e) => setFPoster(e.target.value)} placeholder="https://…" />
            <br />
            <button className="btn" type="submit">{editId ? 'حفظ التعديلات' : 'إنشاء الرحلة'}</button>
          </form>
        </Card>
      )}
    </Shell>
  );
}
