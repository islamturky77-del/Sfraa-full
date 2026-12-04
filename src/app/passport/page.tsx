'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';

interface Stamp {
  country_code: string;
  name_ar: string;
  name_en: string;
  continent: string;
  first_experience: { id: string; title: string; published_at: string };
}
interface Badge {
  key: string;
  name_ar: string;
  earned: boolean;
}
interface PassportData {
  user: { id: string; name: string; username: string; avatar_url: string | null; points: number };
  stamps: Stamp[];
  stamp_count: number;
  continents: string[];
  continent_count: number;
  badges: Badge[];
  rank: number | null;
  total_members: number;
}
interface LeaderRow {
  rank: number;
  user: { id: string; name: string; username: string; avatar_url: string | null } | null;
  stamps: number;
  continents: number;
  first_stamp: string;
}

export default function PassportPage() {
  const [data, setData] = useState<PassportData | null>(null);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, l] = await Promise.all([
        fetch('/api/passport?action=getpassport').then((r) => r.json()),
        fetch('/api/passport?action=getpassportleaderboard').then((r) => r.json()),
      ]);
      if (!p.ok) throw new Error(p.error || 'تعذّر تحميل الجواز');
      setData(p);
      if (l.ok) setLeaders(l.leaderboard);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Shell>
      <h1>🛂 جواز السفر</h1>
      <p className="muted">ختم لكل دولة نشرت فيها تجربة — اجمع الأختام والقارات والشارات.</p>
      <ErrorBox msg={error} />
      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : data ? (
        <>
          <Card>
            <h2>
              {data.user.name} · @{data.user.username}
            </h2>
            <div className="stat-row">
              <div className="stat" style={{ background: '#ede9fe' }}>
                <b>{data.stamp_count}</b> دولة
              </div>
              <div className="stat" style={{ background: '#ede9fe' }}>
                <b>{data.continent_count}</b> قارة
              </div>
              <div className="stat" style={{ background: '#ede9fe' }}>
                <b>{data.rank ? `#${data.rank}` : '—'}</b> الترتيب
              </div>
              <div className="stat" style={{ background: '#ede9fe' }}>
                <b>{data.user.points}</b> نقطة
              </div>
            </div>
            <p style={{ marginTop: '1rem' }}>
              {data.badges.map((b) => (
                <span key={b.key} className={b.earned ? 'badge' : 'badge badge-purple'} style={{ marginLeft: '0.4rem', opacity: b.earned ? 1 : 0.45 }}>
                  {b.earned ? '🏅 ' : '🔒 '}
                  {b.name_ar}
                </span>
              ))}
            </p>
            <p className="muted">
              الشارات: أول ختم · ٥ دول · ١٠ دول · ٢٠ دولة · ٣ قارات · كل القارات
              {data.continents.length > 0 && <> — قاراتك: {data.continents.join('، ')}</>}
            </p>
          </Card>

          <Card>
            <h2>الأختام ({data.stamp_count})</h2>
            {data.stamps.length === 0 ? (
              <p>لا توجد أختام بعد — انشر تجربة عن دولة لتختم جوازك.</p>
            ) : (
              <div className="grid">
                {data.stamps.map((s) => (
                  <div key={s.country_code} className="card" style={{ margin: 0 }}>
                    <strong style={{ fontSize: '1.2rem' }}>{s.name_ar}</strong>
                    <p className="muted">
                      {s.name_en} · {s.continent}
                    </p>
                    <p>
                      أول تجربة: <a href={`/experience/${s.first_experience.id}`}>{s.first_experience.title}</a>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2>🏆 ترتيب الجوازات</h2>
            {leaders.length === 0 ? (
              <p className="muted">لا توجد جوازات بعد.</p>
            ) : (
              leaders.map((row) => (
                <p key={row.user?.id ?? row.rank}>
                  {row.rank}. {row.user?.name ?? 'عضو'} — {row.stamps} دولة · {row.continents} قارة
                </p>
              ))
            )}
          </Card>
        </>
      ) : null}
    </Shell>
  );
}
