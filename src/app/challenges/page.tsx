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
// 1v1 duels (round 4, Worker D) — data comes from /api/social/duels.
interface DuelUser {
  id: string;
  name: string;
  username: string;
  avatar_url: string | null;
}
interface Duel {
  id: string;
  kind: string;
  kind_label: string;
  status: string;
  week_start: string;
  challenger: DuelUser | null;
  opponent: DuelUser | null;
  challenger_score: number;
  opponent_score: number;
  created_at: string;
}
interface BoardRow {
  user: DuelUser;
  total_points: number;
  weekly_points: number;
  countries_this_week: number;
  stamps: number;
}
interface DuelsData {
  week_start: string;
  me: DuelUser;
  board: BoardRow[];
  duels: Duel[];
  challengeable: DuelUser[];
}

const DUEL_STATUS_AR: Record<string, string> = {
  pending: 'بانتظار الرد',
  accepted: 'مقبول — جارٍ',
  declined: 'مرفوض',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export default function ChallengesPage() {
  const [current, setCurrent] = useState<Current | null>(null);
  const [past, setPast] = useState<Past[]>([]);
  const [weekStart, setWeekStart] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expId, setExpId] = useState('');
  const [duels, setDuels] = useState<DuelsData | null>(null);
  const [duelsLoading, setDuelsLoading] = useState(true);
  const [duelsError, setDuelsError] = useState('');
  const [duelOpponent, setDuelOpponent] = useState('');
  const [duelKind, setDuelKind] = useState('countries');
  const [duelMsg, setDuelMsg] = useState('');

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

  const loadDuels = useCallback(async () => {
    setDuelsLoading(true);
    setDuelsError('');
    try {
      const d = await fetch('/api/social/duels?action=getfriendsboard').then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل التحديات الفردية');
      setDuels(d as DuelsData);
    } catch (e) {
      setDuelsError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setDuelsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDuels();
  }, [loadDuels]);

  async function sendDuel() {
    if (!duelOpponent) {
      setDuelsError('اختر مسافرًا لتتحداه');
      return;
    }
    setDuelsError('');
    setDuelMsg('');
    try {
      const r = await fetch('/api/social/duels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'challengefriend', opponent_id: duelOpponent, kind: duelKind }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setDuelMsg('تم إرسال التحدي — بانتظار رد الطرف الآخر.');
      setDuelOpponent('');
      await loadDuels();
    } catch (e) {
      setDuelsError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  async function respondDuel(duelId: string, accept: boolean) {
    setDuelsError('');
    setDuelMsg('');
    try {
      const r = await fetch('/api/social/duels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'respondduel', duel_id: duelId, accept }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setDuelMsg(accept ? 'قبلت التحدي — بالتوفيق!' : 'رفضت التحدي.');
      await loadDuels();
    } catch (e) {
      setDuelsError(e instanceof Error ? e.message : 'خطأ');
    }
  }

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

          {/* 1v1 duels (round 4, Worker D) — challenge a traveler for this week. */}
          <Card>
            <h2 style={{ margin: '0 0 0.2rem' }}>⚔️ تحديات 1 ضد 1</h2>
            <p className="muted" style={{ margin: 0 }}>
              تحدَّ مسافرًا من دائرتك لهذا الأسبوع: من يزور دولاً أكثر، أو من يجمع نقاط لعبة أكثر.
            </p>
            {duelsLoading ? (
              <p className="muted">جارٍ تحميل التحديات الفردية…</p>
            ) : duelsError && !duels ? (
              <p className="muted">سجّل الدخول من صفحة الدخول لعرض التحديات الفردية وإرسالها.</p>
            ) : duels ? (
              <>
                {duelMsg && <div className="notice">{duelMsg}</div>}
                {duelsError && <ErrorBox msg={duelsError} />}
                <div className={styles.enterRow}>
                  <select value={duelOpponent} onChange={(e) => setDuelOpponent(e.target.value)}>
                    <option value="">اختر مسافرًا لتتحداه…</option>
                    {duels.challengeable.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} (@{u.username})</option>
                    ))}
                  </select>
                  <select value={duelKind} onChange={(e) => setDuelKind(e.target.value)}>
                    <option value="countries">🌍 من يزور دولاً أكثر هذا الأسبوع</option>
                    <option value="points">🎮 من يجمع نقاط لعبة أكثر هذا الأسبوع</option>
                  </select>
                  <button className="btn btn-gold" onClick={sendDuel} disabled={!duelOpponent}>⚔️ أرسل التحدي</button>
                </div>
                {duels.duels.length === 0 ? (
                  <p className="muted">لا توجد تحديات فردية بعد — كن أول من يتحدى.</p>
                ) : (
                  duels.duels.map((d) => {
                    const iAmOpponent = duels.me.id === d.opponent?.id;
                    return (
                      <div key={d.id} className={styles.winner}>
                        <span className={styles.medal}>⚔️</span>
                        <div>
                          <b>{d.challenger?.name ?? '—'} ضد {d.opponent?.name ?? '—'}</b>
                          <span>
                            {d.kind_label} · {DUEL_STATUS_AR[d.status] ?? d.status} · أسبوع يبدأ {d.week_start}
                          </span>
                          <span>
                            النتيجة الآن: {d.challenger?.name ?? '—'} {d.challenger_score} — {d.opponent_score} {d.opponent?.name ?? '—'}
                          </span>
                        </div>
                        {iAmOpponent && d.status === 'pending' && (
                          <span style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-gold" onClick={() => respondDuel(d.id, true)}>قبول</button>
                            <button className="btn btn-ghost" onClick={() => respondDuel(d.id, false)}>رفض</button>
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
                <h3 style={{ marginTop: '1rem' }}>📊 ترتيب دائرتك هذا الأسبوع</h3>
                {duels.board.length === 0 ? (
                  <p className="muted">لا يوجد أحد في دائرتك بعد — تابع مسافرين لتظهر هنا.</p>
                ) : (
                  duels.board.map((b, i) => (
                    <div key={b.user.id} className={styles.winner}>
                      <span className={styles.medal}>{i === 0 ? '👑' : `#${i + 1}`}</span>
                      <div>
                        <b>{b.user.name}{b.user.id === duels.me.id ? ' (أنت)' : ''}</b>
                        <span>
                          {b.weekly_points} نقطة هذا الأسبوع · {b.countries_this_week} دولة هذا الأسبوع · {b.stamps} ختم دولة · {b.total_points} نقطة إجمالًا
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </>
            ) : null}
          </Card>
        </>
      )}
    </Shell>
  );
}
