'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox, EmptyState } from '@/components/ui';
import styles from '@/components/community.module.css';

interface UserLite { id: string; name: string; username: string; avatar_url: string | null; is_verified?: boolean }
interface Rule { key: string; label: string; points: number; cap: number; note: string }
interface Entry {
  rank: number; user: UserLite | null; total: number;
  breakdown: Record<string, { count: number; points: number }>;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export default function GoldenTicketPage() {
  const [data, setData] = useState<{
    month: string; days_left: number; rules: Rule[]; leaderboard: Entry[];
    my: { rank: number | null; total: number; breakdown: Record<string, { count: number; points: number }> | null; participants: number } | null;
    previous_winner: { month: string; user: UserLite | null; total: number } | null;
    signed_in: boolean;
  } | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/golden-ticket')
      .then((r) => r.json())
      .then((d) => (d.ok ? setData(d) : setErr(d.error || 'تعذر التحميل')))
      .catch(() => setErr('تعذر التحميل'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Shell>
      <div className={styles.heroGold}>
        <h1>🎫 التذكرة الذهبية الشهرية</h1>
        <p>
          مسافر واحد يكسب كل شهر من نشاطه الحقيقي بس — بلا شراء وبلا حظ أعمى.
          النقاط شفافة ومعلنة تحت، والأعلى نقاطًا في نهاية الشهر ياخد التذكرة الذهبية وشارة البطل ومكانة الشبكة.
          التذكرة رمزية حاليًا ومش وعد بجائزة مالية.
        </p>
        {data && <p style={{ marginTop: '0.5rem' }}><b>شهر {data.month} — باقي {data.days_left} يوم على الحسم</b></p>}
      </div>
      <ErrorBox msg={err} />
      {loading ? (
        <p className="muted">جارٍ التحميل…</p>
      ) : data && (
        <>
          {data.previous_winner?.user && (
            <Card>
              <h3 style={{ margin: 0 }}>🏆 بطل {data.previous_winner.month}:{' '}
                <Link href={`/creators/${data.previous_winner.user.id}`}>{data.previous_winner.user.name}</Link>
                {' '}({data.previous_winner.total} نقطة)
              </h3>
            </Card>
          )}

          {data.signed_in && data.my ? (
            <Card>
              <h3 style={{ marginTop: 0 }}>نقاطي الشهر ده: {data.my.total}
                {data.my.rank ? ` — ترتيبي ${data.my.rank} من ${data.my.participants}` : ' — لسه ما بدأتش'}</h3>
              {data.my.breakdown ? (
                <table className={styles.breakdown}>
                  <tbody>
                    {data.rules.map((r) => (
                      <tr key={r.key}>
                        <td>{r.label}</td>
                        <td>{data.my!.breakdown![r.key]?.count ?? 0} مرة</td>
                        <td style={{ textAlign: 'left' }}><b>{data.my!.breakdown![r.key]?.points ?? 0}</b> نقطة</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted">انشر تجربة أو ساعد مسافر بتعليق أو شارك في تحدي، ونقاطك هتظهر هنا فورًا.</p>
              )}
            </Card>
          ) : (
            <Card><p className="muted" style={{ margin: 0 }}>سجّل الدخول من <Link href="/auth">صفحة الدخول</Link> عشان تنافس على تذكرة الشهر.</p></Card>
          )}

          <Card>
            <h3 style={{ marginTop: 0 }}>🏁 لوحة صدارة الشهر</h3>
            {data.leaderboard.length === 0 ? (
              <EmptyState icon="🎫" title="السباق لسه ما بدأش"
                description="أول تجربة تنشرها أو تعليق تساعد به مسافر هيحطك على اللوحة." />
            ) : (
              data.leaderboard.map((e) => (
                <div key={e.rank} className={styles.leaderRow}>
                  <span className={styles.rank}>{MEDALS[e.rank - 1] || e.rank}</span>
                  {e.user?.avatar_url
                    ? <img className={styles.avatar} src={e.user.avatar_url} alt="" />
                    : <span className={styles.avatar}>🧳</span>}
                  <div style={{ flex: 1 }}>
                    {e.user ? <Link href={`/creators/${e.user.id}`}><b>{e.user.name}</b></Link> : <b>مسافر</b>}
                    {e.user?.is_verified ? ' ✔️' : ''}
                    <div className="muted" style={{ fontSize: '0.85rem' }}>
                      {e.breakdown.experiences?.count ?? 0} تجربة · {e.breakdown.likes_received?.count ?? 0} إعجاب · {e.breakdown.challenges?.count ?? 0} تحدي
                    </div>
                  </div>
                  <b>{e.total} نقطة</b>
                </div>
              ))
            )}
          </Card>

          <Card>
            <h3 style={{ marginTop: 0 }}>📜 قواعد النقاط المعلنة</h3>
            <table className={styles.breakdown}>
              <tbody>
                {data.rules.map((r) => (
                  <tr key={r.key}>
                    <td>{r.label}{r.note ? <span className="muted"> ({r.note})</span> : ''}</td>
                    <td style={{ textAlign: 'left' }}><b>{r.points}</b> نقطة</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted" style={{ lineHeight: 1.8 }}>
              النقاط بتتحسب من نشاطك الحقيقي جوه سفرة بس، وإعجابك وتعليقك على تجاربك ما بيتحسبش.
              في سقوف شهرية لكل بند عشان السباق يفضل عادل ومفيش سبام يكسب.
              الأعلى نقاطًا في نهاية الشهر ياخد التذكرة الذهبية الرمزية وشارة «بطل التذكرة الذهبية» ومكانة في الشبكة،
              وتقدر تتحول لجائزة حقيقية لما إدارة سفرة تقرر ده وتعلنه — من غير أي وعد مالي دلوقتي.
            </p>
          </Card>
        </>
      )}
    </Shell>
  );
}
