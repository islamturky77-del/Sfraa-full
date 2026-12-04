'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { coverFor } from '@/lib/images';
import styles from './challenges.module.css';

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

  const sortedEntries = current ? [...current.entries].sort((a, b) => b.votes - a.votes) : [];
  const maxVotes = sortedEntries.length ? Math.max(...sortedEntries.map((e) => e.votes)) : 0;

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>🏆 التحدي الأسبوعي</h1>
        <p>تحدٍّ جديد كل أسبوع — شارك بتجربة من تجاربك وصوّت لأفضل مشاركة. أعلى مشاركة بالإعجاب تكسب الشارة الذهبية.</p>
        {current && (
          <div className={styles.heroBadges}>
            <span className={styles.heroBadge}>🎯 {current.challenge.title}</span>
            <span className={styles.heroBadge}>👥 {current.entries.length} مشاركة</span>
            <span className={styles.heroBadge}>📅 أسبوع يبدأ {weekStart}</span>
          </div>
        )}
      </div>
      <ErrorBox msg={error} />
      {loading ? (
        <p className={styles.loading}>جارٍ التحميل…</p>
      ) : (
        <>
          {current ? (
            <Card>
              <h2 style={{ margin: '0 0 0.2rem' }}>{current.challenge.title}</h2>
              <p className="muted" style={{ margin: 0 }}>
                أسبوع يبدأ {weekStart} · مشاركة واحدة لكل مسافر في الأسبوع، وبتجربة من تجاربك فقط.
              </p>
              <div className={styles.enterRow}>
                <input value={expId} onChange={(e) => setExpId(e.target.value)} placeholder="معرّف تجربتي (ID) للمشاركة" />
                <button className="btn btn-gold" onClick={enter}>
                  🏆 شارك بتجربتي
                </button>
              </div>
              {sortedEntries.length === 0 ? (
                <div className={styles.empty}>
                  <span className={styles.icon}>🏆</span>
                  <p>
                    <b>لا توجد مشاركات بعد — كن أول مشارك.</b>
                  </p>
                  <p className={styles.hint}>شارك بتجربة من تجاربك واجمع أصوات المجتمع.</p>
                </div>
              ) : (
                <div className={styles.grid}>
                  {sortedEntries.map((e, i) => {
                    const cover = coverFor(e.experience?.country_code, e.experience?.cover_image_url);
                    return (
                      <article key={e.id} className={`${styles.entry} ${i === 0 && e.votes > 0 ? styles.leader : ''}`}>
                        <div className={styles.cover}>
                          {cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={cover} alt={e.experience?.title ?? 'تجربة'} />
                          ) : (
                            <div className={styles.coverFallback}>✈️</div>
                          )}
                          {i === 0 && e.votes > 0 && <span className={styles.rankBadge}>👑 المتصدر</span>}
                          <span className={styles.votesBadge}>❤️ {e.votes} صوت</span>
                        </div>
                        <div className={styles.body}>
                          <h3>{e.experience?.title ?? 'تجربة'}</h3>
                          <p className={styles.by}>بواسطة {e.traveler?.name ?? 'مسافر'}</p>
                          {maxVotes > 0 && (
                            <div className={styles.progress} aria-label="نسبة الأصوات">
                              <i style={{ width: `${Math.round((e.votes / maxVotes) * 100)}%` }} />
                            </div>
                          )}
                          <div className={styles.voteRow}>
                            <button className={`${styles.vote} ${e.my_voted ? styles.voted : ''}`} onClick={() => vote(e.id)}>
                              {e.my_voted ? '♥ إلغاء صوتي' : '♥ صوّت لهذه المشاركة'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </Card>
          ) : (
            <Card>
              <div className={styles.empty}>
                <span className={styles.icon}>🏆</span>
                <p>
                  <b>لا يوجد تحدٍّ مفتوح هذا الأسبوع بعد.</b>
                </p>
                <p className={styles.hint}>عُد قريبًا — تحدٍّ جديد يبدأ كل أسبوع.</p>
              </div>
            </Card>
          )}

          {past.length > 0 && (
            <Card>
              <h2 className={styles.pastTitle}>🏅 الفائزون السابقون</h2>
              {past.map((p) => (
                <div key={p.challenge.id} className={styles.winner}>
                  <span className={styles.medal}>🏅</span>
                  <div>
                    <b>{p.challenge.title}</b>
                    {p.winner ? (
                      <span>
                        {p.winner.traveler?.name ?? 'مسافر'} عن «{p.winner.experience?.title ?? 'تجربة'}» · {p.challenge.week_start}
                      </span>
                    ) : (
                      <span>لا يوجد فائز · {p.challenge.week_start}</span>
                    )}
                  </div>
                  {p.winner && <span className={styles.votes}>❤️ {p.winner_votes} صوت</span>}
                </div>
              ))}
            </Card>
          )}
        </>
      )}
    </Shell>
  );
}
