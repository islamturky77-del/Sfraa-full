'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { BrandEmptyState, BrandLoadingState } from '@/components/BrandStates';
import styles from './game.module.css';
import catStyles from './cat.module.css';
import CatGame from '@/components/CatGame';
/* Authored inline SVG icons (1.8px stroke, round caps — DESIGN.md).
   Brand wave D chrome only: no emoji as interface icons here, and no
   change to game logic, scoring, state or prize mechanics. */
const ICON_PATHS: Record<string, React.ReactNode> = {
  globe: (<><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>),
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />,
  flame: <path d="M12 22c4.4 0 7-2.8 7-7.2 0-3-1.9-5.4-3.4-7C14.1 6.3 13.2 4.6 13 2c-3.2 2.1-5 4.7-5 8.1-1-.5-1.8-1.4-2.1-2.6C5.4 9.1 5 10.6 5 12.3 5 17.5 7.6 22 12 22z" />,
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  check: <polyline points="20 6 9 17 4 12" />,
  pin: (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  target: (<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>),
  medal: (<><circle cx="12" cy="8" r="6" /><polyline points="15.5 13 17 22 12 19 7 22 8.5 13" /></>),
  x: (<><path d="M18 6 6 18M6 6l12 12" /></>),
};

function Icon({ name, size = 18, filled = false }: { name: string; size?: number; filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={styles.icon}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

import { recordTaskEvent } from '@/lib/taskEvents';

interface Option {
  code: string;
  name_ar: string;
}
interface LeaderRow {
  rank: number;
  user: { id: string; name: string; username: string; avatar_url: string | null } | null;
  total_points: number;
  plays: number;
  correct: number;
}
interface GameData {
  date: string;
  country: { cover_url: string | null; cover_source: string; cover_note: string };
  options: Option[];
  played: boolean;
  played_correct: boolean | null;
  played_points: number;
  answer: { code: string; name_ar: string } | null;
  streak: number;
  my_points: number;
  signed_in: boolean;
  leaderboard: LeaderRow[];
}

const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

function GuessGame() {
  const [data, setData] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState('');
  const [result, setResult] = useState<{ correct: boolean; points_earned: number; answer: { code: string; name_ar: string } } | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState('');
  const [imgErr, setImgErr] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/game?action=getdailygame').then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل اللعبة');
      if (d.played) recordTaskEvent('guess');
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function submit() {
    if (!picked) {
      setError('اختر دولة أولاً');
      return;
    }
    setError('');
    try {
      const r = await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submitguess', country_code: picked }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      recordTaskEvent('guess');
      if (d.already) {
        await load();
        return;
      }
      setResult({ correct: d.correct, points_earned: d.points_earned, answer: d.answer });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  async function checkin() {
    setCheckingIn(true);
    setCheckinMsg('');
    try {
      const r = await fetch('/api/social/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'dailycheckin' }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setCheckinMsg(d.message + (d.badge_awarded ? ' — حصلت على شارة' : ''));
      await load();
    } catch (e) {
      setCheckinMsg(e instanceof Error ? e.message : 'خطأ');
    } finally {
      setCheckingIn(false);
    }
  }

  const streakDays = data ? Math.min(data.streak, 7) : 0;

  return (
    <>
      <div className={styles.hero}>
        <h1><Icon name="globe" size={28} /> خمّن الدولة</h1>
        <p>دولة جديدة كل يوم للجميع — خمّنها من الصورة. إجابة صحيحة = 100 نقطة + مكافأة الاستمرارية.</p>
        <div className={styles.statRow}>
          <div className={styles.stat}>
            <span><Icon name="star" size={14} filled /> نقاطي</span>
            <b>{data ? data.my_points : '—'}</b>
          </div>
          <div className={styles.stat}>
            <span><Icon name="flame" size={14} /> سلسلة الإجابات الصحيحة</span>
            <b>{data ? data.streak : '—'}</b>
          </div>
          <div className={styles.stat}>
            <span><Icon name="calendar" size={14} /> لعبة اليوم</span>
            <b>{data ? data.date : '—'}</b>
          </div>
        </div>
      </div>
      <ErrorBox msg={error} />

      <Card>
        <div className={styles.checkin}>
          <h2><Icon name="check" /> تسجيل الحضور اليومي</h2>
          <p className="muted" style={{ margin: '0.2rem 0 0' }}>
            +10 نقاط كل يوم، وكل 7 أيام متتالية +150 نقطة وشارة ذهبية.
          </p>
          {data && (
            <div className={styles.streakDots} aria-label="أيام السلسلة">
              {Array.from({ length: 7 }, (_, i) => (
                <div
                  key={i}
                  className={`${styles.dot} ${i < streakDays ? styles.dotDone : ''} ${i === streakDays && streakDays < 7 ? styles.dotToday : ''}`}
                >
                  يوم {i + 1}
                  <b>{i === 6 ? '+150' : i < streakDays ? '✓' : `+${[10, 15, 20, 25, 30, 40][i] ?? 10}`}</b>
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-gold" onClick={checkin} disabled={checkingIn}>
            {checkingIn ? 'جارٍ التسجيل…' : 'سجّل حضوري اليوم'}
          </button>
          {checkinMsg && <p className={styles.checkinMsg}>{checkinMsg}</p>}
        </div>
      </Card>

      {loading ? (
        <BrandLoadingState label="جارٍ تحميل اللعبة…" />
      ) : data ? (
        <>
          <Card>
            <p className={styles.dateLine}>
              <span className={styles.dateBadge}><Icon name="target" size={14} /> لعبة اليوم: {data.date}</span>
              <span>
                سلسلة إجاباتك الصحيحة: {data.streak} · نقاطك: {data.my_points}
              </span>
            </p>
            {data.country.cover_url && !imgErr ? (
              <div className={styles.coverWrap}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={data.country.cover_url} alt="صورة الدولة" className="img-warm" onError={() => setImgErr(true)} />
                <span className={styles.coverTag}><Icon name="pin" size={14} /> خمّن هذه الدولة</span>
                <p className={styles.coverCaption}>{data.country.cover_note}</p>
              </div>
            ) : (
              <div className="notice">تعذّر تحميل صورة اليوم — خمّن من الخيارات، وارجع بكرة لصورة جديدة.</div>
            )}
            {data.played ? (
              <div className={`${styles.result} ${data.played_correct ? styles.resultOk : styles.resultBad}`}>
                <p className={styles.big}><Icon name={data.played_correct ? 'check' : 'x'} /> {data.played_correct ? 'إجابة صحيحة!' : 'إجابة غير صحيحة'}</p>
                <span className={styles.pointsPill}><Icon name="star" size={15} filled /> {data.played_points} نقطة اليوم</span>
                {data.answer && (
                  <p className={styles.answer}>
                    الدولة كانت: <b>{data.answer.name_ar}</b>
                  </p>
                )}
                <p className={styles.again}>عُد غداً للعبة جديدة.</p>
              </div>
            ) : result ? (
              <div className={`${styles.result} ${result.correct ? styles.resultOk : styles.resultBad}`}>
                <p className={styles.big}><Icon name={result.correct ? 'check' : 'x'} /> {result.correct ? 'إجابة صحيحة!' : 'إجابة غير صحيحة'}</p>
                <span className={styles.pointsPill}><Icon name="star" size={15} filled /> +{result.points_earned} نقطة</span>
                <p className={styles.answer}>
                  الدولة كانت: <b>{result.answer.name_ar}</b>
                </p>
              </div>
            ) : (
              <>
                <div className={styles.options}>
                  {data.options.map((o, i) => (
                    <button
                      key={o.code}
                      className={`${styles.opt} ${picked === o.code ? styles.optPicked : ''}`}
                      onClick={() => setPicked(o.code)}
                    >
                      <span className={styles.letter}>{LETTERS[i] ?? '•'}</span>
                      {o.name_ar}
                    </button>
                  ))}
                </div>
                <div className={styles.submitRow}>
                  <button className="btn" onClick={submit} disabled={!data.signed_in}>
                    تأكيد التخمين
                  </button>
                  {!data.signed_in && <p className="muted">سجّل الدخول لتلعب وتجمع النقاط.</p>}
                </div>
              </>
            )}
          </Card>

          <Card>
            <h2 className={styles.lbTitle}><Icon name="medal" /> المتصدرون في اللعبة</h2>
            {data.leaderboard.length === 0 ? (
              <BrandEmptyState title="لا توجد نتائج بعد" description="كن أول لاعب يخمّن دولة اليوم." />
            ) : (
              data.leaderboard.map((row) => (
                <div key={row.user?.id ?? row.rank} className={styles.lbRow}>
                  <span className={`${styles.rank} ${row.rank === 1 ? styles.rank1 : row.rank === 2 ? styles.rank2 : row.rank === 3 ? styles.rank3 : ''}`}>
                    {row.rank}
                  </span>
                  <span className={styles.lbName}>
                    {row.user?.name ?? 'لاعب'}
                    <small>
                      {row.correct}/{row.plays} إجابة صحيحة
                    </small>
                  </span>
                  <span className={styles.lbPts}><Icon name="star" size={15} filled /> {row.total_points} نقطة</span>
                </div>
              ))
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}


export default function GamePage() {
  const [tab, setTab] = useState<'cat' | 'guess'>('cat');
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'guess') setTab('guess');
  }, []);
  return (
    <Shell>
      <div className={catStyles.tabs} role="tablist" aria-label="ألعاب سفرة">
        <button
          role="tab"
          aria-selected={tab === 'cat'}
          className={`${catStyles.tab} ${tab === 'cat' ? catStyles.tabOn : ''}`}
          onClick={() => setTab('cat')}
        >
          قطة سفرة
        </button>
        <button
          role="tab"
          aria-selected={tab === 'guess'}
          className={`${catStyles.tab} ${tab === 'guess' ? catStyles.tabOn : ''}`}
          onClick={() => setTab('guess')}
        >
          خمّن الدولة
        </button>
      </div>
      {tab === 'cat' ? <CatGame /> : <GuessGame />}
    </Shell>
  );
}
