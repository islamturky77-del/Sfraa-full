'use client';

/**
 * Home-page client islands for Sfraa round 4 (Worker C).
 *
 * All interactive home sections live here because src/app/page.tsx is a
 * Server Component and this is the one new client file assigned to this
 * worker. Styling is inline (globals.css is outside this worker's files):
 * royal purple #6d28d9 + gold, mobile-first.
 *
 * Data ported verbatim from the public preview
 * (~/workspace/sfraa-deploy/index.html):
 *  - STORIES: 3 stories x 3 captioned segments (Kenji / Elena / Islam).
 *    The DB `stories` table has no place / English-caption column, so the
 *    Arabic caption + photo + country + author + timing live in the DB
 *    (supabase/seed-parts/stories.sql) and the per-segment place
 *    (place_ar) is keyed by the seeded story UUID in STORY_PLACE below.
 *  - CATS food/adv/cul/nat/shop/beach + EXP_CAT per experience id.
 *  - REGS af/as/eu/na/sa/oc for the atlas.
 *  - Budget bands low < $500 / mid $500-1000 / high > $1000 by plan price
 *    (economy plan total, or luxury total when the plan toggle is on lux).
 *  - PWA install flow (pwaInstall/renderPwa). Service worker
 *    (public/sw.js, Worker H) caches the app shell, static assets and
 *    phrase audio for offline use; API data still needs a connection.
 *  - Gift feed + luxury strip (renderGiftFeed/renderLuxStrip/pickLux):
 *    live feed from GET /api/gifts, own gifts highlighted, luxury gold;
 *    tapping a luxury gift opens Worker A's GiftModal.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { coverFor } from '@/lib/images';
import { GIFTS } from '@/lib/money';
import { GiftModal } from './GiftModal';
import type { GiftRecipient } from './GiftModal';
import type { StoryRow } from '@/lib/types';

const PURPLE = 'var(--chip-active-bg)';
const PURPLE_DARK = '#0e4448';
const GOLD = '#f0b27a';
const GOLD_BG = 'var(--badge-bg)';
const INK = 'var(--text-primary)';
const DIM = 'var(--text-muted)';
const BORDER = 'var(--border-line)';
const CARD_BG = 'var(--surface-card)';

const sectionTitle: CSSProperties = { fontSize: '1.35rem', margin: '1.6rem 0 0.2rem', color: 'var(--text-primary)' };
const sectionSub: CSSProperties = { color: 'var(--text-muted)', margin: '0 0 0.8rem' };
const chipBtn = (on: boolean): CSSProperties => ({
  border: `1.5px solid ${on ? PURPLE : BORDER}`,
  background: on ? PURPLE : CARD_BG,
  color: on ? 'var(--chip-active-fg)' : INK,
  borderRadius: '999px',
  padding: '0.4rem 0.9rem',
  fontWeight: 700,
  fontSize: '0.9rem',
  cursor: 'pointer',
});
const inputStyle: CSSProperties = {
  width: '100%',
  border: `1.5px solid ${BORDER}`,
  borderRadius: '0.7rem',
  padding: '0.6rem 0.8rem',
  fontSize: '1rem',
  background: CARD_BG,
  color: INK,
};
const liveBadge: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.35rem',
  background: '#dcfce7',
  color: '#166534',
  borderRadius: '999px',
  padding: '0.15rem 0.6rem',
  fontSize: '0.8rem',
  fontWeight: 700,
};
const liveDot: CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: '50%',
  background: '#16a34a',
  display: 'inline-block',
};

function fmtUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US')}`;
}

// ---------------------------------------------------------------------------
// 1. Stories (24h) — rail + tappable viewer with segments and captions.
// ---------------------------------------------------------------------------

/** Per-segment place (verbatim from the preview's STORIES), keyed by the
 *  seeded story UUID. The stories table has no place column. */
const STORY_PLACE: Record<string, string> = {
  '60000000-0000-0000-0000-000000000101': 'كيوتو — معبد كيوميزو-ديرا',
  '60000000-0000-0000-0000-000000000102': 'كيوتو — سلالم المعبد الحجرية',
  '60000000-0000-0000-0000-000000000103': 'كيوتو — فوانيس المعبد',
  '60000000-0000-0000-0000-000000000104': 'سانتوريني — قباب أويا الزرقاء',
  '60000000-0000-0000-0000-000000000105': 'سانتوريني — الكالديرا',
  '60000000-0000-0000-0000-000000000106': 'سانتوريني — أسطح أويا',
  '60000000-0000-0000-0000-000000000107': 'الجيزة — الأهرامات',
  '60000000-0000-0000-0000-000000000108': 'الجيزة — قافلة الجمال',
};

interface StoryAuthor {
  id: string;
  name: string;
  username: string;
  avatar_url: string | null;
}

interface StoryGroup {
  author: StoryAuthor;
  stories: StoryRow[];
}

function hoursAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 3600000));
}

function agoTxt(h: number): string {
  if (h <= 0) return 'الآن';
  if (h === 1) return 'قبل ساعة';
  if (h === 2) return 'قبل ساعتين';
  if (h <= 10) return `قبل ${h} ساعات`;
  return `قبل ${h} ساعة`;
}

function remainHours(expiresAt: string): number {
  const left = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 3600000);
  return Math.max(1, Math.min(24, left));
}

function storyPhoto(s: StoryRow): string | null {
  return s.photo_url ?? coverFor(s.country_code, null);
}

