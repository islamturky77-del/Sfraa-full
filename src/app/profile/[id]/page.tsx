'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, ErrorBox, Shell } from '@/components/ui';
import { coverFor } from '@/lib/images';
import styles from './profile.module.css';

interface ProfileExperience {
  id: string;
  country_code: string;
  title: string;
  cover_image_url: string | null;
  views_count: number;
  likes_count: number;
  rating_avg: number;
  published_at: string;
}

interface VisitedCountry {
  code: string;
  count: number;
  name_ar: string | null;
  name_en: string | null;
}

interface ProfileData {
  user: {
    id: string;
    name: string;
    username: string;
    bio: string | null;
    nationality: string | null;
    city: string | null;
    website: string | null;
    role: string;
    is_admin: boolean;
    is_verified: boolean;
    avatar_url: string | null;
    cover_url: string | null;
    consult_price_cents: number;
    points: number;
    created_at: string;
  };
  stats: {
    experiences: number;
    followers: number;
    following: number;
    countries_visited: number;
    total_views: number;
  };
  visited_countries: VisitedCountry[];
  experiences: ProfileExperience[];
  is_following: boolean;
  is_self: boolean;
}

export default function ProfilePage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/users/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setData(d as ProfileData);
        else setError(d.error || 'تعذّر تحميل الملف');
      })
      .catch(() => setError('تعذّر الاتصال بالخادم'))
      .finally(() => setLoading(false));
  }, [params.id]);

  async function toggleFollow() {
    if (!data) return;
    setFollowBusy(true);
    try {
      const r = await fetch(`/api/users/${params.id}/follow`, { method: 'POST' });
      const d = (await r.json()) as { ok: boolean; error?: string; following?: boolean; followers_count?: number };
      if (!d.ok) {
        setError(d.error || 'تعذّر تنفيذ المتابعة');
        return;
      }
      setData({
        ...data,
        is_following: d.following ?? !data.is_following,
        stats: { ...data.stats, followers: d.followers_count ?? data.stats.followers },
      });
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setFollowBusy(false);
    }
  }

  if (loading) {
    return (
      <Shell>
        <Card>
          <p>جارٍ تحميل الملف…</p>
        </Card>
      </Shell>
    );
  }

  if (error || !data) {
    return (
      <Shell>
        <Card>
          <ErrorBox msg={error || 'الملف غير موجود'} />
          <Link href="/" className="btn btn-ghost">
            العودة للرئيسية
          </Link>
        </Card>
      </Shell>
    );
  }

  const u = data.user;
  const consultEnabled = u.consult_price_cents > 0;

  return (
    <Shell>
      {u.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={u.cover_url} alt="" className={styles.cover} />
      ) : (
        <div className={styles.coverFallback} aria-hidden="true" />
      )}
      <div className={`card ${styles.headerCard}`}>
        <div className={styles.headerTop}>
          {u.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.avatar_url} alt={u.name} className={styles.avatar} />
          ) : (
            <div className={`${styles.avatar} ${styles.avatarFallback}`}>{u.name.charAt(0)}</div>
          )}
          <div className={styles.identity}>
            <div className={styles.nameRow}>
              <h1>{u.name}</h1>
              {u.is_verified && (
                <span className={styles.verified} title="حساب موثّق">✓</span>
              )}
              {u.is_admin && <span className={styles.adminTag}>· مشرف</span>}
            </div>
            <p className={styles.meta}>
              @{u.username} · {u.role === 'traveler' ? 'مسافر' : 'مستكشف'}
              {u.city ? ` · ${u.city}` : ''}
            </p>
            {u.bio && <p className={styles.bio}>{u.bio}</p>}
            {u.website && (
              <a href={u.website} target="_blank" rel="noreferrer" className={styles.website}>
                {u.website}
              </a>
            )}
          </div>
          <div className={styles.actions}>
            {!data.is_self && (
              <button
                type="button"
                className={data.is_following ? 'btn btn-ghost' : `btn ${styles.followBtn}`}
                onClick={toggleFollow}
                disabled={followBusy}
              >
                {followBusy ? '…' : data.is_following ? 'أتابعه ✓' : '✦ تابِع'}
              </button>
            )}
            {data.is_self && (
              <Link href="/account" className="btn btn-ghost">
                تعديل حسابي
              </Link>
            )}
            {consultEnabled && !data.is_self && (
              <Link href={`/consultations/new?traveler=${u.id}`} className="btn btn-gold">
                استشارة ${(u.consult_price_cents / 100).toFixed(0)}
              </Link>
            )}
          </div>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.stat}>
            <b>{data.stats.experiences}</b>
            <span>تجربة</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.followers}</b>
            <span>متابع</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.following}</b>
            <span>يتابعهم</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.countries_visited}</b>
            <span>دولة زارها</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.total_views.toLocaleString('ar-EG')}</b>
            <span>مشاهدة</span>
          </div>
          <div className={`${styles.stat} ${styles.statGold}`}>
            <b>⭐ {u.points}</b>
            <span>نقطة</span>
          </div>
        </div>
      </div>

      {data.visited_countries.length > 0 && (
        <Card>
          <h2 className={styles.sectionTitle}>🌍 الدول التي زارها</h2>
          <div className={styles.countryChips}>
            {data.visited_countries.map((c) => (
              <Link key={c.code} href={`/country/${c.code}`} className={styles.countryChip}>
                {c.name_ar || c.name_en || c.code} · <b>{c.count}</b> {c.count === 1 ? 'تجربة' : 'تجارب'}
              </Link>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h2 className={styles.sectionTitle}>✈️ تجاربه</h2>
        {data.experiences.length === 0 ? (
          <p className={styles.empty}>لا توجد تجارب منشورة بعد.</p>
        ) : (
          <div className={styles.expGrid}>
            {data.experiences.map((e) => {
              const photo = coverFor(e.country_code, e.cover_image_url);
              return (
                <Link key={e.id} href={`/experience/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className={styles.expCard}>
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt={e.title} className={styles.expPhoto} />
                    )}
                    <div className={styles.expBody}>
                      <strong>{e.title}</strong>
                      <p className={styles.expMeta}>
                        <span>👁 <b>{e.views_count.toLocaleString('ar-EG')}</b></span>
                        <span>❤️ <b>{e.likes_count}</b></span>
                        <span>★ <b>{Number(e.rating_avg).toFixed(1)}</b></span>
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </Shell>
  );
}
