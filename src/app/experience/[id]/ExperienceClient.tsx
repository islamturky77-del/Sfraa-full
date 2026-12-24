'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell } from '@/components/ui';
import { GiftButton } from '@/components/GiftModal';
import { MONEY_FEATURES } from '@/lib/features';
import { ReportButton, BlockButton } from '@/components/ReportBlock';
import { ShareButtons } from '@/components/ShareButtons';
import { experienceCoverFor } from '@/lib/images';
import { COUNTRY_BY_CODE } from '@/data/countries';
import { recordTaskEvent } from '@/lib/taskEvents';
import { experiencePlans, type ExperiencePlan } from '@/lib/experiencePlans';
import s from './experience.module.css';

type Comment = { id: string; parent_id: string | null; body: string; created_at: string; author: { name: string; username: string } | null };

/* Authored inline SVG icons (1.8px stroke, round caps — DESIGN.md).
   No emoji as interface icons anywhere on this page. */
const ICON_PATHS: Record<string, ReactNode> = {
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />,
  eye: (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>),
  heart: <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />,
  bookmark: <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />,
  pin: (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  clock: (<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>),
  card: (<><rect x="1" y="4" width="22" height="16" rx="2" /><path d="M1 10h22" /></>),
  bulb: <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z" />,
  sun: (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>),
  alert: (<><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></>),
  trash: (<><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>),
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  map: (<><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z" /><path d="M8 2v16M16 6v16" /></>),
  compass: (<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" /></>),
  send: (<><path d="M22 2 11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></>),
  home: (<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>),
  coffee: (<><path d="M18 8h1a4 4 0 0 1 0 8h-1" /><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" /></>),
  nav: <polygon points="3 11 22 2 13 21 11 13 3 11" />,
  ticket: (<><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z" /><path d="M13 5v2M13 11v2M13 17v2" /></>),
  leaf: (<><path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 12-10 1 8-1 14-5 17z" /><path d="M4 21c4-6 8-9 12-11" /></>),
  crown: <path d="M3 18h18M4 18l-1-9 5 4 4-7 4 7 5-4-1 9z" />,
  swap: (<><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></>),
  spark: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />,
  info: (<><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></>),
  reply: (<><polyline points="9 17 4 12 9 7" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" /></>),
  chevron: <polyline points="15 18 9 12 15 6" />,
  refresh: (<><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></>),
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
      className={s.icon}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/* Brand route mark (dashed س path + destination dot) for empty/error states. */
function RouteMark({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="15" fill="var(--brand-petrol, #14575a)" />
      <circle cx="32" cy="32" r="19" fill="none" stroke="#fbf6ec" strokeWidth="3.2"/><circle cx="32" cy="32" r="11.5" fill="none" stroke="#a8c3a5" strokeWidth="2"/><path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#fbf6ec" strokeWidth="3" strokeLinecap="round"/><path d="M20 43c6-9 10-3 15-9 3-4 6-6 10-6" fill="none" stroke="#f0b27a" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 6"/><circle cx="32" cy="32" r="3" fill="#fbf6ec"/><path d="M45 18c3.8 0 6 2.4 6 5.2 0 4-6 8.8-6 8.8s-6-4.8-6-8.8C39 20.4 41.2 18 45 18z" fill="#f0b27a"/><circle cx="45" cy="23.2" r="2.2" fill="#14575a"/>
    </svg>
  );
}

const REGION_AR: Record<string, string> = {
  Asia: 'آسيا',
  Africa: 'أفريقيا',
  Europe: 'أوروبا',
  'North America': 'أمريكا الشمالية',
  'South America': 'أمريكا الجنوبية',
  Oceania: 'أوقيانوسيا',
  Antarctica: 'القارة القطبية الجنوبية',
};

// Client UI for /experience/[id]. The route's page.tsx is a thin server
// wrapper that only provides generateMetadata (rich sharing) and renders
// this component; all data fetching/interaction stays here as before.
// Brand wave B: travel-magazine article — large warm hero, sticky summary
// bar, readable measure, country mini-map, receipt-style plans.
export default function ExperienceClient() {
  const params = useParams();
  const id = String(params.id ?? '');
  const [data, setData] = useState<{
    experience: { id: string; title: string; body: string; country_code: string; city: string | null; tip: string | null; best_time: string | null; avoid: string | null; trip_type: string | null; season: string | null; days: number | null; economy_total: number | null; luxury_total: number | null; economy_plan: unknown; luxury_plan: unknown; rating_avg: number; rating_count: number; views_count: number; likes_count: number; cover_image_url: string | null; images?: string[] | null; published_at?: string | null; users: { id: string; name: string; username: string; avatar_url?: string | null; nationality: string | null; bio: string | null } | null };
    comments: Comment[];
    viewer: { liked: boolean; saved: boolean; myRating: number | null; followingAuthor: boolean };
    viewEarningsNote: string;
  } | null>(null);
  const [ad, setAd] = useState<{ title?: string; body?: string; link_url?: string; image_url?: string; traveler_id?: string; price_cents?: number } | null>(null);
  const [err, setErr] = useState('');
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [myRating, setMyRating] = useState(5);
  // Round 4 (Worker G) — plan compare switch, ported from the preview
  // (planBar/setPlan/S.plan + trackSection): default 'compare', like the
  // preview. Shows one plan or both side-by-side. Gift button + ad box above
  // are untouched.
  const [planView, setPlanView] = useState<'compare' | 'eco' | 'lux'>('compare');

  const load = () => {
    fetch(`/api/experiences/${id}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) { setData(d); setErr(''); if (d.viewer?.myRating) setMyRating(d.viewer.myRating); } else setErr(d.error ?? 'تعذر تحميل التجربة'); })
      .catch(() => setErr('تعذر الاتصال بالخادم'));
    fetch(`/api/experiences/${id}/ad`)
      .then((r) => r.json())
      .then((d) => { if (d.ok && d.ad) setAd(d.ad); })
      .catch(() => undefined);
  };
  useEffect(load, [id]);

  // «قطة سفرة» browse task: counts only after really reading the
  // experience — 8 seconds on the page or a meaningful scroll.
  const browsed = Boolean(data);
  useEffect(() => {
    if (!browsed) return;
    let done = false;
    const mark = () => {
      if (done) return;
      done = true;
      recordTaskEvent('browse');
    };
    const timer = setTimeout(mark, 8000);
    const onScroll = () => { if (window.scrollY > 350) mark(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [browsed, id]);

  const post = async (path: string, body?: Record<string, unknown>) => {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json();
    if (!d.ok) setErr(d.error ?? 'حدث خطأ');
    return d;
  };
  const toggleLike = async () => {
    const d = await post(`/api/experiences/${id}/like`);
    if (d.ok) {
      if (d.liked) recordTaskEvent('like');
      load();
    }
  };
  const toggleSave = async () => { const d = await post(`/api/experiences/${id}/save`); if (d.ok) load(); };
  const submitRating = async () => { const d = await post(`/api/experiences/${id}/rate`, { rating: myRating }); if (d.ok) load(); };
  const submitComment = async () => {
    if (!comment.trim()) return;
    const d = await post(`/api/experiences/${id}/comment`, { body: comment, parentCommentId: replyTo });
    if (d.ok) { recordTaskEvent('comment'); setComment(''); setReplyTo(null); load(); }
  };

  if (err && !data) return (
    <Shell>
      <div className={s.stateCard} role="alert">
        <RouteMark />
        <h1 className={s.stateTitle}>التجربة دي مش واصلة</h1>
        <p className={s.stateText}>{err}</p>
        <p className={s.stateText}>ممكن تكون اتحذفت، أو الاتصال قطع في الطريق. جرّب تاني، أو كمّل من تجارب تانية حقيقية.</p>
        <div className={s.stateActions}>
          <button type="button" className="btn" onClick={() => { setErr(''); load(); }}>
            <Icon name="refresh" /> حاول مرة أخرى
          </button>
          <Link href="/search" className="btn btn-ghost"><Icon name="compass" /> تصفح التجارب</Link>
          <Link href="/map" className="btn btn-ghost"><Icon name="map" /> خريطة التجارب</Link>
        </div>
      </div>
    </Shell>
  );
  if (!data) return (
    <Shell>
      <div className={s.page} aria-busy="true" aria-label="جارٍ تحميل التجربة…">
        <div className={`${s.skelHero} ${s.skelPulse}`}>
          <div className={s.skelKicker} />
          <div className={s.skelTitle} />
          <div className={s.skelTitleShort} />
          <div className={s.skelChips}><span /><span /><span /></div>
        </div>
        <div className={`${s.skelBar} ${s.skelPulse}`} />
        <div className={`${s.skelLine} ${s.skelPulse}`} style={{ width: '55%' }} />
        <div className={`${s.skelLine} ${s.skelPulse}`} style={{ width: '85%' }} />
        <div className={`${s.skelLine} ${s.skelPulse}`} style={{ width: '70%' }} />
        <div className={s.skelPlans}>
          <div className={`${s.skelCard} ${s.skelPulse}`} />
          <div className={`${s.skelCard} ${s.skelPulse}`} />
        </div>
        <p className="muted">جارٍ تحميل التجربة…</p>
      </div>
    </Shell>
  );

  const e = data.experience;
  const cover = experienceCoverFor(e.id, e.country_code, e.cover_image_url);
  const country = COUNTRY_BY_CODE[e.country_code];
  const countryName = country?.name_ar ?? e.country_code;
  const regionAr = country ? (REGION_AR[country.region] ?? country.region) : null;
  const gallery = (e.images ?? []).filter((src) => typeof src === 'string' && src && src !== cover);
  const hasRating = Number(e.rating_count) > 0;
  const ratingText = hasRating ? Number(e.rating_avg).toFixed(1) : null;
  const published = e.published_at ? new Date(e.published_at) : null;
  const publishedText = published && !Number.isNaN(published.getTime())
    ? published.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;
  const readingMins = Math.max(1, Math.ceil(e.body.trim().split(/\s+/).filter(Boolean).length / 180));
  const paragraphs = e.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const costRange = e.economy_total !== null && e.luxury_total !== null
    ? `$${e.economy_total} – $${e.luxury_total}`
    : e.economy_total !== null
      ? `من $${e.economy_total}`
      : e.luxury_total !== null
        ? `$${e.luxury_total}`
        : null;
  // Mini-map pin: the experience row carries no coordinates, so the pin is
  // the country's centroid from src/data/countries.ts (labelled as such).
  const pinX = country ? Math.min(192, Math.max(8, ((country.lng + 180) / 360) * 200)) : 100;
  const pinY = country ? Math.min(102, Math.max(8, ((90 - country.lat) / 180) * 110)) : 55;

  // أولوية البيانات: خطة قاعدة البيانات إن احتوت مصفوفة أيام، وإلا الخطة
  // التقديرية الاحتياطية من experiencePlans.ts (موسومة بوضوح)، وإلا رسالة الفراغ.
  const renderPlan = (plan: unknown, fallback: ExperiencePlan | undefined, label: string, icon: string, total: number | null, lux: boolean) => {
    const db = (plan as { days?: { day: number; title: string; places: string[]; notes?: string }[]; costs?: { flights: number; hotels: number; food: number; transport: number; places: number; total: number }; stay?: { ar: string; en: string }; move?: { ar: string; en: string }; perks?: { ar: string; en: string } } | null);
    const dbDays = db?.days ?? [];
    const isFallback = dbDays.length === 0 && !!fallback;
    const days = dbDays.length > 0 ? dbDays : (fallback?.days ?? []);
    const costs = db?.costs ?? fallback?.costs;
    // Original preview per-tier details (stay/move/perks) — rendered when the
    // DB plan carries them; the page ignores any other unknown plan keys.
    const stay = db?.stay?.ar ?? null;
    const move = db?.move?.ar ?? null;
    const perks = db?.perks?.ar ?? null;
    const costItems: [string, string, number][] = costs ? [
      ['send', 'طيران', costs.flights],
      ['home', 'فنادق', costs.hotels],
      ['coffee', 'طعام', costs.food],
      ['nav', 'مواصلات', costs.transport],
      ['ticket', 'أماكن', costs.places],
    ] : [];
    return (
      <div className={`${s.planCard} ${lux ? s.planLux : ''}`}>
        <div className={s.planHead}>
          <h3><Icon name={icon} size={20} /> {label}</h3>
          {total !== null && <span className={`${s.total} ${lux ? '' : s.totalEco}`}>الإجمالي ${total}</span>}
        </div>
        {costItems.length > 0 && (
          <dl className={s.receipt}>
            {costItems.map(([iconName, name, v]) => (
              <div key={name} className={s.receiptRow}>
                <dt><Icon name={iconName} size={16} /> {name}</dt>
                <dd>${v}</dd>
              </div>
            ))}
            {total !== null && (
              <div className={`${s.receiptRow} ${s.receiptTotal}`}>
                <dt>الإجمالي</dt>
                <dd>${total}</dd>
              </div>
            )}
          </dl>
        )}
        {(stay || move || perks) && (
          <div className={s.planDetails}>
            {stay && <p><Icon name="home" size={16} /> <b>الإقامة:</b> {stay}</p>}
            {move && <p><Icon name="nav" size={16} /> <b>التنقل:</b> {move}</p>}
            {perks && <p><Icon name="spark" size={16} /> <b>مميزات:</b> {perks}</p>}
          </div>
        )}
        {isFallback && (
          <p className={s.estNote}>
            <Icon name="info" size={16} /> خطة تقديرية مقترحة من فريق Sfraa بناءً على وصف التجربة — وليست خطة الكاتب الأصلية.
          </p>
        )}
        {days.length > 0 ? (
          <ol className={s.timeline}>
            {days.map((d) => (
              <li key={d.day} className={s.day}>
                <span className={s.dayDot} aria-hidden="true">{d.day}</span>
                <div>
                  <b>اليوم {d.day}: {d.title}</b>
                  <p className="muted">{(d.places ?? []).join(' · ')}{d.notes ? ` — ${d.notes}` : ''}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className={s.emptyMini}>
            <Icon name="map" size={22} />
            <p>لا توجد خطة يومية مسجلة لهذه الفئة.</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <Shell>
      <article className={s.page}>
        {/* ---- Magazine hero: large warm photo, kicker, display title ---- */}
        <header className={s.hero}>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={e.title} className={`${s.heroImg} img-warm`} />
          ) : (
            <div className={`${s.heroImg} ${s.heroFallback} media-fallback`} aria-hidden="true" />
          )}
          <div className={s.heroOverlay}>
            <p className={s.kicker}>
              <Link href={`/country/${e.country_code}`} className={s.kickerLink}>
                <Icon name="pin" size={15} /> {countryName}
                {e.city ? ` · ${e.city}` : ''}
                {regionAr ? ` · ${regionAr}` : ''}
              </Link>
            </p>
            <h1>{e.title}</h1>
            <p className={s.byline}>
              {e.users && (
                <>
                  بقلم{' '}
                  <Link href={`/profile/${encodeURIComponent(e.users.id)}`} className={s.bylineAuthor}>{e.users.name}</Link>
                  {e.users.nationality ? ` · ${e.users.nationality}` : ''}
                  {' · '}
                </>
              )}
              {publishedText && <>{publishedText} · </>}
              <Icon name="clock" size={15} /> قراءة {readingMins} {readingMins === 1 ? 'دقيقة' : 'دقائق'}
            </p>
            <div className={s.chips}>
              {ratingText ? (
                <span className={`${s.chip} ${s.chipGold}`}><Icon name="star" size={15} filled /> {ratingText} ({e.rating_count} تقييم)</span>
              ) : (
                <span className={s.chip}><Icon name="star" size={15} /> لا تقييم بعد</span>
              )}
              <span className={s.chip}><Icon name="eye" size={15} /> {Number(e.views_count).toLocaleString('en-US')} مشاهدة</span>
              <span className={s.chip}><Icon name="heart" size={15} /> {e.likes_count} إعجاب</span>
              {e.days ? <span className={s.chip}><Icon name="calendar" size={15} /> {e.days} أيام</span> : null}
              {e.trip_type ? <span className={s.chip}><Icon name="compass" size={15} /> {e.trip_type}</span> : null}
              {e.season ? <span className={s.chip}><Icon name="sun" size={15} /> {e.season}</span> : null}
            </div>
          </div>
        </header>

        {/* ---- Sticky summary bar: cost / time / rating at a glance ---- */}
        <div className={s.summaryBar} aria-label="ملخص التجربة">
          <div className={s.summaryItems}>
            {costRange && (
              <span className={s.summaryItem}>
                <Icon name="card" size={17} />
                <span><small>التكلفة</small><b dir="ltr">{costRange}</b></span>
              </span>
            )}
            {e.days ? (
              <span className={s.summaryItem}>
                <Icon name="calendar" size={17} />
                <span><small>المدة</small><b>{e.days} أيام</b></span>
              </span>
            ) : null}
            {e.best_time && (
              <span className={`${s.summaryItem} ${s.summaryWide}`}>
                <Icon name="sun" size={17} />
                <span><small>أفضل وقت</small><b>{e.best_time}</b></span>
              </span>
            )}
            <span className={s.summaryItem}>
              <Icon name="star" size={17} filled={hasRating} />
              <span>
                <small>التقييم</small>
                <b>{ratingText ? `${ratingText} (${e.rating_count})` : 'لا تقييم بعد'}</b>
              </span>
            </span>
            {e.tip && (
              <a href="#tips" className={`${s.summaryItem} ${s.summaryLink}`}>
                <Icon name="bulb" size={17} />
                <span><small>نصيحة الكاتب</small><b>اقرأها</b></span>
              </a>
            )}
          </div>
          <a href="#plans" className={s.summaryCta}>الخطط والأسعار <Icon name="chevron" size={16} /></a>
        </div>

        <div className={s.layout}>
          <div className={s.articleCol}>
            {gallery.length > 0 && (
              <div className={s.gallery} aria-label="صور من التجربة">
                {gallery.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={`${src}-${i}`} src={src} alt={`${e.title} — صورة ${i + 1}`} className={`${s.galleryImg} img-warm`} loading="lazy" />
                ))}
              </div>
            )}

            <div className={s.body}>
              {paragraphs.length > 0
                ? paragraphs.map((p, i) => (
                    <p key={i} className={i === 0 ? s.lede : undefined}>{p}</p>
                  ))
                : <p className={s.lede}>{e.body}</p>}
            </div>

            {(e.city || e.tip || e.best_time || e.avoid) && (
              <section id="tips" className={s.tips} aria-label="نصائح من التجربة">
                {e.tip && (
                  <div className={`${s.tipCard} ${s.tipGold}`}>
                    <h3><Icon name="bulb" size={19} /> نصيحة ذهبية</h3>
                    <p>{e.tip}</p>
                  </div>
                )}
                {e.best_time && (
                  <div className={s.tipCard}>
                    <h3><Icon name="sun" size={19} /> أفضل وقت للزيارة</h3>
                    <p>{e.best_time}</p>
                  </div>
                )}
                {e.avoid && (
                  <div className={`${s.tipCard} ${s.tipClay}`}>
                    <h3><Icon name="alert" size={19} /> خطأ يجب تجنبه</h3>
                    <p>{e.avoid}</p>
                  </div>
                )}
                {e.city && (
                  <div className={s.tipCard}>
                    <h3><Icon name="pin" size={19} /> أين حدثت؟</h3>
                    <p>
                      {e.city}،{' '}
                      <Link href={`/country/${e.country_code}`}>{countryName}</Link>
                      {' — '}
                      <Link href="/map">شوفها على الخريطة</Link>
                    </p>
                  </div>
                )}
              </section>
            )}

            {MONEY_FEATURES && <p className="muted">{data.viewEarningsNote}</p>}

            <div className={s.actions}>
              <button type="button" className="btn" onClick={toggleLike} aria-pressed={data.viewer.liked}>
                <Icon name="heart" filled={data.viewer.liked} /> {data.viewer.liked ? 'أعجبتك' : 'أعجبني'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={toggleSave} aria-pressed={data.viewer.saved}>
                <Icon name="bookmark" filled={data.viewer.saved} /> {data.viewer.saved ? 'محفوظة' : 'احفظها'}
              </button>
              <label className={s.rateLabel}>
                <span className={s.srOnly}>تقييمك للتجربة</span>
                <select value={myRating} onChange={(ev) => setMyRating(Number(ev.target.value))} className={s.rateSelect} aria-label="تقييمك للتجربة">
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} نجوم</option>)}
                </select>
              </label>
              <button type="button" className="btn btn-gold" onClick={submitRating}>
                <Icon name="star" /> قيّم التجربة
              </button>
              <ShareButtons title={e.title} text={`تجربة سفر على سفرة: ${e.title}`} />
              <ReportButton targetType="experience" targetId={id} />
              {e.users && <BlockButton userId={e.users.id} userName={e.users.name} />}
              <button type="button" className="btn btn-ghost" onClick={async () => { if (!window.confirm('حذف تجربتك نهائيًا؟')) return; const r = await fetch(`/api/experiences/${id}`, { method: 'DELETE' }); const d = await r.json().catch(() => ({})); if (d.ok) window.location.href = '/'; else setErr(d.error || 'تعذّر الحذف (تقدر تحذف تجاربك بس)'); }}>
                <Icon name="trash" /> حذف تجربتي
              </button>
              {e.users && MONEY_FEATURES && (<GiftButton recipient={{ id: e.users.id, name: e.users.name }} label="أرسل هدية دعم" className="btn btn-gold" />)}
            </div>
            {err && (
              <div className={s.inlineError} role="alert">
                <Icon name="alert" size={18} /> <span>{err}</span>
              </div>
            )}
            {MONEY_FEATURES && ad && (
              <div className={s.adCard}>
                <span className="badge">إعلان ممول</span>
                <h3>{ad.title ?? 'إعلان'}</h3>
                {ad.body && <p className="muted">{ad.body}</p>}
                {ad.link_url && <a href={ad.link_url} target="_blank" rel="noreferrer" className="btn">اعرف المزيد</a>}
                {/* Round 4 (Worker D) — ad split, shown only when this ad belongs to
                    this experience's author (the preview's rule: the ad runs only in
                    its traveler's experiences). The gift button above is untouched. */}
                {e.users && ad.traveler_id === e.users.id && typeof ad.price_cents === 'number' && (
                  <p className="muted">
                    يظهر هذا الإعلان في تجارب {e.users.name} فقط — من سعر الحملة ${Math.round(ad.price_cents / 100)} يذهب $
                    {Math.round((ad.price_cents / 100) * 0.6)} (60%) إلى {e.users.name} و$
                    {Math.round((ad.price_cents / 100) * 0.4)} (40%) إلى إدارة sfraa.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ---- Sidebar: location context + author ---- */}
          <aside className={s.aside}>
            <section className={s.sideCard} aria-label="موقع التجربة">
              <h2 className={s.sideTitle}><Icon name="map" size={19} /> أين هذه التجربة؟</h2>
              <svg viewBox="0 0 200 110" className={s.miniMap} role="img" aria-label={`خريطة مصغرة: ${countryName}`}>
                <defs>
                  <pattern id="exp-map-dots" width="10" height="10" patternUnits="userSpaceOnUse">
                    <circle cx="1.5" cy="1.5" r="1.5" className={s.mapDot} />
                  </pattern>
                </defs>
                <rect width="200" height="110" fill="url(#exp-map-dots)" />
                {[55, 100, 145].map((x) => (
                  <line key={`v${x}`} x1={x} y1="0" x2={x} y2="110" className={s.mapLine} />
                ))}
                {[28, 55, 83].map((y) => (
                  <line key={`h${y}`} x1="0" y1={y} x2="200" y2={y} className={s.mapLine} />
                ))}
                <circle cx={pinX} cy={pinY} r="11" className={s.mapPulse} />
                <circle cx={pinX} cy={pinY} r="5" className={s.mapPin} />
                <circle cx={pinX} cy={pinY} r="2" className={s.mapPinCore} />
              </svg>
              <p className={s.sideText}>
                <b>{e.city ? `${e.city}، ` : ''}{countryName}</b>
                {regionAr ? ` · ${regionAr}` : ''}
                <span className={s.sideNote}>الدبوس على موقع الدولة — التجربة نفسها بدون إحداثيات مدينة.</span>
              </p>
              <div className={s.sideLinks}>
                <Link href={`/country/${e.country_code}`} className="btn btn-ghost">
                  <Icon name="pin" /> تجارب {countryName}
                </Link>
                <Link href="/map" className="btn btn-ghost">
                  <Icon name="map" /> الخريطة الكاملة
                </Link>
              </div>
            </section>

            {e.users && (
              <section className={s.sideCard} aria-label="عن الكاتب">
                <h2 className={s.sideTitle}><Icon name="compass" size={19} /> صاحب الحكاية</h2>
                <div className={s.author}>
                  {e.users.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.users.avatar_url} alt="" className={s.avatarImg} />
                  ) : (
                    <span className={s.avatar}>{e.users.name.charAt(0)}</span>
                  )}
                  <div className={s.authorText}>
                    <Link href={`/profile/${encodeURIComponent(e.users.id)}`} className={s.authorName}>{e.users.name}</Link>
                    <div className={s.authorMeta}>
                      <span dir="ltr">@{e.users.username}</span>
                      {e.users.nationality ? ` · ${e.users.nationality}` : ''}
                    </div>
                  </div>
                </div>
                {e.users.bio && <p className={s.authorBio}>{e.users.bio}</p>}
                <Link href={`/profile/${encodeURIComponent(e.users.id)}`} className={s.authorLink}>
                  كل تجارب {e.users.name} <Icon name="chevron" size={15} />
                </Link>
              </section>
            )}
          </aside>
        </div>

        {/* ---- Plans: receipt-style price tables + day timeline ---- */}
        <section id="plans" className={s.plansSection}>
          <h2 className={s.secTitle}><Icon name="swap" size={22} /> نظامان في هذا التقرير: اقتصادي وفاخر</h2>
          <p className="muted">نفس الرحلة ونفس الأيام — نظامان كاملان بالأسعار، قارن بينهما أو اعرض كل واحد لوحده:</p>
          <div className={s.planToggle} role="group" aria-label="خطة التقرير">
            <button
              type="button"
              className={planView === 'compare' ? 'btn btn-gold' : 'btn btn-ghost'}
              onClick={() => setPlanView('compare')}
              aria-pressed={planView === 'compare'}
            >
              <Icon name="swap" /> المقارنة
            </button>
            <button
              type="button"
              className={planView === 'eco' ? 'btn btn-gold' : 'btn btn-ghost'}
              onClick={() => setPlanView('eco')}
              aria-pressed={planView === 'eco'}
            >
              <Icon name="leaf" /> اقتصادي{e.economy_total !== null ? ` $${e.economy_total}` : ''}
            </button>
            <button
              type="button"
              className={planView === 'lux' ? 'btn btn-gold' : 'btn btn-ghost'}
              onClick={() => setPlanView('lux')}
              aria-pressed={planView === 'lux'}
            >
              <Icon name="crown" /> فاخر{e.luxury_total !== null ? ` $${e.luxury_total}` : ''}
            </button>
          </div>
          <div className={s.plans} style={planView === 'compare' ? undefined : { gridTemplateColumns: '1fr' }}>
            {planView !== 'lux' && renderPlan(e.economy_plan, experiencePlans[e.id]?.economy, 'الخطة الاقتصادية', 'leaf', e.economy_total, false)}
            {planView !== 'eco' && renderPlan(e.luxury_plan, experiencePlans[e.id]?.luxury, 'الخطة الفاخرة', 'crown', e.luxury_total, true)}
          </div>
          {e.economy_total !== null && e.luxury_total !== null && (
            <p className={s.planDiff}>
              <Icon name="swap" size={16} /> الفرق بين النظامين: <b>${e.luxury_total - e.economy_total}</b> — الفاخر يضيف إقامة أعلى، تنقّلًا خاصًا
              وتجارب حصرية، بينما الاقتصادي يحافظ على نفس المعالم بأذكى تكلفة.
            </p>
          )}
        </section>

        {/* ---- Comments ---- */}
        <section id="comments" className={s.commentsSection}>
          <h2 className={s.secTitle}><Icon name="message" size={22} /> التعليقات ({data.comments.length})</h2>
          <div className={s.composer}>
            <label htmlFor="exp-comment">{replyTo ? 'ردك على التعليق' : 'شارك رأيك في هذه التجربة'}</label>
            <textarea id="exp-comment" value={comment} onChange={(ev) => setComment(ev.target.value)} rows={3} placeholder={replyTo ? 'اكتب رداً…' : 'شارك رأيك في هذه التجربة…'} />
            {replyTo && (
              <p className={s.replying}>
                ترد على تعليق —{' '}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplyTo(null)}>إلغاء الرد</button>
              </p>
            )}
            <p className={s.composerActions}>
              <button type="button" className="btn" onClick={submitComment}>
                <Icon name="send" /> أرسل التعليق
              </button>
            </p>
          </div>
          {data.comments.filter((c) => !c.parent_id).map((c) => (
            <div key={c.id} className={s.commentCard}>
              <div className={s.commentHead}>
                <span className={s.commentAvatar} aria-hidden="true">{(c.author?.name ?? 'م').charAt(0)}</span>
                <b>{c.author?.name ?? 'مسافر'}</b>
                <span className="muted">{new Date(c.created_at).toLocaleDateString('ar-EG')}</span>
                <ReportButton targetType="comment" targetId={c.id} />
              </div>
              <p className={s.commentBody}>{c.body}</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplyTo(c.id)}>
                <Icon name="reply" size={16} /> رد
              </button>
              {data.comments.filter((r) => r.parent_id === c.id).map((r) => (
                <div key={r.id} className={s.reply}>
                  <div className={s.commentHead}>
                    <span className={s.commentAvatar} aria-hidden="true">{(r.author?.name ?? 'م').charAt(0)}</span>
                    <b>{r.author?.name ?? 'مسافر'}</b>
                    <span className="muted">{new Date(r.created_at).toLocaleDateString('ar-EG')}</span>
                  </div>
                  <p className={s.commentBody}>{r.body}</p>
                </div>
              ))}
            </div>
          ))}
          {data.comments.length === 0 && (
            <div className={s.stateCard} role="status">
              <span className={s.stateIcon}><Icon name="message" size={30} /></span>
              <h3 className={s.stateTitle}>لا توجد تعليقات بعد</h3>
              <p className={s.stateText}>كن أول من يشارك رأيه في هذه التجربة — سؤال عن الأسعار، أو تجربة مشابهة عشتها بنفسك.</p>
            </div>
          )}
        </section>
      </article>
    </Shell>
  );
}
