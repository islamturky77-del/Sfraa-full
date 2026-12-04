'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, ErrorBox, Shell } from '@/components/ui';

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
      {u.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={u.cover_url}
          alt=""
          style={{ width: '100%', height: 200, objectFit: 'cover', borderRadius: '1rem', marginTop: '1rem' }}
        />
      )}
      <Card>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {u.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={u.avatar_url}
              alt={u.name}
              style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '3px solid #d4af37' }}
            />
          ) : (
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                background: '#6d28d9',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.5rem',
                fontWeight: 700,
                border: '3px solid #d4af37',
              }}
            >
              {u.name.charAt(0)}
            </div>
          )}
          <div style={{ flex: 1, minWidth: 200 }}>
            <h1 style={{ margin: 0 }}>
              {u.name} {u.is_verified && '✓'} {u.is_admin && <span style={{ color: '#d4af37', fontSize: '0.9rem' }}>· مشرف</span>}
            </h1>
            <p style={{ color: '#6b7280', margin: '0.25rem 0' }}>
              @{u.username} · {u.role === 'traveler' ? 'مسافر' : 'مستكشف'}
              {u.city ? ` · ${u.city}` : ''}
            </p>
            {u.bio && <p>{u.bio}</p>}
            {u.website && (
              <a href={u.website} target="_blank" rel="noreferrer" style={{ color: '#6d28d9' }}>
                {u.website}
              </a>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {!data.is_self && (
              <button type="button" className={data.is_following ? 'btn btn-ghost' : 'btn'} onClick={toggleFollow} disabled={followBusy}>
                {followBusy ? '…' : data.is_following ? 'أتابعه ✓' : 'تابِع'}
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

        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', flexWrap: 'wrap', fontWeight: 700 }}>
          <span>{data.stats.experiences} تجربة</span>
          <span>{data.stats.followers} متابع</span>
          <span>{data.stats.following} يتابعهم</span>
          <span>{data.stats.countries_visited} دولة زارها</span>
          <span>{data.stats.total_views.toLocaleString('ar-EG')} مشاهدة</span>
          <span style={{ color: '#d4af37' }}>⭐ {u.points} نقطة</span>
        </div>
      </Card>

      {data.visited_countries.length > 0 && (
        <Card>
          <h2>الدول التي زارها</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {data.visited_countries.map((c) => (
              <Link key={c.code} href={`/country/${c.code}`} className="btn btn-ghost">
                {c.name_ar || c.name_en || c.code} · {c.count} {c.count === 1 ? 'تجربة' : 'تجارب'}
              </Link>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h2>تجاربه</h2>
        {data.experiences.length === 0 ? (
          <p style={{ color: '#6b7280' }}>لا توجد تجارب منشورة بعد.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {data.experiences.map((e) => (
              <Link key={e.id} href={`/experience/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '0.8rem', overflow: 'hidden' }}>
                  {e.cover_image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.cover_image_url} alt={e.title} style={{ width: '100%', height: 130, objectFit: 'cover' }} />
                  )}
                  <div style={{ padding: '0.75rem' }}>
                    <strong>{e.title}</strong>
                    <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: '0.4rem 0 0' }}>
                      👁 {e.views_count.toLocaleString('ar-EG')} · ❤️ {e.likes_count} · ★ {Number(e.rating_avg).toFixed(1)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