export function StoriesRail() {
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [open, setOpen] = useState<{ gi: number; si: number } | null>(null);
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch('/api/social/stories?action=getstories');
        const d = (await r.json()) as { ok: boolean; groups?: StoryGroup[]; error?: string };
        if (cancelled) return;
        if (d.ok) setGroups(d.groups ?? []);
        else setLoadError(d.error ?? 'تعذر تحميل القصص');
      } catch {
        if (!cancelled) setLoadError('تعذر الاتصال بالخادم');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const close = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setOpen(null);
  }, []);

  const showSeg = useCallback(
    (gi: number, si: number) => {
      const g = groups[gi];
      if (!g) {
        close();
        return;
      }
      if (si >= g.stories.length) {
        if (gi < groups.length - 1) {
          setSeen((s) => ({ ...s, [groups[gi + 1].author.id]: true }));
          setOpen({ gi: gi + 1, si: 0 });
        } else {
          close();
        }
        return;
      }
      if (si < 0) si = 0;
      setOpen({ gi, si });
    },
    [groups, close],
  );

  useEffect(() => {
    if (!open) return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => showSeg(open.gi, open.si + 1), 5000);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [open, showSeg]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') showSeg(open.gi, open.si + 1);
      if (e.key === 'ArrowRight') showSeg(open.gi, open.si - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, showSeg]);

  const openStory = (gi: number) => {
    setSeen((s) => ({ ...s, [groups[gi].author.id]: true }));
    setOpen({ gi, si: 0 });
  };

  const cur = open ? groups[open.gi] : null;
  const seg = open && cur ? cur.stories[open.si] : null;
  // Captured for closures (e.g. the progress-bar map) where TS loses the
  // `open &&` narrowing from the JSX guard below.
  const viewerSi = open ? open.si : 0;

  return (
    <section id="storiesSec" aria-label="قصص 24 ساعة">
      <h2 style={sectionTitle}>قصص 24 ساعة — يوم المسافر لحظة بلحظة</h2>
      <p style={sectionSub}>
        مسافرون يوثّقون يومهم الآن بصور لحظية من رحلاتهم — القصة تختفي بعد 24 ساعة من أول لقطة، فارجع كل يوم
        لتشاهد الجديد قبل أن يختفي.
      </p>
      {loading && <p className="muted">جارٍ تحميل القصص…</p>}
      {loadError && <p className="muted">تعذر تحميل القصص ({loadError}) — جرّب تحديث الصفحة.</p>}
      {!loading && !loadError && groups.length === 0 && (
        <p className="muted">لا توجد قصص نشطة خلال ٢٤ ساعة — شغّل ملف LIVE_DB_STORIES.sql في Supabase لإضافة قصص
          المسافرين الثلاث.</p>
      )}
      <div
        style={{
          display: 'flex',
          gap: '0.9rem',
          overflowX: 'auto',
          padding: '0.3rem 0.1rem 0.6rem',
          scrollbarWidth: 'thin',
        }}
      >
        {groups.map((g, gi) => {
          const first = g.stories[0];
          const photo = first ? storyPhoto(first) : null;
          const remain = first ? remainHours(first.expires_at) : 24;
          return (
            <button
              key={g.author.id}
              type="button"
              onClick={() => openStory(gi)}
              style={{
                flex: '0 0 auto',
                width: 92,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'center',
                padding: 0,
                color: INK,
              }}
            >
              <span
                style={{
                  display: 'block',
                  width: 76,
                  height: 76,
                  margin: '0 auto',
                  borderRadius: '50%',
                  padding: 3,
                  background: seen[g.author.id] ? '#d1d5db' : `conic-gradient(${GOLD}, ${PURPLE}, ${GOLD})`,
                }}
              >
                <span
                  style={{
                    display: 'block',
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: '#e6efe7',
                    border: '3px solid #fff',
                  }}
                >
                  {photo ? (
                    <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '100%',
                        height: '100%',
                        fontSize: '1.6rem',
                        fontWeight: 800,
                        color: PURPLE,
                      }}
                    >
                      {g.author.name.charAt(0)}
                    </span>
                  )}
                </span>
              </span>
              <b style={{ display: 'block', fontSize: '0.82rem', marginTop: '0.3rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {g.author.name}
              </b>
              <span style={{ display: 'block', fontSize: '0.72rem', color: DIM }}>تختفي بعد {remain} ساعة</span>
            </button>
          );
        })}
      </div>

      {open && cur && seg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`قصة ${cur.author.name}`}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={close}
        >
          <div
            style={{
              position: 'relative',
              width: 'min(94vw, 420px)',
              height: 'min(86vh, 700px)',
              borderRadius: '1rem',
              overflow: 'hidden',
              background: '#000',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const photo = storyPhoto(seg);
              return photo ? (
                <img
                  src={photo}
                  alt=""
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ position: 'absolute', inset: 0, background: PURPLE_DARK }} />
              );
            })()}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.55), transparent 30%, transparent 55%, rgba(0,0,0,0.75))' }} />
            <div style={{ position: 'absolute', top: 10, left: 10, right: 10, display: 'flex', gap: 4 }}>
              {cur.stories.map((s, i) => (
                <span key={s.id} style={{ flex: 1, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.35)', overflow: 'hidden' }}>
                  <span
                    style={{
                      display: 'block',
                      height: '100%',
                      width: i < viewerSi ? '100%' : i === viewerSi ? '100%' : '0%',
                      background: '#fff',
                      transition: i === viewerSi ? 'width 5s linear' : 'none',
                    }}
                  />
                </span>
              ))}
            </div>
            <div style={{ position: 'absolute', top: 22, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#fff' }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: GOLD,
                  color: '#1f2937',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  flex: '0 0 auto',
                }}
              >
                {cur.author.name.charAt(0)}
              </span>
              <span style={{ minWidth: 0, flex: 1 }}>
                <b style={{ display: 'block', fontSize: '0.95rem' }}>{cur.author.name}</b>
                <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                  {agoTxt(hoursAgo(seg.created_at))} · تختفي بعد {remainHours(seg.expires_at)} ساعة
                </span>
              </span>
              <button
                type="button"
                onClick={close}
                aria-label="إغلاق"
                style={{ background: 'rgba(0,0,0,0.4)', color: '#fff', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: '1rem' }}
              >
                ✕
              </button>
            </div>
            <button
              type="button"
              aria-label="السابق"
              onClick={() => showSeg(open.gi, open.si - 1)}
              style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: '35%', background: 'none', border: 'none', cursor: 'pointer' }}
            />
            <button
              type="button"
              aria-label="التالي"
              onClick={() => showSeg(open.gi, open.si + 1)}
              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '65%', background: 'none', border: 'none', cursor: 'pointer' }}
            />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0.9rem 1rem 1.1rem', color: '#fff' }}>
              <div style={{ fontSize: '0.85rem', marginBottom: '0.3rem' }}>{STORY_PLACE[seg.id] ?? seg.country_code ?? ''}</div>
              <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.6 }}>{seg.caption ?? ''}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 2. Trending — top country by views (EG), top experience, live cards.
