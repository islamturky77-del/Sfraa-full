'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox, EmptyState } from '@/components/ui';
import styles from '@/components/community.module.css';

interface Creator {
  rank: number;
  user: { id: string; name: string; username: string; avatar_url: string | null; is_verified?: boolean } | null;
  experiences: number; views: number; likes_received: number; followers: number;
  gifts_points: number; score: number; badges: { icon: string; label: string }[];
}

const MEDALS = ['🥇', '🥈', '🥉'];

export default function CreatorsPage() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/creators')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) { setCreators(d.creators); setMyRank(d.my_rank); }
        else setErr(d.error || 'تعذر التحميل');
      })
      .catch(() => setErr('تعذر التحميل'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>⭐ صنّاع محتوى سفرة</h1>
        <p>
          أفضل المسافرين اللي بيبنوا الشبكة بتجاربهم الحقيقية: إحصاءاتهم وشاراتهم وصفحتهم الاحترافية،
          وتقدر تهديهم نقاط مجانية تقديرًا لمحتواهم.
          {myRank ? ` ترتيبك الحالي ${myRank}.` : ''}
        </p>
      </div>
      <ErrorBox msg={err} />
      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : creators.length === 0 ? (
        <EmptyState icon="⭐" title="لسه مفيش صنّاع محتوى"
          description="انشر أول تجربة سفر حقيقية وهتظهر هنا بإحصاءاتك وشاراتك." actionLabel="انشر تجربة" actionHref="/publish" />
      ) : (
        <Card>
          {creators.map((c) => (
            <div key={c.rank} className={styles.leaderRow}>
              <span className={styles.rank}>{MEDALS[c.rank - 1] || c.rank}</span>
              {c.user?.avatar_url
                ? <img className={styles.avatar} src={c.user.avatar_url} alt="" />
                : <span className={styles.avatar}>🧳</span>}
              <div style={{ flex: 1 }}>
                {c.user ? <Link href={`/creators/${c.user.id}`}><b>{c.user.name}</b></Link> : <b>مسافر</b>}
                {c.user?.is_verified ? ' ✔️' : ''}
                <div className="muted" style={{ fontSize: '0.85rem' }}>
                  {c.experiences} تجربة · {c.views} مشاهدة · {c.likes_received} إعجاب · {c.followers} متابع
                  {c.gifts_points > 0 ? ` · 🎁 ${c.gifts_points} نقطة هدايا` : ''}
                </div>
                {c.badges.length > 0 && (
                  <div className={styles.chips}>
                    {c.badges.map((b) => <span key={b.label} className="badge">{b.icon} {b.label}</span>)}
                  </div>
                )}
              </div>
              <b>{c.score}</b>
            </div>
          ))}
          <p className="muted" style={{ fontSize: '0.85rem' }}>
            النقاط من النشاط الحقيقي: التجارب والإعجاب والتعليقات والمتابعين والمشاهدات وهدايا النقاط.
          </p>
        </Card>
      )}
    </Shell>
  );
}
