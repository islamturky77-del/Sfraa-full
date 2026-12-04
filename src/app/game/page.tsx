'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';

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

export default function GamePage() {
  const [data, setData] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState('');
  const [result, setResult] = useState<{ correct: boolean; points_earned: number; answer: { code: string; name_ar: string } } | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/game?action=getdailygame').then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل اللعبة');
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
      setCheckinMsg(d.message + (d.badge_awarded ? ' 🏅' : ''));
      await load();
    } catch (e) {
      setCheckinMsg(e instanceof Error ? e.message : 'خطأ');
    } finally {
      setCheckingIn(false);
    }
  }

  return (
    <Shell>
      <h1>🌍 خمّن الدولة</h1>
      <p className="muted">دولة جديدة كل يوم للجميع — خمّنها من الصورة. إجابة صحيحة = 100 نقطة + مكافأة الاستمرارية.</p>
      <ErrorBox msg={error} />

      <Card>
        <h2>✅ تسجيل الحضور اليومي</h2>
        <p className="muted">+10 نقاط كل يوم، وكل 7 أيام متتالية +150 نقطة وشارة ذهبية.</p>
        <button className="btn btn-gold" onClick={checkin} disabled={checkingIn}>
          {checkingIn ? 'جارٍ التسجيل…' : 'سجّل حضوري اليوم'}
        </button>
        {checkinMsg && <p>{checkinMsg}</p>}
      </Card>

      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : data ? (
        <>
          <Card>
            <p className="muted">
              لعبة اليوم: {data.date} · سلسلة إجاباتك الصحيحة: {data.streak} · نقاطك: {data.my_points}
            </p>
            {data.country.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.country.cover_url} alt="صورة الدولة" style={{ width: '100%', maxHeight: 320, objectFit: 'cover', borderRadius: '0.8rem' }} />
            ) : (
              <div className="notice">🖼️ {data.country.cover_note}</div>
            )}
            <p className="muted">{data.country.cover_note}</p>
            {data.played ? (
              <div>
                <p>
                  {data.played_correct ? '🎉 إجابة صحيحة!' : '❌ إجابة غير صحيحة'} — {data.played_points} نقطة اليوم
                </p>
                {data.answer && (
                  <p>
                    الدولة كانت: <b>{data.answer.name_ar}</b>
                  </p>
                )}
                <p className="muted">عُد غداً للعبة جديدة.</p>
              </div>
            ) : result ? (
              <div>
                <p>
                  {result.correct ? '🎉 إجابة صحيحة!' : '❌ إجابة غير صحيحة'} — +{result.points_earned} نقطة
                </p>
                <p>
                  الدولة كانت: <b>{result.answer.name_ar}</b>
                </p>
              </div>
            ) : (
              <>
                <div className="grid" style={{ marginTop: '1rem' }}>
                  {data.options.map((o) => (
                    <button
                      key={o.code}
                      className="btn btn-ghost"
                      style={{ borderColor: picked === o.code ? '#d4af37' : undefined, background: picked === o.code ? '#fef3c7' : undefined }}
                      onClick={() => setPicked(o.code)}
                    >
                      {o.name_ar}
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: '1rem' }}>
                  <button className="btn" onClick={submit} disabled={!data.signed_in}>
                    تأكيد التخمين
                  </button>
                  {!data.signed_in && <p className="muted">سجّل الدخول لتلعب وتجمع النقاط.</p>}
                </div>
              </>
            )}
          </Card>

          <Card>
            <h2>🏅 المتصدرون في اللعبة</h2>
            {data.leaderboard.length === 0 ? (
              <p className="muted">لا توجد نتائج بعد — كن أول لاعب.</p>
            ) : (
              data.leaderboard.map((row) => (
                <p key={row.user?.id ?? row.rank}>
                  {row.rank}. {row.user?.name ?? 'لاعب'} — {row.total_points} نقطة ({row.correct}/{row.plays} صحيحة)
                </p>
              ))
            )}
          </Card>
        </>
      ) : null}
    </Shell>
  );
}