//    Wires the existing GET /api/trending route (real DB windows).
// ---------------------------------------------------------------------------

export interface TopCountry {
  code: string;
  name_ar: string;
  views: number;
  expCount: number;
}

interface TrendingData {
  ok: boolean;
  mostViewedExperience: {
    id: string;
    title: string;
    country_code: string;
    views_count: number;
    cover_image_url?: string | null;
  } | null;
  mostTalkedCountry: { code: string; name_ar: string; name_en: string; comments: number } | null;
  mostTippedTraveler: { user_id: string; name: string; username: string; avatar_url: string | null; total_cents: number } | null;
  fallbacks?: { mostTalkedCountry: boolean; mostTippedTraveler: boolean };
  note?: string;
  error?: string;
}

const trendCard: CSSProperties = {
  background: CARD_BG,
  border: `1px solid ${BORDER}`,
  borderRadius: '1rem',
  padding: '1rem 1.1rem',
  textAlign: 'right',
  color: INK,
  textDecoration: 'none',
  display: 'block',
};

export function TrendingSection({ topCountry }: { topCountry: TopCountry | null }) {
  const [data, setData] = useState<TrendingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch('/api/trending');
        const d = (await r.json()) as TrendingData;
        if (cancelled) return;
        if (d.ok) setData(d);
        else setLoadError(d.error ?? 'تعذر تحميل الترند');
      } catch {
        if (!cancelled) setLoadError('تعذر الاتصال بالخادم');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const topExp = data?.mostViewedExperience ?? null;

  return (
    <section id="trendSec" aria-label="الترند دلوقتي">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1.4rem' }}>
        <h2 style={{ ...sectionTitle, margin: 0 }}>الترند دلوقتي</h2>
        <span style={liveBadge}>
          <span style={liveDot} />
          مباشر
        </span>
        <span style={{ color: DIM, fontSize: '0.85rem' }}>بيتحدّث تلقائيًا كل ساعة من نشاط المسافرين الحقيقي</span>
      </div>
      {loading && <p className="muted">جارٍ تحميل الترند…</p>}
      {loadError && <p className="muted">تعذر تحميل الترند ({loadError}).</p>}
      {!loading && !loadError && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem', marginTop: '0.8rem' }}>
          {topCountry && (
            <Link href={`/country/${topCountry.code}`} style={trendCard}>
              <span style={{ fontSize: '0.8rem', color: DIM, fontWeight: 700 }}>الدولة الأكثر مشاهدة</span>
              <b style={{ display: 'block', fontSize: '1.25rem', marginTop: '0.3rem' }}>{topCountry.name_ar}</b>
              <p style={{ margin: '0.3rem 0 0', color: DIM, fontSize: '0.9rem' }}>
                {topCountry.views.toLocaleString('en-US')} مشاهدة · {topCountry.expCount} تجربة
              </p>
            </Link>
          )}
          {topExp && (
            <Link href={`/experience/${topExp.id}`} style={trendCard}>
              <span style={{ fontSize: '0.8rem', color: DIM, fontWeight: 700 }}>التجربة الأكثر مشاهدة</span>
              <b style={{ display: 'block', fontSize: '1.05rem', marginTop: '0.3rem', lineHeight: 1.5 }}>{topExp.title}</b>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {topExp.views_count.toLocaleString('en-US')} مشاهدة · {topExp.country_code}
              </span>
            </Link>
          )}
          <div style={trendCard}>
            <span style={{ fontSize: '0.8rem', color: DIM, fontWeight: 700 }}>الأكثر نقاشًا / دعمًا</span>
            {data?.mostTalkedCountry ? (
              <>
                <b style={{ display: 'block', fontSize: '1.05rem', marginTop: '0.3rem' }}>
                  <Link href={`/country/${data.mostTalkedCountry.code}`} style={{ color: PURPLE }}>
                    {data.mostTalkedCountry.name_ar}
                  </Link>
                </b>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{data.mostTalkedCountry.comments} تعليق على تجاربها</span>
              </>
            ) : data?.mostTippedTraveler ? (
              <>
                <b style={{ display: 'block', fontSize: '1.05rem', marginTop: '0.3rem' }}>{data.mostTippedTraveler.name}</b>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {data.fallbacks?.mostTippedTraveler
                    ? 'صاحب التجربة الأكثر مشاهدة'
                    : `إجمالي هدايا: ${fmtUsd(data.mostTippedTraveler.total_cents)}`}
                </span>
              </>
            ) : (
              <span style={{ display: 'block', color: DIM, fontSize: '0.9rem', marginTop: '0.3rem' }}>
                لا توجد تعليقات أو هدايا بعد — كن أول من يشارك.
              </span>
            )}
          </div>
        </div>
      )}
      {data?.note && <p style={{ color: DIM, fontSize: '0.8rem', marginTop: '0.5rem' }}>{data.note}</p>}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 2b. Home gift section — live gift feed + luxury strip on the home page.
//     Ported from the preview's giftsSec / renderGiftFeed / renderLuxStrip /
//     pickLux / openGifts. Feed comes from GET /api/gifts (Worker A);
//     the modal itself is Worker A's GiftModal — reused, not rebuilt.
// ---------------------------------------------------------------------------

interface GiftFeedEntry {
  id: string;
  from: string;
  to: string;
  gift_key: string;
  name_ar: string;
  price_cents: number;
  luxury: boolean;
  emoji: string;
  mine: boolean;
  created_at: string;
}

export function HomeGiftSection({ recipients }: { recipients: GiftRecipient[] }) {
  const [feed, setFeed] = useState<GiftFeedEntry[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [myCount, setMyCount] = useState(0);
  const [myTotalCents, setMyTotalCents] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalGiftKey, setModalGiftKey] = useState<string | undefined>(undefined);

  const loadFeed = useCallback(async () => {
    try {
      const r = await fetch('/api/gifts?limit=4');
      const d = (await r.json()) as {
        ok: boolean;
        feed?: GiftFeedEntry[];
        myCount?: number;
        myTotalCents?: number;
      };
      if (d.ok) {
        setFeed(d.feed ?? []);
        setMyCount(d.myCount ?? 0);
        setMyTotalCents(d.myTotalCents ?? 0);
      }
    } catch {
      // Feed is a nice-to-have; the section still shows the luxury strip.
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const recipient = recipients[0];
  const luxury = GIFTS.filter((g) => g.luxury);

  return (
    <section id="giftsSec" aria-label="هدايا مباشرة">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
        <h2 style={{ ...sectionTitle, margin: 0 }}>هدايا السفر — ادعم مسافرًا</h2>
        <span style={liveBadge}>
          <span style={liveDot} />
          مباشر
        </span>
      </div>
      <p style={sectionSub}>
        زي هدايا البث المباشر في تيك توك: افتح قائمة الهدايا، اختر هدية بطابع سفر وسعرها واضح تحتها، وأرسلها لدعم
        مسافرك المفضل — وآخر ٥ هدايا في القائمة هي الأفخم والأغلى على الإطلاق.
      </p>
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
        <span style={{ background: 'var(--badge-petrol-bg)', color: 'var(--badge-petrol-fg)', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.85rem', fontWeight: 700 }}>
          هدايا أرسلتها: <b>{myCount}</b>
        </span>
        <span style={{ background: 'var(--badge-petrol-bg)', color: 'var(--badge-petrol-fg)', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.85rem', fontWeight: 700 }}>
          إجمالي دعمك: <b dir="ltr">{fmtUsd(myTotalCents)}</b>
        </span>
      </div>
      <ul aria-live="polite" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        {feedLoading && <li className="muted">جارٍ تحميل بث الهدايا…</li>}
        {!feedLoading && feed.length === 0 && <li className="muted">لا توجد هدايا بعد — كن أول من يرسل 🎁</li>}
        {feed.map((f) => (
          <li
            key={f.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              background: f.mine ? GOLD_BG : CARD_BG,
              border: `1px solid ${f.mine ? GOLD : BORDER}`,
              borderRadius: '0.8rem',
              padding: '0.55rem 0.8rem',
              fontSize: '0.92rem',
            }}
          >
            <span style={{ fontSize: '1.2rem', color: f.luxury ? GOLD : PURPLE }}>{f.emoji}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b>{f.from}</b> أرسل <b>{f.name_ar}</b> إلى <b>{f.to}</b>
            </span>
            <span dir="ltr" style={{ fontWeight: 700, color: f.luxury ? '#92600a' : INK }}>{fmtUsd(f.price_cents)}</span>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: '0.8rem' }}>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={!recipient}
          style={{
            background: GOLD,
            color: '#1f2937',
            border: 'none',
            borderRadius: '0.7rem',
            padding: '0.65rem 1.3rem',
            fontWeight: 800,
            fontSize: '1rem',
            cursor: recipient ? 'pointer' : 'not-allowed',
            opacity: recipient ? 1 : 0.6,
          }}
        >
          افتح قائمة الهدايا المباشرة
        </button>
      </div>
      <div
        aria-label="الهدايا الفاخرة"
        style={{ display: 'flex', gap: '0.6rem', overflowX: 'auto', padding: '0.8rem 0.1rem 0.2rem', scrollbarWidth: 'thin' }}
      >
        {luxury.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => {
              setModalGiftKey(g.key);
              setModalOpen(true);
            }}
            title="اضغط لفتح قائمة الهدايا واختيارها"
            style={{
              flex: '0 0 auto',
              width: 132,
              background: CARD_BG,
              border: `2px solid ${GOLD}`,
              borderRadius: '0.9rem',
              padding: '0.6rem 0.5rem',
              cursor: 'pointer',
              textAlign: 'center',
              color: INK,
              boxShadow: '0 0 12px rgba(217,154,38,0.35)',
            }}
          >
            <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#92600a' }}>👑 فاخرة</span>
            <span style={{ display: 'block', fontSize: '1.6rem', margin: '0.2rem 0' }}>{g.emoji}</span>
            <b style={{ display: 'block', fontSize: '0.82rem', lineHeight: 1.4 }}>{g.name_ar}</b>
            <span dir="ltr" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: PURPLE }}>{fmtUsd(g.price_cents)}</span>
          </button>
        ))}
      </div>
      <p style={{ color: DIM, fontSize: '0.82rem', marginTop: '0.5rem' }}>
        أفخم ٥ هدايا تظهر هنا وفي أعلى قائمة الهدايا بإطار ذهبي متوهّج. وضع تجريبي — الهدايا تُسجَّل في سجل
        الأرباح للعرض فقط، ولا يوجد دفع حقيقي.
      </p>
      {recipient && (
        <GiftModal
          recipient={recipient}
          recipients={recipients}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSent={() => void loadFeed()}
          initialGiftKey={modalGiftKey}
        />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 3. Home feed — category chips + budget filter + text search over all
//    experiences (preview: catChips/renderCats, CATS, budgetSel, renderFeed).
//    The experiences table has no category column, so the category is the
//    preview's own per-experience cat, mapped by experience id below.
// ---------------------------------------------------------------------------

const CATS = {
  food: 'طعام',
  adv: 'مغامرة',
  cul: 'ثقافة',
  nat: 'طبيعة',
  shop: 'تسوق',
  beach: 'شواطئ',
} as const;

type CatKey = keyof typeof CATS;

/** Preview EXPS cat per experience (seed id -> cat), extracted verbatim. */
const EXP_CAT: Record<string, CatKey> = {
  '10000000-0000-0000-0000-000000000001': 'cul',
  '10000000-0000-0000-0000-000000000002': 'cul',
  '10000000-0000-0000-0000-000000000003': 'beach',
  '10000000-0000-0000-0000-000000000004': 'cul',
  '10000000-0000-0000-0000-000000000005': 'cul',
  '10000000-0000-0000-0000-000000000006': 'food',
  '10000000-0000-0000-0000-000000000007': 'beach',
  '10000000-0000-0000-0000-000000000008': 'adv',
  '10000000-0000-0000-0000-000000000009': 'cul',
  '10000000-0000-0000-0000-000000000010': 'food',
  '10000000-0000-0000-0000-000000000011': 'shop',
};

export interface FeedExp {
  id: string;
  title: string;
  country_code: string;
  country_name: string;
  author_name: string;
  economy_total: number | null;
  luxury_total: number | null;
  rating_avg: number;
  views_count: number;
  cover: string | null;
}

type Budget = 'all' | 'low' | 'mid' | 'high';
type Plan = 'eco' | 'lux';

export function HomeFeed({ experiences }: { experiences: FeedExp[] }) {
  const [cat, setCat] = useState<'all' | CatKey>('all');
  const [budget, setBudget] = useState<Budget>('all');
  const [plan, setPlan] = useState<Plan>('eco');
  const [q, setQ] = useState('');

  const planPrice = (e: FeedExp): number | null =>
    plan === 'eco' ? (e.economy_total ?? e.luxury_total) : (e.luxury_total ?? e.economy_total);

  const needle = q.trim().toLowerCase();
  const list = experiences.filter((e) => {
    if (cat !== 'all' && EXP_CAT[e.id] !== cat) return false;
    const pp = planPrice(e);
    if (budget === 'low' && (pp === null || pp >= 500)) return false;
    if (budget === 'mid' && (pp === null || pp < 500 || pp > 1000)) return false;
    if (budget === 'high' && (pp === null || pp <= 1000)) return false;
    if (needle) {
      const hay = `${e.title} ${e.country_name} ${e.author_name}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  return (
    <section id="feedSec" aria-label="تجارب مميزة">
      <h2 style={sectionTitle}>تجارب مميزة</h2>
      <p style={sectionSub}>
        كل تجربة فيها نظامان كاملان داخل التقرير نفسه: «اقتصادي» بأقل تكلفة ذكية، و«فاخر» بأعلى رفاهية — بنفس
        الأيام والمدينة، اختر ما يناسبك وقارن بينهما.
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.6rem' }}>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث عن دولة أو مدينة أو مسافر…"
          aria-label="ابحث في التجارب"
          style={{ ...inputStyle, flex: '1 1 220px' }}
        />
        <select
          value={budget}
          onChange={(e) => setBudget(e.target.value as Budget)}
          aria-label="الميزانية"
          style={{ ...inputStyle, width: 'auto', flex: '0 0 auto' }}
        >
          <option value="all">كل الميزانيات</option>
          <option value="low">تحت $500</option>
          <option value="mid">$500 – $1000</option>
          <option value="high">فوق $1000</option>
        </select>
        <span style={{ display: 'inline-flex', border: `1.5px solid ${BORDER}`, borderRadius: '0.7rem', overflow: 'hidden' }}>
          <button type="button" onClick={() => setPlan('eco')} style={{ ...chipBtn(plan === 'eco'), border: 'none', borderRadius: 0 }}>
            اقتصادي
          </button>
          <button type="button" onClick={() => setPlan('lux')} style={{ ...chipBtn(plan === 'lux'), border: 'none', borderRadius: 0 }}>
            فاخر
          </button>
        </span>
      </div>
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.8rem' }} id="catChips">
        <button type="button" onClick={() => setCat('all')} style={chipBtn(cat === 'all')}>
          الكل
        </button>
        {(Object.keys(CATS) as CatKey[]).map((k) => (
          <button key={k} type="button" onClick={() => setCat(k)} style={chipBtn(cat === k)}>
            {CATS[k]}
          </button>
        ))}
      </div>
      <div className="grid">
        {list.map((e) => (
          <div key={e.id} className="card" style={{ margin: 0 }}>
            {e.cover && (
              <Link href={`/experience/${e.id}`}>
                <img src={e.cover} alt={e.title} style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: '0.75rem', marginBottom: '0.5rem', display: 'block' }} />
              </Link>
            )}
            <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
            <p className="muted">
              {e.country_name} · {Number(e.rating_avg).toFixed(1)} · {Number(e.views_count).toLocaleString('en-US')} · {e.author_name}
            </p>
            <p>
              اقتصادي: ${e.economy_total ?? '—'} · فاخر: ${e.luxury_total ?? '—'}
            </p>
          </div>
        ))}
      </div>
      {list.length === 0 && (
        <p className="muted" style={{ marginTop: '0.8rem' }}>
          لا نتائج مطابقة — جرّب كلمة أو فلترًا آخر.
        </p>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 4. Atlas — 196-country grid with region filter chips and per-country
//    counts (preview: atlasSec/atlasGrid/atlasChips, REGS, ALLGEO = 196).
//    DB regions are full names (Africa/Asia/…); mapped to preview keys.
// ---------------------------------------------------------------------------

const REGS = {
  af: 'أفريقيا',
  as: 'آسيا',
  eu: 'أوروبا',
  na: 'أمريكا الشمالية',
  sa: 'أمريكا الجنوبية',
  oc: 'أوقيانوسيا',
} as const;

type RegKey = keyof typeof REGS;

const REGION_NAME_TO_KEY: Record<string, RegKey> = {
  Africa: 'af',
  Asia: 'as',
  Europe: 'eu',
  'North America': 'na',
  'South America': 'sa',
  Oceania: 'oc',
};

export interface AtlasCountry {
  code: string;
  name_ar: string;
  name_en: string;
  capital_ar: string | null;
  capital_en: string | null;
  region: string | null;
  experience_count: number;
}

export function AtlasSection({
  countries,
  placeCounts,
  appCounts,
  preview = false,
}: {
  countries: AtlasCountry[];
  placeCounts: Record<string, number>;
  appCounts: Record<string, number>;
  preview?: boolean;
}) {
  const [reg, setReg] = useState<'all' | RegKey>('all');
  const [q, setQ] = useState('');

  const counts: Record<RegKey, number> = { af: 0, as: 0, eu: 0, na: 0, sa: 0, oc: 0 };
  for (const c of countries) {
    const k = c.region ? REGION_NAME_TO_KEY[c.region] : undefined;
    if (k) counts[k] += 1;
  }

  const needle = q.trim().toLowerCase();
  const filtered = countries.filter((c) => {
    if (reg !== 'all') {
      const k = c.region ? REGION_NAME_TO_KEY[c.region] : undefined;
      if (k !== reg) return false;
    }
    if (needle) {
      const hay = `${c.name_ar} ${c.name_en} ${c.capital_ar ?? ''} ${c.capital_en ?? ''}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
  // Homepage preview: a few highlighted countries only (Egypt + Saudi first,
  // then most experiences / famous places) so the atlas never dominates the
  // home page. The full searchable atlas lives at /atlas.
  const list = preview
    ? [...filtered]
        .sort((a, b) => {
          const pin = (c: AtlasCountry) => (c.code === 'EG' ? 0 : c.code === 'SA' ? 1 : 2);
          return (
            pin(a) - pin(b) ||
            b.experience_count - a.experience_count ||
            (placeCounts[b.code] ?? 0) - (placeCounts[a.code] ?? 0)
          );
        })
        .slice(0, 6)
    : filtered;

  return (
    <section id="atlasSec" aria-label="أطلس العالم">
      <h2 style={sectionTitle}>أطلس العالم — كل دول العالم وأشهر أماكنها</h2>
      <p style={sectionSub}>
        {preview
          ? 'دول مختارة من الأطلس — افتح أي دولة لتشوف أماكنها المشهورة وتجارب المسافرين وتطبيقاتها، أو شوف كل الدول من زر المزيد.'
          : 'كل دول العالم في مكان واحد: اختر أي دولة — حتى لو لسه ما عليهاش تجارب — لتفتح ملفها الكامل: معلومات سريعة، وقسم تجارب المسافرين فيها، ودليل «أشهر الأماكن»، وخانة «تطبيقاتي في الدولة».'}
      </p>
      {!preview && (
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث عن دولة أو عاصمة…"
          aria-label="ابحث في الأطلس"
          style={{ ...inputStyle, flex: '1 1 220px' }}
        />
        <span className="muted">
          {list.length} / {countries.length} دولة
        </span>
      </div>
      )}
      {!preview && (
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.8rem' }} id="atlasChips">
        <button type="button" onClick={() => setReg('all')} style={chipBtn(reg === 'all')}>
          كل القارات · {countries.length}
        </button>
        {(Object.keys(REGS) as RegKey[]).map((r) => (
          <button key={r} type="button" onClick={() => setReg(r)} style={chipBtn(reg === r)}>
            {REGS[r]} · {counts[r]}
          </button>
        ))}
      </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.7rem' }} id="atlasGrid">
        {list.map((c) => (
          <Link
            key={c.code}
            href={`/country/${c.code}`}
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--border-line)',
              borderRadius: '0.9rem',
              padding: '0.7rem 0.85rem',
              textDecoration: 'none',
              color: 'var(--text-primary)',
              display: 'block',
            }}
          >
            <b style={{ display: 'block', fontSize: '1rem' }}>{c.name_ar}</b>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
              🏛️ العاصمة: {c.capital_ar ?? c.capital_en ?? '—'} ·{' '}
              {c.region ? REGS[REGION_NAME_TO_KEY[c.region] ?? 'as'] : '—'}
            </small>
            <span style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
              <span style={{ background: GOLD_BG, color: '#92600a', borderRadius: '999px', padding: '0.1rem 0.55rem', fontSize: '0.78rem', fontWeight: 700 }}>
                {placeCounts[c.code] ?? 0} مكانًا مشهورًا
              </span>
              <span style={{ background: 'var(--badge-petrol-bg)', color: 'var(--badge-petrol-fg)', borderRadius: '999px', padding: '0.1rem 0.55rem', fontSize: '0.78rem', fontWeight: 700 }}>
                📱 {appCounts[c.code] ?? 0} تطبيقًا
              </span>
              {c.experience_count > 0 && (
                <span style={{ background: 'var(--badge-petrol-bg)', color: 'var(--badge-petrol-fg)', borderRadius: '999px', padding: '0.1rem 0.55rem', fontSize: '0.78rem', fontWeight: 700 }}>
                  ✈️ {c.experience_count} تجربة
                </span>
              )}
            </span>
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="muted">لا دول مطابقة — جرّب كلمة أخرى.</p>}
      {preview && (
        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <Link
            href="/atlas"
            className="btn btn-gold"
            style={{ display: 'inline-flex', minHeight: 48, alignItems: 'center', padding: '0.7rem 1.6rem', fontWeight: 800 }}
          >
            المزيد — شوف كل دول العالم ({countries.length} دولة)
          </Link>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 5. Hero search — type >= 2 chars -> country results with experience +
//    place counts (preview: heroQ/heroResults, heroSearch()).
// ---------------------------------------------------------------------------

export interface HeroCountry {
  code: string;
  name_ar: string;
  name_en: string;
  capital_ar: string | null;
  capital_en: string | null;
  experience_count: number;
}

export interface HeroPlace {
  country_code: string;
  name: string;
  name_en: string | null;
  // Raw places_cache category (tourism / museum / beach / …); the home
  // page maps it with mapPlaceCategory for the shared dedup.
  category?: string | null;
}

export function HeroSearch({
  countries,
  places,
  placeCounts,
}: {
  countries: HeroCountry[];
  places: HeroPlace[];
  placeCounts: Record<string, number>;
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

  const needle = q.trim().toLowerCase();
  const active = needle.length >= 2;
  const matchedCountries = active
    ? countries.filter((c) =>
        `${c.name_ar} ${c.name_en} ${c.capital_ar ?? ''} ${c.capital_en ?? ''}`.toLowerCase().includes(needle),
      )
    : [];
  const matchedPlaces = active
    ? places
        .filter((p) => `${p.name} ${p.name_en ?? ''}`.toLowerCase().includes(needle))
        .slice(0, 4)
    : [];
  const countryName = (code: string) => countries.find((c) => c.code === code)?.name_ar ?? code;

  return (
    <div style={{ position: 'relative', marginTop: '1rem', maxWidth: 560 }}>
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder="ابحث عن دولة أو مدينة أو مسافر…"
        aria-label="ابحث عن دولة أو مدينة أو مسافر"
        autoComplete="off"
        style={{ ...inputStyle, background: 'var(--input-bg)', color: 'var(--text-primary)' }}
      />
      {open && active && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 50,
            background: CARD_BG,
            border: `1px solid ${BORDER}`,
            borderRadius: '0.9rem',
            boxShadow: '0 12px 30px rgba(31,41,55,0.18)',
            overflow: 'hidden',
            textAlign: 'right',
          }}
        >
          {matchedCountries.length === 0 && matchedPlaces.length === 0 && (
            <p className="muted" style={{ margin: 0, padding: '0.8rem 1rem' }}>لا نتائج مطابقة — جرّب كلمة أخرى.</p>
          )}
          {matchedCountries.map((c) => (
            <Link
              key={c.code}
              href={`/country/${c.code}`}
              onClick={() => setOpen(false)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.6rem',
                padding: '0.65rem 1rem',
                textDecoration: 'none',
                color: INK,
                borderBottom: `1px solid ${BORDER}`,
              }}
            >
              <span style={{ fontWeight: 700 }}>{c.name_ar}</span>
              <span style={{ color: DIM, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                {c.experience_count} تجربة · {placeCounts[c.code] ?? 0} مكانًا
              </span>
            </Link>
          ))}
          {matchedPlaces.map((p, i) => (
            <Link
              key={`${p.country_code}-${i}`}
              href={`/country/${p.country_code}`}
              onClick={() => setOpen(false)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.6rem',
                padding: '0.65rem 1rem',
                textDecoration: 'none',
                color: INK,
                borderBottom: `1px solid ${BORDER}`,
              }}
            >
              <span>{p.name}</span>
              <span style={{ color: DIM, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{countryName(p.country_code)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. PWA install section (preview: installBtnMain, pwaState,
//    stepAndroid/stepIos, swChip, renderPwa / pwaInstall).
//    HONEST: a service worker (public/sw.js, Worker H) now caches the
//    app shell, static assets and phrase audio for offline use, so
//    install gives a real offline-capable app — but API data (experiences,
//    trips, gifts, standings) still needs a connection. The section says
//    so plainly instead of promising full offline mode.
// ---------------------------------------------------------------------------

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Platform = 'ios' | 'android' | 'desktop';

function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function PwaInstallSection() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>('desktop');
  const [msg, setMsg] = useState('');
  const [flash, setFlash] = useState<Platform | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone());
    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBip);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBip);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (installed) {
      setMsg('✅ Sfraa مثبّت على جهازك بالفعل — افتحه من الشاشة الرئيسية.');
      return;
    }
    if (deferred) {
      await deferred.prompt().catch(() => undefined);
      try {
        const choice = await deferred.userChoice;
        if (choice.outcome === 'accepted') setInstalled(true);
      } catch {
        // Prompt dismissed; keep the steps visible.
      }
      setDeferred(null);
      return;
    }
    const pf = platform;
    setFlash(pf === 'desktop' ? 'android' : pf);
    window.setTimeout(() => setFlash(null), 2500);
    setMsg(
      pf === 'ios'
        ? '🍎 على آيفون التثبيت بيتم من زر المشاركة في Safari — الخطوات قدامك دلوقتي.'
        : '📲 اتبع خطوات التثبيت قدامك — أو من قائمة المتصفح ⋮ اختر «تثبيت التطبيق».',
    );
  };

  const stepBox = (on: boolean): CSSProperties => ({
    flex: '1 1 260px',
    background: 'var(--surface-card)',
    color: 'var(--text-primary)',
    border: `2px solid ${on ? 'var(--brand-saffron)' : 'var(--border-line)'}`,
    borderRadius: '1rem',
    padding: '0.9rem 1rem',
    boxShadow: 'var(--shadow-card)',
  });

  return (
    <section id="appSec" aria-label="تثبيت التطبيق">
      <h2 style={sectionTitle}>📲 ثبّت Sfraa على موبايلك</h2>
      <p style={sectionSub}>افتح التطبيق بملء الشاشة من الشاشة الرئيسية — مجاني، بدون متجر تطبيقات.</p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
        <span style={{ background: 'var(--badge-petrol-bg)', color: 'var(--badge-petrol-fg)', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.85rem', fontWeight: 700 }}>
          ⚡ فتح فوري بملء الشاشة
        </span>
        <span style={{ background: 'var(--badge-petrol-bg)', color: 'var(--badge-petrol-fg)', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.85rem', fontWeight: 700 }}>
          🆓 مجاني — بدون متجر تطبيقات
        </span>
        <span style={{ background: 'var(--ok-bg)', color: 'var(--ok-fg)', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.85rem', fontWeight: 700 }}>
          ✅ التخزين دون اتصال مفعّل — الصفحة الرئيسية والصوت والملفات تُفتح بدون إنترنت، أما بيانات الرحلات
          والتجارب فتتحدّث وتحتاج اتصالًا
        </span>
      </div>
      <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => void install()}
          disabled={installed}
          style={{
            background: installed ? 'var(--surface-muted)' : 'var(--brand-saffron)',
            color: installed ? 'var(--text-muted)' : '#20302e',
            border: 'none',
            borderRadius: '0.7rem',
            padding: '0.65rem 1.3rem',
            fontWeight: 800,
            fontSize: '1rem',
            cursor: installed ? 'default' : 'pointer',
          }}
        >
          {installed ? '✅ التطبيق مثبّت على جهازك' : '⬇️ ثبّت التطبيق'}
        </button>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          حالة التثبيت:{' '}
          <b>
            {installed
              ? 'مثبّت ✓ — يفتح الآن كتطبيق مستقل من شاشتك الرئيسية.'
              : deferred
                ? 'جاهز للتثبيت الآن — اضغط الزر الذهبي وسيظهر طلب التثبيت فورًا.'
                : 'غير مثبّت بعد — اتبع خطوات جهازك بالأسفل.'}
          </b>
        </span>
      </div>
      {msg && <p style={{ color: 'var(--accent-strong)', fontWeight: 700, marginTop: '0.6rem' }}>{msg}</p>}
      <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', marginTop: '0.8rem' }}>
        <div style={stepBox(flash === 'android' || platform === 'android')}>
          <h3 style={{ margin: '0 0 0.4rem', fontSize: '1rem' }}>
            🤖 أندرويد — متصفح Chrome{' '}
            {platform === 'android' && (
              <span style={{ background: 'var(--brand-saffron)', color: '#20302e', borderRadius: '999px', padding: '0.05rem 0.5rem', fontSize: '0.75rem' }}>
                جهازك
              </span>
            )}
          </h3>
          <ol style={{ margin: 0, paddingInlineStart: '1.2rem', lineHeight: 1.8 }}>
            <li>افتح Sfraa في متصفح <b>Chrome</b> على موبايلك.</li>
            <li>اضغط زر <b>«ثبّت التطبيق»</b> الذهبي فوق — أو من قائمة <b>⋮</b> اختر <b>«تثبيت التطبيق»</b>.</li>
            <li>أكّد بـ <b>«تثبيت»</b> — هتلاقي أيقونة الكرة الذهبية على شاشتك الرئيسية.</li>
          </ol>
        </div>
        <div style={stepBox(flash === 'ios' || platform === 'ios')}>
          <h3 style={{ margin: '0 0 0.4rem', fontSize: '1rem' }}>
            🍎 آيفون — متصفح Safari{' '}
            {platform === 'ios' && (
              <span style={{ background: 'var(--brand-saffron)', color: '#20302e', borderRadius: '999px', padding: '0.05rem 0.5rem', fontSize: '0.75rem' }}>
                جهازك
              </span>
            )}
          </h3>
          <ol style={{ margin: 0, paddingInlineStart: '1.2rem', lineHeight: 1.8 }}>
            <li>افتح Sfraa في متصفح <b>Safari</b> على آيفونك.</li>
            <li>اضغط زر <b>المشاركة</b> (مربع يخرج منه سهم لفوق) أسفل الشاشة.</li>
            <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>«إضافة»</b> — وهيفتح Sfraa كتطبيق كامل.</li>
          </ol>
        </div>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.7rem' }}>
        على الكمبيوتر: افتح Sfraa في Chrome أو Edge واضغط أيقونة التثبيت في شريط العنوان أو زر «ثبّت التطبيق»
        فوق. ملاحظة: حتى بعد التثبيت لن يعمل التطبيق دون اتصال، لأن هذا الإصدار لا يحتوي على Service Worker بعد.
      </p>
    </section>
  );
}
