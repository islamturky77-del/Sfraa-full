'use client';

// «لف العالم» — endless full-screen vertical feed of real short travel
// content (experiences + live stories). Like/save/comment/share/follow
// inline; light, non-annoying tie-in to the cat's daily tasks.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { recordTaskEvent } from '@/lib/taskEvents';
import styles from './around.module.css';

interface Card {
  kind: 'experience' | 'story';
  id: string;
  author_id: string;
  country_code: string | null;
  country: { code: string; name_ar: string } | null;
  city: string | null;
  title: string;
  body: string;
  tip: string | null;
  image: string | null;
  views_count: number;
  likes_count: number;
  comments_count: number;
  liked: boolean;
  saved: boolean;
  following_author: boolean;
  is_mine: boolean;
  author: { id: string; name: string; username: string; avatar_url: string | null; is_verified?: boolean } | null;
}

function flag(code: string | null): string {
  if (!code || code.length !== 2) return '🌍';
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}

export default function AroundPage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [offset, setOffset] = useState(0);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [commentFor, setCommentFor] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [catHint, setCatHint] = useState(false);
  const [seen, setSeen] = useState(0);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const loadMore = useCallback(async (from: number) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const r = await fetch(`/api/feed?offset=${from}`);
      const d = await r.json().catch(() => ({}));
      if (d.ok) {
        setCards((prev) => [...prev, ...d.cards]);
        setOffset(d.next_offset);
        setSignedIn(d.signed_in);
        if (d.cards.length === 0) setErr('لسه مفيش محتوى في الخلاصة');
      } else setErr(d.error || 'تعذر تحميل الخلاصة');
    } catch {
      setErr('تعذر تحميل الخلاصة');
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadMore(0); }, [loadMore]);

  // Infinite scroll: load the next page when the sentinel nears.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && cards.length > 0) loadMore(offset); },
      { root: feedRef.current, rootMargin: '600px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cards.length, offset, loadMore]);

  // Count viewed cards; after a few, one gentle cat-tasks hint per session
  // and the browse task is genuinely verified.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const onScroll = () => {
      const idx = Math.round(feed.scrollTop / Math.max(1, feed.clientHeight));
      setSeen((prev) => {
        const next = Math.max(prev, idx + 1);
        if (next >= 3) recordTaskEvent('browse');
        if (next >= 6 && !sessionStorage.getItem('sfraa-cat-hint')) {
          sessionStorage.setItem('sfraa-cat-hint', '1');
          setCatHint(true);
        }
        return next;
      });
    };
    feed.addEventListener('scroll', onScroll, { passive: true });
    return () => feed.removeEventListener('scroll', onScroll);
  }, [cards.length]);

  function patch(id: string, fn: (c: Card) => Card) {
    setCards((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));
  }

  async function like(card: Card) {
    if (!signedIn) { window.location.href = '/auth'; return; }
    const r = await fetch(`/api/experiences/${card.id}/like`, { method: 'POST' });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
      patch(card.id, (c) => ({ ...c, liked: d.liked, likes_count: d.likes_count }));
      if (d.liked) recordTaskEvent('like');
    }
  }

  async function save(card: Card) {
    if (!signedIn) { window.location.href = '/auth'; return; }
    const r = await fetch(`/api/experiences/${card.id}/save`, { method: 'POST' });
    const d = await r.json().catch(() => ({}));
    if (d.ok) patch(card.id, (c) => ({ ...c, saved: d.saved }));
  }

  async function follow(card: Card) {
    if (!signedIn) { window.location.href = '/auth'; return; }
    const r = await fetch(`/api/users/${card.author_id}/follow`, { method: 'POST' });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
      setCards((prev) => prev.map((c) =>
        c.author_id === card.author_id ? { ...c, following_author: d.following } : c));
    }
  }

  async function share(card: Card) {
    const url = `${window.location.origin}/experience/${card.id}`;
    try {
      if (navigator.share) await navigator.share({ title: card.title, url });
      else await navigator.clipboard.writeText(url);
      recordTaskEvent('share');
    } catch { /* user cancelled */ }
  }

  async function sendComment(card: Card) {
    if (!commentText.trim()) return;
    const r = await fetch(`/api/experiences/${card.id}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: commentText.trim() }),
    });
    const d = await r.json().catch(() => ({}));
    if (d.ok) {
      patch(card.id, (c) => ({ ...c, comments_count: c.comments_count + 1 }));
      recordTaskEvent('comment');
      setCommentText('');
      setCommentFor(null);
    }
  }

  if (loading && cards.length === 0) {
    return <div className={styles.center}><div style={{ fontSize: '3rem' }}>🌍</div><p>بنلف العالم…</p></div>;
  }
  if (cards.length === 0) {
    return (
      <div className={styles.center}>
        <div style={{ fontSize: '3rem' }}>🧭</div>
        <p>{err || 'لسه مفيش قصص وتجارب في الخلاصة'}</p>
        <Link href="/publish" className={styles.openBtn}>انشر أول تجربة</Link>
      </div>
    );
  }

  return (
    <div className={styles.feed} ref={feedRef}>
      {cards.map((card, i) => (
        <section key={`${card.id}-${i}`} className={styles.card}>
          {card.image
            ? <div className={styles.bg} style={{ backgroundImage: `url(${card.image})` }} />
            : <div className={styles.bgFallback}>{flag(card.country_code)}</div>}
          <div className={styles.shade} />
          <div className={styles.topBar}>
            <b>🌍 لف العالم</b>
            <span style={{ flex: 1 }} />
            <Link href="/" style={{ color: '#fff', textDecoration: 'none' }}>✕</Link>
          </div>

          <div className={styles.meta}>
            <div className={styles.author}>
              {card.author?.avatar_url
                ? <img src={card.author.avatar_url} alt="" />
                : <span className={styles.authorFallback}>🧳</span>}
              {card.author
                ? <Link href={`/creators/${card.author.id}`} style={{ color: '#fff', fontWeight: 800, textDecoration: 'none' }}>
                    {card.author.name}{card.author.is_verified ? ' ✔️' : ''}
                  </Link>
                : <b>مسافر</b>}
              {!card.is_mine && (
                <button className={styles.followBtn} onClick={() => follow(card)}>
                  {card.following_author ? '✓ بتتابعه' : '➕ تابع'}
                </button>
              )}
            </div>
            <div className={styles.place}>
              {flag(card.country_code)} {card.country?.name_ar || ''}{card.city ? ` · ${card.city}` : ''}
              {card.kind === 'story' ? ' · 📸 قصة حية' : ''}
            </div>
            <h2 className={styles.title}>{card.title}</h2>
            {card.body && <p className={styles.body}>{card.body}</p>}
            {card.tip && <p className={styles.body}>💡 {card.tip}</p>}
            {card.kind === 'experience' && (
              <Link href={`/experience/${card.id}`} className={styles.openBtn}>اقرأ التجربة كاملة ←</Link>
            )}{' '}
            {card.country_code && (
              <Link href={`/country/${card.country_code}`} className={styles.openBtn} style={{ background: 'rgba(255,255,255,0.9)' }}>
                {flag(card.country_code)} افتح الدولة
              </Link>
            )}
          </div>

          {card.kind === 'experience' && (
            <div className={styles.actions}>
              <button className={styles.action} onClick={() => like(card)} aria-label="إعجاب">
                <span className={styles.icon}>{card.liked ? '❤️' : '🤍'}</span>{card.likes_count}
              </button>
              <button className={styles.action} onClick={() => (signedIn ? setCommentFor(commentFor === card.id ? null : card.id) : (window.location.href = '/auth'))} aria-label="تعليق">
                <span className={styles.icon}>💬</span>{card.comments_count}
              </button>
              <button className={styles.action} onClick={() => save(card)} aria-label="حفظ">
                <span className={styles.icon}>{card.saved ? '🔖' : '📌'}</span>{card.saved ? 'محفوظة' : 'احفظ'}
              </button>
              <button className={styles.action} onClick={() => share(card)} aria-label="مشاركة">
                <span className={styles.icon}>↗️</span>شارك
              </button>
            </div>
          )}

          {commentFor === card.id && (
            <div className={styles.commentBar}>
              <input value={commentText} onChange={(e) => setCommentText(e.target.value)}
                placeholder="اكتب تعليقك للمسافر…" autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter') sendComment(card); }} />
              <button className="btn btn-gold" onClick={() => sendComment(card)}>ابعت</button>
              <button className="btn btn-ghost" onClick={() => setCommentFor(null)}>✕</button>
            </div>
          )}

          {catHint && i === Math.min(seen - 1, cards.length - 1) && (
            <div className={styles.catHint}>
              <span style={{ fontSize: '1.6rem' }}>🐱</span>
              <span style={{ flex: 1 }}>تصفحك ده بيتحسب في مهام قطة سفرة اليومية — كمّل لف، وعدّي على قطتك تستلم مكافأتك.</span>
              <Link href="/game" className="btn btn-gold">القطة</Link>
              <button className="btn btn-ghost" onClick={() => setCatHint(false)}>✕</button>
            </div>
          )}
        </section>
      ))}
      <div ref={sentinelRef} style={{ height: 1 }} />
    </div>
  );
}
