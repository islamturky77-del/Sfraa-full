'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import styles from './consultations.module.css';

interface Consultation {
  id: string;
  traveler_id: string;
  client_id: string;
  price_cents: number;
  status: 'active' | 'expired';
  expires_at: string;
  created_at: string;
  role: 'client' | 'traveler';
  other: { id: string; name: string; username: string; avatar_url: string | null } | null;
}

interface Traveler {
  id: string;
  name: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  consult_price_cents: number;
  is_verified: boolean;
}

interface ChatMsg {
  id: string;
  consultation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export default function ConsultationsPage() {
  const [list, setList] = useState<Consultation[]>([]);
  const [travelers, setTravelers] = useState<Traveler[]>([]);
  const [me, setMe] = useState<{ id: string } | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const [openId, setOpenId] = useState<string | null>(null);
  const [chat, setChat] = useState<{ consultation: Consultation; other: Traveler | null; role: string; messages: ChatMsg[] } | null>(null);
  const [draft, setDraft] = useState('');

  const [bookTraveler, setBookTraveler] = useState('');

  const loadList = useCallback(async () => {
    const r = await fetch('/api/consultations');
    const d = await r.json();
    if (d.ok) setList(d.consultations);
    else setErr(d.error || 'تعذر تحميل الاستشارات');
  }, []);

  const loadTravelers = useCallback(async () => {
    const r = await fetch('/api/consultations?travelers=1');
    const d = await r.json();
    if (d.ok) setTravelers(d.travelers);
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      loadList(),
      loadTravelers(),
      fetch('/api/auth/me').then((r) => r.json()).then((d) => { if (d.ok && d.user) setMe(d.user); }).catch(() => undefined),
    ]).finally(() => setLoading(false));
  }, [loadList, loadTravelers]);

  async function openChat(id: string) {
    setOpenId(id);
    const r = await fetch(`/api/consultations/${id}`);
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر فتح المحادثة');
    setChat(d);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!openId || !draft.trim()) return;
    setErr('');
    const r = await fetch(`/api/consultations/${openId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: draft }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر إرسال الرسالة');
    setDraft('');
    openChat(openId);
  }

  async function book(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    const r = await fetch('/api/consultations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ traveler_id: bookTraveler }),
    });
    const d = await r.json();
    if (!d.ok) return setErr(d.error || 'تعذر حجز الاستشارة');
    setMsg(
      d.reused
        ? 'لديك استشارة نشطة مع هذا المسافر — تم فتحها بدون رسوم إضافية.'
        : `تم حجز الاستشارة لمدة أسبوع مقابل $${(d.consultation.price_cents / 100).toFixed(2)}${d.gold_discount_applied ? ' (بخصم النادي الذهبي 30%)' : ''} — وضع تجريبي، لا يوجد دفع حقيقي.`,
    );
    loadList();
    openChat(d.consultation.id);
  }

  const selectedTraveler = travelers.find((t) => t.id === bookTraveler);

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>💬 استشارات السفر</h1>
        <p>محادثة خاصة لمدة أسبوع مع مسافر خبير — بسعر المسافر، وخصم 30% لأعضاء النادي الذهبي. وضع تجريبي: لا يوجد دفع حقيقي.</p>
      </div>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}
      {!me && <p className="muted">سجّل الدخول من <Link href="/auth">صفحة الدخول</Link> لعرض استشاراتك وحجز استشارة جديدة.</p>}

      <h2 className={styles.sectionTitle}>👑 مسافرون خبراء — اختر مستشارك</h2>
      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : travelers.length === 0 ? (
        <p className="muted">لا يوجد مسافرون يقدمون استشارات مدفوعة حاليًا.</p>
      ) : (
        <div className={styles.consultantGrid}>
          {travelers.map((t) => (
            <article key={t.id} className={styles.consultantCard}>
              <span className={styles.crown} aria-hidden title="مسافر خبير">👑</span>
              <div className={styles.head}>
                {t.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.avatar_url} alt={t.name} className={styles.avatar} />
                ) : (
                  <span className={styles.avatarFallback} aria-hidden>{t.name[0]}</span>
                )}
                <div>
                  <span className={styles.name}>{t.name} {t.is_verified ? <span className={styles.verified}>✓</span> : ''}</span>
                  <br />
                  <span className={styles.city}>@{t.username}{t.city ? ` · ${t.city}` : ''}</span>
                </div>
              </div>
              {t.bio && <p className={styles.bio}>{t.bio}</p>}
              <p className={styles.goldNote}>✦ أسبوع كامل من المحادثة الخاصة · خصم 30% لأعضاء النادي الذهبي</p>
              <div className={styles.foot}>
                <span className={styles.price}>${(t.consult_price_cents / 100).toFixed(2)} <small>/ أسبوع</small></span>
                <button
                  className="btn btn-gold"
                  onClick={() => { setBookTraveler(t.id); document.getElementById('book-consultation')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                >
                  احجز استشارة
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Card>
        <h3 id="book-consultation">➕ احجز استشارة جديدة</h3>
        {travelers.length > 0 && (
          <form onSubmit={book}>
            <label>المسافر</label>
            <select value={bookTraveler} onChange={(e) => setBookTraveler(e.target.value)} required>
              <option value="">اختر مسافرًا…</option>
              {travelers.map((t) => (
                <option key={t.id} value={t.id}>{t.name} (@{t.username}) — ${(t.consult_price_cents / 100).toFixed(2)}/أسبوع</option>
              ))}
            </select>
            {selectedTraveler && (
              <p className="muted">
                {selectedTraveler.bio ?? ''} {selectedTraveler.city ? `· ${selectedTraveler.city}` : ''}
                <br />السعر: <b>${(selectedTraveler.consult_price_cents / 100).toFixed(2)}</b> للأسبوع · لأعضاء النادي الذهبي: <b>${(selectedTraveler.consult_price_cents * 0.7 / 100).toFixed(2)}</b>
              </p>
            )}
            <button className="btn btn-gold" type="submit" disabled={!bookTraveler || !me}>احجز استشارة أسبوعية</button>
          </form>
        )}
      </Card>

      <h2 className={styles.sectionTitle}>📋 استشاراتي</h2>
      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : list.length === 0 ? (
        <p className="muted">لا توجد استشارات بعد.</p>
      ) : (
        <div className={styles.myGrid}>
          {list.map((c) => (
            <article key={c.id} className={styles.myCard}>
              <div className={styles.head}>
                {c.other?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.other.avatar_url} alt={c.other?.name ?? ''} className={styles.avatar} />
                ) : (
                  <span className={styles.avatarFallback} aria-hidden>{(c.other?.name ?? '؟')[0]}</span>
                )}
                <div>
                  <span className={styles.name}>{c.other?.name ?? '—'}</span>
                  <br />
                  <span className="badge">{c.status === 'active' ? 'نشطة' : 'منتهية'}</span>
                </div>
              </div>
              <p>
                {c.role === 'client' ? 'أنت العميل' : 'أنت المسافر'} · <b style={{ color: '#92400e' }}>${(c.price_cents / 100).toFixed(2)}</b> · تنتهي {new Date(c.expires_at).toLocaleDateString('ar-EG')}
              </p>
              <button className="btn btn-gold" onClick={() => openChat(c.id)}>{openId === c.id ? 'المحادثة مفتوحة بالأسفل' : 'افتح المحادثة'}</button>
            </article>
          ))}
        </div>
      )}

      {chat && (
        <Card>
          <h3>💬 محادثة مع {chat.other?.name ?? '—'}</h3>
          <p className="muted">
            الحالة: {chat.consultation.status === 'active' ? 'نشطة' : 'منتهية'} · تنتهي {new Date(chat.consultation.expires_at).toLocaleString('ar-EG')}
          </p>
          <div className={styles.chatBox}>
            {chat.messages.length === 0 && <p className="muted">لا توجد رسائل بعد — ابدأ المحادثة.</p>}
            {chat.messages.map((m) => {
              const mineMsg = me && m.sender_id === me.id;
              return (
                <div key={m.id} className={`${styles.chatMsg} ${mineMsg ? styles.chatMsgMine : styles.chatMsgOther}`}>
                  <span className={mineMsg ? styles.bubbleMine : styles.bubbleOther}>
                    {m.body}
                  </span>
                  <div className={styles.chatTime}>{new Date(m.created_at).toLocaleString('ar-EG')}</div>
                </div>
              );
            })}
          </div>
          {chat.consultation.status === 'active' ? (
            <form onSubmit={sendMessage} className={styles.chatForm}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="اكتب رسالتك…" />
              <button className="btn" type="submit">إرسال</button>
            </form>
          ) : (
            <p className="muted">انتهت هذه الاستشارة — احجز استشارة جديدة من الأعلى.</p>
          )}
        </Card>
      )}
    </Shell>
  );
}
