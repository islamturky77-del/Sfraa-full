'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, ErrorBox } from '@/components/ui';
import s from './polls.module.css';

interface PollOption {
  index: number;
  text: string;
  votes: number;
}
interface Poll {
  id: string;
  author: { id: string; name: string; username: string; avatar_url: string | null } | null;
  question: string;
  options: PollOption[];
  status: 'open' | 'closed';
  winning_option: number | null;
  winning_text: string | null;
  linked_experience_id: string | null;
  total_votes: number;
  my_vote: number | null;
  created_at: string;
}

export default function PollsPage() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meId, setMeId] = useState('');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [linkExp, setLinkExp] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pr, mr] = await Promise.all([
        fetch('/api/social/polls?action=gettrippolls').then((r) => r.json()),
        fetch('/api/auth/me').then((r) => r.json()).catch(() => ({ ok: false })),
      ]);
      if (!pr.ok) throw new Error(pr.error || 'تعذّر تحميل التصويتات');
      setPolls(pr.polls);
      if (mr.ok && mr.user) setMeId(mr.user.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function call(body: Record<string, unknown>) {
    const r = await fetch('/api/social/polls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'تعذّر تنفيذ الطلب');
    return d;
  }

  async function vote(pollId: string, optionIndex: number) {
    try {
      await call({ action: 'votetrippoll', poll_id: pollId, option_index: optionIndex });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  async function createPoll(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await call({ action: 'createtrippoll', question, options: options.filter((o) => o.trim()) });
      setQuestion('');
      setOptions(['', '']);
      await load();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'خطأ');
    }
  }

  async function closePoll(pollId: string) {
    try {
      await call({ action: 'closetrippoll', poll_id: pollId });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  async function linkExperience(pollId: string) {
    const expId = (linkExp[pollId] || '').trim();
    if (!expId) {
      setError('اكتب معرّف التجربة');
      return;
    }
    try {
      await call({ action: 'linkpollexperience', poll_id: pollId, experience_id: expId });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
    }
  }

  return (
    <Shell>
      <div className={s.hero}>
        <h1>🗳️ تصويتات الرحلات</h1>
        <p>المسافرون يسألون أين يذهبون بعد ذلك — صوّت وشارك في القرار.</p>
      </div>
      <ErrorBox msg={error} />

      <div className={s.createCard}>
        <h2>أنشئ تصويتاً جديداً</h2>
        <form onSubmit={createPoll}>
          <label>سؤال التصويت</label>
          <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="مثال: أين أسافر في رحلتي القادمة؟" />
          {options.map((o, i) => (
            <div key={i} style={{ marginTop: '0.5rem' }}>
              <input value={o} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`الخيار ${i + 1}`} />
            </div>
          ))}
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
            {options.length < 4 && (
              <button type="button" className="btn btn-ghost" onClick={() => setOptions([...options, ''])}>
                + خيار
              </button>
            )}
            <button type="submit" className="btn">
              نشر التصويت
            </button>
          </div>
          <p className="muted">من خيارين إلى 4 خيارات — متاح للمسافرين فقط.</p>
        </form>
      </div>

      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : polls.length === 0 ? (
        <div className={s.pollCard}>
          <p>لا توجد تصويتات بعد — كن أول من يسأل.</p>
        </div>
      ) : (
        polls.map((p) => (
          <div key={p.id} className={s.pollCard}>
            <div className={s.pollHead}>
              <strong>{p.question}</strong>
              <span className={p.status === 'open' ? 'badge badge-purple' : 'badge'}>{p.status === 'open' ? 'مفتوح' : 'مغلق'}</span>
            </div>
            <p className="muted">
              بواسطة {p.author?.name ?? 'مسافر'} · {p.total_votes} صوت
              {p.winning_text ? <> · الفائز: <b>{p.winning_text}</b></> : null}
            </p>
            {p.options.map((o) => {
              const pct = p.total_votes > 0 ? Math.round((o.votes / p.total_votes) * 100) : 0;
              const isWinner = p.status === 'closed' && p.winning_option === o.index;
              const isMine = p.my_vote === o.index;
              return (
                <button
                  key={o.index}
                  className={`${s.optBtn} ${isMine ? s.myVote : ''} ${isWinner ? s.winner : ''}`}
                  disabled={p.status !== 'open'}
                  onClick={() => vote(p.id, o.index)}
                >
                  <span className={`${s.barFill} ${isMine || isWinner ? s.barGold : ''}`} style={{ width: `${pct}%` }} />
                  <span className={s.optText}>
                    {o.text} — {o.votes} صوت ({pct}%){isMine ? ' ✓ صوتك' : ''}
                    {isWinner && <span className={s.winnerBadge}>🏆 الفائز</span>}
                  </span>
                </button>
              );
            })}
            {p.linked_experience_id && (
              <p>
                🔗 تجربة مرتبطة: <a href={`/experience/${p.linked_experience_id}`}>عرض التجربة</a>
              </p>
            )}
            {meId && p.author?.id === meId && p.status === 'open' && (
              <button className="btn btn-gold" onClick={() => closePoll(p.id)}>
                إغلاق التصويت وإعلان الفائز
              </button>
            )}
            {meId && p.author?.id === meId && p.status === 'closed' && !p.linked_experience_id && (
              <div className={s.linkRow}>
                <input
                  value={linkExp[p.id] || ''}
                  onChange={(e) => setLinkExp({ ...linkExp, [p.id]: e.target.value })}
                  placeholder="معرّف التجربة (ID)"
                />
                <button className="btn" onClick={() => linkExperience(p.id)}>
                  ربط تجربتي
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </Shell>
  );
}
