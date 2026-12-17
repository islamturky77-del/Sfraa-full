'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox, EmptyState } from '@/components/ui';
import { ReportButton, BlockButton } from '@/components/ReportBlock';
import styles from '@/components/community.module.css';

interface Data {
  user: {
    id: string; name: string; username: string; avatar_url: string | null; bio: string | null;
    nationality: string | null; city: string | null; is_verified: boolean; role: string;
  };
  rank: number | null;
  stats: {
    experiences: number; views: number; likes_received: number; comments_received: number;
    followers: number; gifts_points: number; gifts_count: number; score: number;
    badges: { icon: string; label: string }[];
  } | null;
  experiences: { id: string; title: string; country_code: string; city: string | null; cover_image_url: string | null; views_count: number; likes_count: number }[];
  recent_gifts: { id: string; points: number; message: string | null; sender: { id: string; name: string } | null }[];
  following: boolean; is_me: boolean; my_points: number | null; signed_in: boolean;
}

export default function CreatorPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [giftPoints, setGiftPoints] = useState('10');
  const [giftMsg, setGiftMsg] = useState('');

  const load = useCallback(async () => {
    const r = await fetch(`/api/creators/${params.id}`);
    const d = await r.json().catch(() => ({}));
    if (d.ok) setData(d);
    else setErr(d.error || 'تعذر التحميل');
  }, [params.id]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  async function toggleFollow() {
    setErr(''); setMsg('');
    const r = await fetch(`/api/users/${params.id}/follow`, { method: 'POST' });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) return setErr(d.error || 'تعذر المتابعة');
    load();
  }

  async function gift() {
    setErr(''); setMsg('');
    const r = await fetch(`/api/creators/${params.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ points: Number(giftPoints), message: giftMsg }),
    });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) return setErr(d.error || 'تعذر إرسال الهدية');
    setMsg(`وصلت هديتك 🎁 نقاطك الباقية ${d.my_points}`);
    setGiftMsg('');
    load();
  }

  if (loading) return <Shell><p className="muted">جارٍ التحميل…</p></Shell>;
  if (!data) return <Shell><ErrorBox msg={err || 'المسافر غير موجود'} /></Shell>;

  const { user, stats } = data;
  return (
    <Shell>
      <div className={styles.hero}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {user.avatar_url
            ? <img className={`${styles.avatar} ${styles.avatarBig}`} src={user.avatar_url} alt="" />
            : <span className={`${styles.avatar} ${styles.avatarBig}`}>🧳</span>}
          <div style={{ flex: 1 }}>
            <h1>{user.name}{user.is_verified ? ' ✔️' : ''}</h1>
            <p>@{user.username}{user.city ? ` · 📍 ${user.city}` : ''}
              {data.rank ? ` · ⭐ ترتيبه ${data.rank} بين صنّاع محتوى سفرة` : ''}</p>
            {user.bio && <p>{user.bio}</p>}
          </div>
        </div>
      </div>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}

      {stats && (
        <>
          <div className={styles.statGrid}>
            <div className={styles.stat}><b>{stats.experiences}</b><span>تجربة</span></div>
            <div className={styles.stat}><b>{stats.views}</b><span>مشاهدة</span></div>
            <div className={styles.stat}><b>{stats.likes_received}</b><span>إعجاب</span></div>
            <div className={styles.stat}><b>{stats.comments_received}</b><span>تعليق</span></div>
            <div className={styles.stat}><b>{stats.followers}</b><span>متابع</span></div>
            <div className={styles.stat}><b>{stats.gifts_points}</b><span>🎁 نقاط هدايا</span></div>
            <div className={styles.stat}><b>{stats.score}</b><span>نقطة مكانة</span></div>
          </div>
          {stats.badges.length > 0 && (
            <div className={styles.chips}>
              {stats.badges.map((b) => <span key={b.label} className="badge">{b.icon} {b.label}</span>)}
            </div>
          )}
        </>
      )}

      {!data.is_me && (
        <Card>
          <div className={styles.row} style={{ marginTop: 0 }}>
            {data.signed_in ? (
              <button className="btn btn-gold" onClick={toggleFollow}>
                {data.following ? '✓ بتتابعه' : '➕ تابع المسافر'}
              </button>
            ) : (
              <Link className="btn btn-gold" href="/auth">سجّل الدخول للمتابعة والإهداء</Link>
            )}
            <ReportButton targetType="user" targetId={user.id} />
            <BlockButton userId={user.id} userName={user.name} />
          </div>
          {data.signed_in && (
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ margin: '0 0 0.4rem' }}>🎁 اهديه نقاط مجانية</h3>
              <p className="muted" style={{ margin: '0 0 0.5rem' }}>
                من نقاطك اللي كسبتها في سفرة (نقاطك دلوقتي: {data.my_points ?? 0}) — تقدير بلا فلوس،
                وتكسب نقاط جديدة من <Link href="/game">لعبة خمّن الدولة</Link>.
              </p>
              <div className={styles.row} style={{ marginTop: 0 }}>
                {[10, 25, 50, 100].map((n) => (
                  <button key={n} className={`btn ${giftPoints === String(n) ? 'btn-gold' : 'btn-ghost'}`}
                    onClick={() => setGiftPoints(String(n))}>{n}</button>
                ))}
                <input type="number" min={1} max={1000} value={giftPoints}
                  onChange={(e) => setGiftPoints(e.target.value)} style={{ width: 90 }} aria-label="عدد النقاط" />
              </div>
              <div className={styles.field}>
                <input value={giftMsg} onChange={(e) => setGiftMsg(e.target.value)}
                  placeholder="رسالة تقدير قصيرة (اختياري)" maxLength={200} />
              </div>
              <button className="btn btn-gold" onClick={gift}>ابعت الهدية 🎁</button>
            </div>
          )}
        </Card>
      )}

      {data.recent_gifts.length > 0 && (
        <Card>
          <h3 style={{ marginTop: 0 }}>🎁 أحدث الهدايا</h3>
          {data.recent_gifts.map((g) => (
            <p key={g.id} style={{ margin: '0.35rem 0' }}>
              <b>{g.points} نقطة</b> من {g.sender ? <Link href={`/creators/${g.sender.id}`}>{g.sender.name}</Link> : 'مسافر'}
              {g.message ? ` — «${g.message}»` : ''}
            </p>
          ))}
        </Card>
      )}

      <h2>🧳 تجارب {user.name}</h2>
      {data.experiences.length === 0 ? (
        <EmptyState icon="🧳" title="لسه ما نشرش تجارب" description="أول ما ينشر تجربة هتظهر هنا وتدخل إحصاءاته." />
      ) : (
        <div className={styles.grid}>
          {data.experiences.map((e) => (
            <Card key={e.id}>
              {e.cover_image_url && (
                <img src={e.cover_image_url} alt="" style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: '0.7rem' }} />
              )}
              <h3 style={{ margin: '0.6rem 0 0.3rem' }}><Link href={`/experience/${e.id}`}>{e.title}</Link></h3>
              <div className={styles.facts}>
                <span>📍 {e.city || e.country_code}</span>
                <span>👁️ {e.views_count}</span>
                <span>❤️ {e.likes_count}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="muted"><Link href="/creators">← كل صنّاع المحتوى</Link> · <Link href={`/profile/${user.id}`}>البروفايل والجواز</Link></p>
    </Shell>
  );
}
