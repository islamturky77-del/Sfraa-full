'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';

interface Entry {
  id: string;
  traveler: { id: string; name: string; username: string; avatar_url: string | null } | null;
  experience: { id: string; title: string; country_code: string; cover_image_url: string | null } | null;
  votes: number;
  my_voted: boolean;
  created_at: string;
}
interface Current {
  challenge: { id: string; title: string; week_start: string; status: string };
  entries: Entry[];
}
interface Past {
  challenge: { id: string; title: string; week_start: string };
  winner: Entry | null;
  winner_votes: number;
}

export default function ChallengesPage() {
  const [current, setCurrent] = useState<Current | null>(null);
  const [past, setPast] = useState<Past[]>([]);
  const [weekStart, setWeekStart] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expId, setExpId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/social/challenges?action=getchallenges').then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل التحديات');
      setCurrent(d.current);
      setPast(d.past);
      setWeekStart(d.week_start);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function enter() {
    if (!current || !expId.trim()) {
      setError('اكتب معرّف تجربة من تجاربك');
      return;
    }
    setError('');
    try {
      const r = await fetch('/api/social/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'enterchallenge', challenge_id: current.challenge.id, experience_id: expId.trim() }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setExpId('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  async function vote(entryId: string) {
    try {
      const r = await fetch('/api/social/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'votechallengeentry', entry_id: entryId }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  return (
    <Shell>
      <h1>🏆 التحدي الأسبوعي</h1>
      <p className="muted">تحدٍّ جديد كل أسبوع — شارك بتجربة من تجاربك وصوّت لأفضل مشاركة.</p>
      <ErrorBox msg={error} />
      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : (
        <>
          {current ? (
            <Card>
              <h2>{current.challenge.title}</h2>
              <p className="muted">أسبوع يبدأ {weekStart}</p>
              <div style={{ display: 'flex', gap: '0.5rem', margin: '0.75rem 0' }}>
                <input value={expId} onChange={(e) => setExpId(e.target.value)} placeholder="معرّف تجربتي (ID) للمشاركة" />
                <button className="btn" onClick={enter}>
                  شارك بتجربتي
                </button>
              </div>
              <p className="muted">مشاركة واحدة لكل مسافر في الأسبوع، وبتجربة من تجاربك فقط.</p>
              {current.entries.length === 0 ? (
                <p>لا توجد مشاركات بعد — كن أول مشارك.</p>
              ) : (
                <div className="grid">
                  {[...current.entries]
                    .sort((a, b) => b.votes - a.votes)
                    .map((e) => (
                      <div key={e.id} className="card" style={{ margin: 0 }}>
                        {e.experience?.cover_image_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={e.experience.cover_image_url} alt={e.experience.title} style={{ width: '100%', borderRadius: '0.6rem' }} />
                        )}
                        <h3 style={{ margin: '0.5rem 0' }}>{e.experience?.title ?? 'تجربة'}</h3>
                        <p className="muted">بواسطة {e.traveler?.name ?? 'مسافر'}</p>
                        <p>
                          ❤️ {e.votes} صوت
                        </p>
                        <button className="btn btn-gold" onClick={() => vote(e.id)}>
                          {e.my_voted ? 'إلغاء صوتي' : 'صوّت لهذه المشاركة'}
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </Card>
          ) : (
            <Card>
              <p>لا يوجد تحدٍّ مفتوح هذا الأسبوع بعد.</p>
            </Card>
          )}

          {past.length > 0 && (
            <Card>
              <h2>الفائزون السابقون</h2>
              {past.map((p) => (
                <p key={p.challenge.id}>
                  <b>{p.challenge.title}</b> ({p.challenge.week_start}) —{' '}
                  {p.winner ? (
                    <>
                      🏅 {p.winner.traveler?.name ?? 'مسافر'} عن «{p.winner.experience?.title ?? 'تجربة'}» ({p.winner_votes} صوت)
                    </>
                  ) : (
                    'لا يوجد فائز'
                  )}
                </p>
              ))}
            </Card>
          )}
        </>
      )}
    </Shell>
  );
}
