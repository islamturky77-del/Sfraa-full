'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { BrandEmptyState, BrandLoadingState } from '@/components/BrandStates';
import CinemaSection from '@/components/CinemaSection';
import { coverFor, experienceCoverFor } from '@/lib/images';
import { placePhotoFor } from '@/lib/placePhotos';
import { countryFallbackImage } from '@/lib/countryFallbackImages';
import { appInitials } from '@/lib/countryApps';
import { detectStorePlatform, appStoreSearchUrl, googlePlaySearchUrl, openStoreExternal, type StorePlatform } from '@/lib/storeLinks';
import { PLACE_CATEGORIES, priceLabel } from '@/lib/placesData';
import { SAFETY_TIPS_AR } from '@/lib/emergencyData';
import { playPhrase, noSpeechMessage, deviceVoiceNote } from '@/lib/speak';
import { COUNTRY_BY_CODE } from '@/data/countries';
import { regionLabel } from '@/lib/travelFilters';
import styles from './country.module.css';
/* Authored inline SVG icons (1.8px stroke, round caps — DESIGN.md).
   Brand wave D: no emoji as interface icons on this page; emoji that
   arrive inside data payloads (place categories, transport modes, app
   groups) are intentionally not rendered — text labels carry them. */
const ICON_PATHS: Record<string, React.ReactNode> = {
  home: (<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>),
  map: (<><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z" /><path d="M8 2v16M16 6v16" /></>),
  bus: (<><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M3 11h18M7 21v-4M17 21v-4" /><circle cx="7.5" cy="14" r="0.5" /><circle cx="16.5" cy="14" r="0.5" /></>),
  phone: (<><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M12 18h.01" /></>),
  film: (<><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5" /></>),
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  alert: (<><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></>),
  compass: (<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" /></>),
  search: (<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></>),
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />,
  users: (<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>),
  globe: (<><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>),
  check: <polyline points="20 6 9 17 4 12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  eye: (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>),
  pin: (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  clock: (<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>),
  bulb: <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z" />,
  sun: (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>),
  speaker: (<><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" /></>),
  thumbs: <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />,
  call: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />,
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


type EmergencyGuide = {
  police: string; ambulance: string; fire: string;
  extraLabelAr?: string; extraLabelEn?: string; extraNumber?: string;
  noteAr?: string; noteEn?: string;
} | null;
type TransportGuide = {
  modes: { icon: string; nameAr: string; nameEn: string; priceAr: string; priceEn: string; payAr: string; payEn: string }[];
  warnAr: string; warnEn: string;
} | null;
// Enriched place shape served by GET /api/countries/[code]?section=places
// (same shape for seeded DB rows and the static curated fallback).
type PlaceCardData = {
  category: string; nameAr: string; nameEn: string; cityAr: string; cityEn: string;
  rating: number | null; price: number; descAr: string; descEn: string;
  tipAr: string; tipEn: string; hoursAr: string; hoursEn: string;
  durationAr: string; durationEn: string; bestAr: string; bestEn: string;
  reviewsK: number; real: boolean; mapsUrl: string;
};

type Exp = { id: string; title: string; trip_type: string | null; season: string | null; days: number | null; economy_total: number | null; luxury_total: number | null; rating_avg: number; views_count: number; cover_image_url?: string | null; users?: { name: string } | null };

type TabId = 'overview' | 'places' | 'transport' | 'apps' | 'cinema' | 'phrases' | 'emergency';
const TAB_IDS: TabId[] = ['overview', 'places', 'transport', 'apps', 'cinema', 'phrases', 'emergency'];
const TAB_HASH: Record<TabId, string> = {
  overview: 'overview', places: 'places', transport: 'transport',
  apps: 'apps', cinema: 'cinema', phrases: 'phrases', emergency: 'emergency',
};
const TAB_META: { id: TabId; icon: string; label: string }[] = [
  { id: 'overview', icon: 'home', label: 'نظرة عامة' },
  { id: 'places', icon: 'map', label: 'الأماكن المشهورة' },
  { id: 'transport', icon: 'bus', label: 'دليل المواصلات' },
  { id: 'apps', icon: 'phone', label: 'التطبيقات' },
  { id: 'cinema', icon: 'film', label: 'السينما دلوقتي' },
  { id: 'phrases', icon: 'message', label: 'العبارات' },
  { id: 'emergency', icon: 'alert', label: 'دليل الطوارئ' },
];

// Arabic-aware search normalisation: أ/إ/آ → ا, ة → ه, ى → ي, strip
// diacritics, and strip a leading "ال" from every word — so "الأهرامات",
// "اهرامات" and "أهرامات" all match "أهرامات الجيزة".
const normalizeAr = (s: string) =>
  s
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ً-ٰٟ]/g, '')
    .split(/\s+/)
    .map((w) => (w.startsWith('ال') && w.length > 3 ? w.slice(2) : w))
    .join(' ');


// Store button(s) for one app: the visitor's own store opens OUTSIDE Sfraa
// (store app / new tab) so Back returns here; unknown platform gets both.
function StoreButtons({ appName, platform }: { appName: string; platform: StorePlatform }) {
  const link = (url: string, label: string) => (
    <a
      className={`btn btn-gold ${styles.appOpen}`}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => { if (openStoreExternal(url)) e.preventDefault(); }}
    >{label}</a>
  );
  if (platform === 'ios') return link(appStoreSearchUrl(appName), 'App Store ↗');
  if (platform === 'android') return link(googlePlaySearchUrl(appName), 'Google Play ↗');
  return (
    <span className={styles.appOpenBoth}>
      {link(appStoreSearchUrl(appName), 'App Store ↗')}
      {link(googlePlaySearchUrl(appName), 'Google Play ↗')}
    </span>
  );
}

export default function CountryPage() {
  const params = useParams();
  const code = String(params.code ?? '').toUpperCase();
  const [data, setData] = useState<{ country: { name_ar: string; name_en: string; capital_ar: string | null; capital_en: string | null; currency: string | null; population: number | null; languages: string[]; region: string | null }; experiences: Exp[]; extras: { facts: Record<string, unknown>; apps: { name: string; purpose_ar: string; url: string }[]; appGroups?: { key: string; icon: string; label_ar: string; label_en: string; apps: { name: string; purpose_ar: string; purpose_en: string; color: string; local: boolean; url: string }[] }[]; appsCurated?: boolean; appsTotal?: number; emergency?: EmergencyGuide; transport?: TransportGuide }; following: boolean; followersCount: number } | null>(null);
  const [places, setPlaces] = useState<PlaceCardData[] | null>(null);
  const [placesNote, setPlacesNote] = useState('');
  const [placesGenerated, setPlacesGenerated] = useState(false);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [phrases, setPhrases] = useState<{ phrase: string; language: string | null; meaning_ar: string | null; votes: number; audio_url?: string | null }[]>([]);
  const [phrasesLoading, setPhrasesLoading] = useState(true);
  // Shown only when the device-voice fallback plays instead of the natural recording.
  const [voiceNote, setVoiceNote] = useState('');
  const [err, setErr] = useState('');
  const [tripType, setTripType] = useState('');
  const [budget, setBudget] = useState('');
  const [season, setSeason] = useState('');
  const [sort, setSort] = useState('latest');
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeCat, setPlaceCat] = useState('');
  const [placeSort, setPlaceSort] = useState<'rating' | 'name'>('rating');
  const [storePlatform, setStorePlatform] = useState<StorePlatform>('other');
  useEffect(() => { setStorePlatform(detectStorePlatform()); }, []);

  // ===== Tabs =====
  const [tab, setTab] = useState<TabId>('overview');
  const tabBarRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Deep-link / back-button support: read the hash on mount and on hashchange.
  // The initial hash is remembered so we can scroll to the tab bar once the
  // data has rendered (the bar does not exist while loading).
  const initialHashTabRef = useRef<TabId | null>(null);
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.replace(/^#/, '');
      const found = (Object.keys(TAB_HASH) as TabId[]).find((id) => TAB_HASH[id] === h);
      if (found) {
        setTab(found);
        // Back/forward navigation: bring the panel top into view.
        requestAnimationFrame(() => {
          tabBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    };
    const h = window.location.hash.replace(/^#/, '');
    const found = (Object.keys(TAB_HASH) as TabId[]).find((id) => TAB_HASH[id] === h);
    if (found) {
      initialHashTabRef.current = found;
      setTab(found);
    }
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  // Once the country data has rendered, a deep link must land at the top of
  // the active panel (just below the sticky tab bar) — not wherever the page
  // happened to be while content was still loading.
  useEffect(() => {
    if (!data) return;
    const target = initialHashTabRef.current;
    initialHashTabRef.current = null;
    if (!target) return;
    if (target === 'overview') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    // Instant: this is the landing position, not a user-initiated move.
    tabBarRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [data]);

  // Keep the active tab button visible inside the horizontally scrolling bar.
  // Horizontal-only: this must never scroll the page itself — a deep link
  // used to land mid-panel because the bar sits below the hero and
  // block:'nearest' dragged the whole page. It only runs while the button is
  // fully on screen (after the landing scroll above, or after a click), so
  // the vertical part can never move the page.
  useEffect(() => {
    const btn = tabBtnRefs.current[tab];
    if (!btn) return;
    const b = btn.getBoundingClientRect();
    if (b.top >= 0 && b.bottom <= window.innerHeight) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [tab, data]);

  const selectTab = (id: TabId) => {
    setTab(id);
    try {
      window.history.pushState(null, '', `#${TAB_HASH[id]}`);
    } catch {
      /* history unavailable — tab still switches */
    }
    // Bring the panel top into view (the sticky bar pins to the viewport top).
    tabBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const idx = TAB_IDS.indexOf(tab);
    let next: number | null = null;
    // RTL: ArrowLeft moves to the visually-next tab (next in DOM order).
    if (e.key === 'ArrowLeft') next = (idx + 1) % TAB_IDS.length;
    else if (e.key === 'ArrowRight') next = (idx - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TAB_IDS.length - 1;
    if (next !== null) {
      e.preventDefault();
      const id = TAB_IDS[next];
      selectTab(id);
      tabBtnRefs.current[id]?.focus();
    }
  };

  const load = () => {
    setPhrasesLoading(true);
    setImgFailed({});
    const qs = new URLSearchParams();
    if (tripType) qs.set('trip_type', tripType);
    if (budget) qs.set('budget', budget);
    if (season) qs.set('season', season);
    qs.set('sort', sort);
    fetch(`/api/countries/${code}?${qs}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setData(d); else setErr(d.error ?? 'تعذر تحميل الدولة'); })
      .catch(() => setErr('تعذر الاتصال بالخادم'));
    fetch(`/api/countries/${code}?section=places`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) { setPlaces(d.places); setPlacesNote(d.note ?? ''); setPlacesGenerated(Boolean(d.generated)); } })
      .catch(() => undefined);
    fetch(`/api/countries/${code}?section=phrases`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setPhrases(d.phrases ?? []); })
      .catch(() => undefined)
      .finally(() => setPhrasesLoading(false));
  };
  useEffect(load, [code, tripType, budget, season, sort]);

  const toggleFollow = async () => {
    const r = await fetch('/api/countries/follow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country_code: code }) });
    const d = await r.json();
    if (d.ok) setData((prev) => (prev ? { ...prev, following: d.following, followersCount: d.followers_count } : prev));
    else setErr(d.error ?? 'تعذر المتابعة — سجّل الدخول أولاً');
  };

  const placeCats = useMemo(
    () => Array.from(new Set((places ?? []).map((p) => p.category).filter(Boolean))),
    [places],
  );
  const visiblePlaces = useMemo(() => {
    const list = (places ?? []).filter((p) => {
      if (placeCat && p.category !== placeCat) return false;
      const q = normalizeAr(placeQuery.trim());
      if (q) {
        const hay = normalizeAr(`${p.nameAr} ${p.nameEn} ${p.cityAr} ${p.cityEn}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      placeSort === 'name'
        ? a.nameAr.localeCompare(b.nameAr, 'ar')
        : (b.rating ?? 0) - (a.rating ?? 0),
    );
  }, [places, placeCat, placeQuery, placeSort]);

  if (err && !data) {
    const known = COUNTRY_BY_CODE[code];
    return (
      <Shell>
        <section className={styles.hero}>
          <div className={styles.heroFallback} aria-hidden="true" />
          <div className={styles.heroOverlay} />
          <div className={styles.heroContent}>
            <span className={styles.heroCode}>{code}</span>
            <h1 className={styles.heroTitle}>{known ? known.name_ar : 'دولة غير معروفة'}</h1>
            <p className={styles.heroSub}>
              {known ? `${known.name_en} · ${regionLabel(known.region)}` : 'تأكد من رمز الدولة وحاول تاني'}
            </p>
          </div>
        </section>
        <ErrorBox msg={err} />
        <Card>
          <h3 className={styles.sectionTitle}><Icon name="compass" /> لسه مفيش محتوى منشور هنا</h3>
          <p className="muted">
            {known
              ? `صفحة ${known.name_ar} الكاملة (تجارب وأماكن ومواصلات وعبارات) لسه بتتجهز. في الوقت ده تقدر تخطط رحلة، أو تشوفها على الخريطة، أو تنشر أول تجربة عنها.`
              : 'الرمز ده مش في قائمة دول سفرة. اختر دولة من الخريطة أو البحث.'}
          </p>
          <p className={styles.fallbackActions}>
            {known && <Link href={`/planner?country=${code}`} className="btn btn-gold"><Icon name="compass" size={16} /> خطّط رحلة</Link>}
            <Link href={known ? `/map?country=${code}` : '/map'} className="btn btn-ghost"><Icon name="map" size={16} /> خريطة التجارب</Link>
            <Link href="/search" className="btn btn-ghost"><Icon name="search" size={16} /> ابحث عن دولة</Link>
            {known && <Link href="/publish" className="btn btn-ghost"><Icon name="plus" size={16} /> انشر أول تجربة</Link>}
          </p>
        </Card>
      </Shell>
    );
  }
  if (!data) return <Shell><BrandLoadingState label="جارٍ تحميل الدولة…" /></Shell>;
  const facts = data.extras?.facts ?? {};
  const heroImg = coverFor(code, null);
  const stats: { label: string; value: string }[] = [
    ...(data.country.capital_ar ? [{ label: 'العاصمة', value: data.country.capital_ar }] : []),
    ...(data.country.currency ? [{ label: 'العملة', value: data.country.currency }] : []),
    ...(data.country.population ? [{ label: 'السكان', value: Number(data.country.population).toLocaleString('en-US') }] : []),
    ...(data.country.region ? [{ label: 'المنطقة', value: regionLabel(data.country.region) }] : []),
    { label: 'متابع', value: String(data.followersCount) },
    { label: 'تجربة', value: String(data.experiences.length) },
  ];
  const appsCount =
    data.extras?.appsTotal ??
    (data.extras?.appGroups?.reduce((n, g) => n + g.apps.length, 0) || data.extras?.apps?.length || 0);
  const tabCounts: Partial<Record<TabId, number>> = {
    overview: data.experiences.length,
    ...(places ? { places: places.length } : {}),
    ...(appsCount > 0 ? { apps: appsCount } : {}),
    ...(!phrasesLoading ? { phrases: phrases.length } : {}),
  };
  return (
    <Shell>
      {/* ===== Hero ===== */}
      <section className={styles.hero}>
        {heroImg && !imgFailed['__hero'] ? (
          <img src={heroImg} alt={data.country.name_ar} className={`${styles.heroImg} img-warm`} onError={() => setImgFailed((f) => ({ ...f, __hero: true }))} />
        ) : (
          <div className={styles.heroFallback} aria-hidden="true" />
        )}
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroCode}>{code}</span>
          <h1 className={styles.heroTitle}>{data.country.name_ar}</h1>
          <p className={styles.heroSub}>{data.country.name_en}</p>
          <div className={styles.heroActions}>
            <button className={`btn btn-gold ${styles.followBtn}`} onClick={toggleFollow}>
              <Icon name={data.following ? 'check' : 'plus'} size={16} /> {data.following ? 'تتابع هذه الدولة' : 'تابع الدولة'}
            </button>
            <span className={styles.followers}><Icon name="users" size={16} /> {data.followersCount} متابع</span>
            <Link href={`/planner?country=${code}`} className={styles.heroLink}><Icon name="compass" size={15} /> خطّط رحلة</Link>
            <Link href={`/map?country=${code}`} className={styles.heroLink}><Icon name="map" size={15} /> على الخريطة</Link>
            <Link href={`/search?country=${code}&sort=top-rated`} className={styles.heroLink}><Icon name="star" size={15} filled /> الأعلى تقييمًا</Link>
          </div>
        </div>
      </section>

      {/* ===== Sticky tab bar ===== */}
      <div
        ref={tabBarRef}
        className={styles.tabBar}
        role="tablist"
        aria-label="أقسام الدولة"
        onKeyDown={onTabKeyDown}
      >
        {TAB_META.map((t) => (
          <button
            key={t.id}
            ref={(el) => { tabBtnRefs.current[t.id] = el; }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={`${styles.tabBtn} ${tab === t.id ? styles.tabActive : ''}`}
            onClick={() => selectTab(t.id)}
          >
            <Icon name={t.icon} size={17} />
            <span>{t.label}</span>
            {tabCounts[t.id] !== undefined ? (
              <span className={styles.tabCount}>{tabCounts[t.id]}</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* ===== Tab panels (only the active tab renders; data is fetched once) ===== */}
      <div
        key={tab}
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className={styles.tabPanel}
      >
        {tab === 'overview' && (
          <>
            {/* ===== Stat chips ===== */}
            <div className={styles.stats}>
              {stats.map((s) => (
                <div key={s.label} className={styles.stat}>
                  <span className={styles.statLabel}>{s.label}</span>
                  <b className={styles.statValue}>{s.value}</b>
                </div>
              ))}
            </div>
            <ErrorBox msg={err} />
            {(() => {
              const langs = Array.isArray(facts.languages) ? (facts.languages as string[]) : data.country.languages;
              const bits = [
                langs?.length ? `اللغات: ${langs.join('، ')}` : null,
                typeof facts.area_km2 === 'number' ? `المساحة: ${Number(facts.area_km2).toLocaleString('en-US')} كم²` : null,
                facts.calling_code ? `كود الاتصال: ${String(facts.calling_code)}` : null,
                data.country.currency ? `العملة: ${data.country.currency}` : null,
              ].filter(Boolean) as string[];
              return bits.length > 0 ? (
                <p className={styles.factsLine}>{bits.join(' · ')}</p>
              ) : null;
            })()}

            {/* ===== Experiences ===== */}
            <h2 className={styles.sectionTitle}><Icon name="compass" /> تجارب {data.country.name_ar}</h2>
            <div className={styles.filterBar}>
              <select value={tripType} onChange={(e) => setTripType(e.target.value)} aria-label="نوع الرحلة">
                <option value="">كل الأنواع</option>
                <option value="عائلي">عائلي</option><option value="ثقافي">ثقافي</option>
                <option value="شاطئ">شاطئ</option><option value="مدينة">مدينة</option>
                <option value="ثنائي">ثنائي</option><option value="شبابي">شبابي</option>
                <option value="أطفال">أطفال</option><option value="فردي">فردي</option>
              </select>
              <select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="الميزانية">
                <option value="">كل الميزانيات</option>
                <option value="اقتصادي">اقتصادي</option><option value="متوسط">متوسط</option><option value="فاخر">فاخر</option>
              </select>
              <select value={season} onChange={(e) => setSeason(e.target.value)} aria-label="الفصل">
                <option value="">كل الفصول</option>
                <option value="شتاء">شتاء</option><option value="ربيع">ربيع</option><option value="صيف">صيف</option><option value="خريف">خريف</option>
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="الترتيب">
                <option value="latest">الأحدث</option><option value="popular">الأكثر مشاهدة</option>
                <option value="top-rated">الأعلى تقييماً</option><option value="cheapest">الأرخص</option>
              </select>
            </div>
            <div className="grid">
              {data.experiences.map((e) => {
                const cover = experienceCoverFor(e.id, code, e.cover_image_url);
                return (
                  <article key={e.id} className={styles.expCard}>
                    <Link href={`/experience/${e.id}`} className={styles.expImgLink}>
                      {cover && !imgFailed[`exp:${e.id}`] ? (
                        <img src={cover} alt={e.title} className={`${styles.expImg} img-warm`} loading="lazy" onError={() => setImgFailed((f) => ({ ...f, [`exp:${e.id}`]: true }))} />
                      ) : (
                        <div className={styles.expImgFallback} aria-hidden="true" />
                      )}
                      {e.days ? <span className={styles.daysBadge}>{e.days} أيام</span> : null}
                      {e.trip_type ? <span className={styles.typeBadge}>{e.trip_type}</span> : null}
                    </Link>
                    <div className={styles.expBody}>
                      <Link href={`/experience/${e.id}`} className={styles.expTitle}>{e.title}</Link>
                      <p className={styles.expMeta}>
                        {e.users?.name ? `${e.users.name} · ` : ''}<span className={styles.metaIcon}><Icon name="star" size={14} filled /> {Number(e.rating_avg).toFixed(1)}</span> · <span className={styles.metaIcon}><Icon name="eye" size={14} /> {Number(e.views_count).toLocaleString('en-US')}</span>
                      </p>
                      <p className={styles.expPrices}>
                        <span>اقتصادي: <b>${e.economy_total ?? '—'}</b></span>
                        <span>فاخر: <b>${e.luxury_total ?? '—'}</b></span>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
            {data.experiences.length === 0 && (
              <BrandEmptyState
                title={(tripType || budget || season)
                  ? 'لا توجد تجارب مطابقة للفلاتر الحالية في ' + data.country.name_ar + '.'
                  : 'لا توجد تجارب منشورة عن ' + data.country.name_ar + ' بعد'}
                description={(tripType || budget || season)
                  ? undefined
                  : 'كن أول من يشارك، أو استكشف دليل الأماكن والمواصلات من التبويبات فوق.'}
              >
                <div className="brand-state-actions">
                  {(tripType || budget || season) && (
                    <button
                      type="button"
                      className="btn btn-gold"
                      onClick={() => { setTripType(''); setBudget(''); setSeason(''); }}
                    >
                      عرض كل تجارب {data.country.name_ar}
                    </button>
                  )}
                  <Link href={`/planner?country=${code}`} className="btn btn-ghost"><Icon name="compass" size={16} /> خطّط رحلة لها</Link>
                  <Link href="/map" className="btn btn-ghost"><Icon name="map" size={16} /> دول عليها تجارب</Link>
                </div>
              </BrandEmptyState>
            )}
            <p><Link href="/publish" className="btn btn-gold"><Icon name="plus" size={16} /> انشر تجربتك في {data.country.name_ar}</Link></p>
          </>
        )}

        {tab === 'places' && (
          <Card>
            <h3 className={styles.sectionTitle}><Icon name="map" /> أماكن مشهورة</h3>
            {placesNote && <p className="muted">{placesNote}</p>}
            {places === null ? (
              <p className="muted">جارٍ تحميل الأماكن…</p>
            ) : places.length > 0 ? (
              <>
                <p className="muted">
                  {places.length} مكانًا
                  {placesGenerated
                    ? ' · أماكن مولّدة من قوالب عامة حسب العاصمة — ليست أماكن موثّقة بعد'
                    : ' · أماكن موثّقة من دليل sfraa'}
                </p>
                <div className={styles.placesToolbar}>
                  <input
                    className={styles.search}
                    type="search"
                    placeholder="ابحث عن مكان…"
                    value={placeQuery}
                    onChange={(e) => setPlaceQuery(e.target.value)}
                  />
                  <select
                    className={styles.placesSort}
                    value={placeSort}
                    onChange={(e) => setPlaceSort(e.target.value as 'rating' | 'name')}
                    aria-label="ترتيب الأماكن"
                  >
                    <option value="rating">الأعلى تقييماً</option>
                    <option value="name">أبجدياً</option>
                  </select>
                </div>
                <div className={styles.chips}>
                  <button
                    className={`${styles.chip} ${!placeCat ? styles.chipActive : ''}`}
                    onClick={() => setPlaceCat('')}
                  >الكل</button>
                  {placeCats.map((c) => (
                    <button
                      key={c}
                      className={`${styles.chip} ${placeCat === c ? styles.chipActive : ''}`}
                      onClick={() => setPlaceCat(c)}
                    >{PLACE_CATEGORIES[c as keyof typeof PLACE_CATEGORIES]?.ar ?? c}</button>
                  ))}
                </div>
                {visiblePlaces.length > 0 ? (
                  <div className={styles.placesGrid}>
                    {visiblePlaces.map((p, i) => {
                      // Verified photo of the place itself when one exists;
                      // otherwise a labelled country fallback image — never
                      // a photo of a different place.
                      const ownPhoto = placePhotoFor(p.nameEn);
                      const photo = ownPhoto ?? countryFallbackImage(code) ?? heroImg;
                      const failed = Boolean(imgFailed[p.nameEn]);
                      const catMeta = PLACE_CATEGORIES[p.category as keyof typeof PLACE_CATEGORIES];
                      return (
                        <article key={i} className={styles.placeCard}>
                          <div className={styles.placeImgWrap}>
                            {photo && !failed ? (
                              <img
                                src={photo}
                                alt={p.nameAr}
                                className={`${styles.placeImg} img-warm`}
                                loading="lazy"
                                onError={() => setImgFailed((f) => ({ ...f, [p.nameEn]: true }))}
                              />
                            ) : (
                              <div className={styles.placeImgError} aria-hidden="true">{p.nameAr}</div>
                            )}
                            <span className={styles.placeCat}>{catMeta ? catMeta.ar : p.category}</span>
                            {p.real ? <span className={styles.realBadge}><Icon name="check" size={13} /> موثّق</span> : null}
                            {!ownPhoto && photo ? <span className={styles.fallbackBadge}>صورة الدولة</span> : null}
                          </div>
                          <div className={styles.placeBody}>
                            <div className={styles.placeHead}>
                              <b className={styles.placeName}>{p.nameAr}</b>
                              {p.rating ? <span className={styles.rating}><Icon name="star" size={14} filled /> {Number(p.rating).toFixed(1)}</span> : null}
                            </div>
                            <p className={styles.placeCity}>
                              <span className={styles.metaIcon}><Icon name="pin" size={14} /> {p.cityAr}</span>
                              {p.reviewsK > 0 ? ` · ${p.reviewsK.toFixed(1)}K تقييم زائر` : ''}
                            </p>
                            {p.descAr ? <p className={styles.placeDesc}>{p.descAr}</p> : null}
                            <div className={styles.placeMeta}>
                              {p.hoursAr ? <span className={styles.metaIcon}><Icon name="clock" size={14} /> {p.hoursAr}</span> : null}
                              {p.durationAr ? <span className={styles.metaIcon}><Icon name="clock" size={14} /> {p.durationAr}</span> : null}
                              <span>{priceLabel(p.price, 'ar')}</span>
                            </div>
                            {p.tipAr ? (
                              <p className={styles.placeTip}><b><Icon name="bulb" size={15} /> نصيحة المسافرين:</b> {p.tipAr}</p>
                            ) : null}
                            <div className={styles.placeFoot}>
                              {p.bestAr ? <span className={`${styles.placeBest} ${styles.metaIcon}`}><Icon name="sun" size={14} /> الأفضل: {p.bestAr}</span> : null}
                              {p.mapsUrl ? (
                                <a className={styles.placeMap} target="_blank" rel="noopener noreferrer" href={p.mapsUrl}><Icon name="map" size={15} /> على الخريطة</a>
                              ) : null}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <BrandEmptyState title="لا توجد أماكن مطابقة لبحثك" description="جرّب اسمًا آخر أو امسح فلتر التصنيف." />
                )}
              </>
            ) : <BrandEmptyState title="لا توجد أماكن محفوظة لهذه الدولة بعد" /> }
          </Card>
        )}

        {tab === 'transport' && (
          <Card>
            <h3 className={styles.sectionTitle}><Icon name="bus" /> دليل المواصلات في {data.country.name_ar}</h3>
            {data.extras?.transport ? (
              <>
                <p className="muted">إزاي تتحرك جوه البلد: الوسائل والأسعار التقريبية (محدثة ٢٠٢٥ للمدن الرئيسية) وطريقة الدفع لكل وسيلة.</p>
                <div className={styles.transGrid}>
                  {data.extras.transport.modes.map((m) => (
                    <div key={m.nameAr} className={styles.tmode}>
                      <span className={styles.ticon} aria-hidden="true"><Icon name="bus" size={20} /></span>
                      <span>
                        <b>{m.nameAr}</b>
                        <span className={styles.tprice}>{m.priceAr}</span>
                        <span className={styles.tpay}>الدفع: {m.payAr}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className={styles.warnbox}><Icon name="alert" size={16} /> <b>إوعى تعمل كده:</b> {data.extras.transport.warnAr}</div>
              </>
            ) : (
              <>
                <p className="muted">الدليل التفصيلي بالأسعار لهذه الدولة يُضاف تباعًا — وغالبية المدن الكبرى فيها مترو أو ترام أو حافلات تُدفع بالبطاقة أو التطبيق.</p>
                <div className={styles.warnbox}><Icon name="alert" size={16} /> <b>إوعى تعمل كده:</b> متعتمدش على سيارات غير مرخصة قدام المطارات والمحطات — استخدم التطبيقات الرسمية أو صف التاكسي المرخّص، واتفق على السعر قبل التحرك دائمًا.</div>
              </>
            )}
          </Card>
        )}

        {tab === 'apps' && (
          <Card>
            <h3 className={styles.sectionTitle}><Icon name="phone" /> تطبيقات مفيدة في {data.country.name_ar}</h3>
            <p className="muted">قائمة مختارة حسب الدولة — ليست نتائج بحث حية · الضغط على أي تطبيق يفتح متجر جهازك برة سفرة، وزر الرجوع يرجّعك هنا</p>
            <p className={styles.appsBadge}>
              <Icon name={data.extras?.appsCurated ? 'check' : 'globe'} size={15} />
              {data.extras?.appsCurated
                ? 'قائمة محلية لهذه الدولة'
                : 'تطبيقات عالمية وإقليمية شائعة لهذه المنطقة'}
            </p>
            {(data.extras?.appGroups ?? []).length > 0 ? (
              (data.extras?.appGroups ?? []).map((g) => (
                <div key={g.key}>
                  <h4 className={styles.appCatHead}>
                    {g.label_ar}
                    <span className={styles.appCatCount}>{g.apps.length} تطبيقات</span>
                  </h4>
                  <div className={styles.appsGrid}>
                    {g.apps.map((a) => (
                      <article key={a.name} className={styles.appCard}>
                        <span className={styles.appIcon} style={{ background: a.color }} aria-hidden="true">{appInitials(a.name)}</span>
                        <div className={styles.appInfo}>
                          <b className={styles.appName} dir="ltr">{a.name}</b>
                          <span className={styles.appPurpose}>{a.purpose_ar}</span>
                          <span className={styles.appTag}>{a.local ? 'محلي' : 'عالمي'}</span>
                        </div>
                        <StoreButtons appName={a.name} platform={storePlatform} />
                      </article>
                    ))}
                  </div>
                </div>
              ))
            ) : (data.extras?.apps ?? []).length > 0 ? (
              <div className={styles.appsGrid}>
                {(data.extras?.apps ?? []).map((a) => (
                  <article key={a.name} className={styles.appCard}>
                    <span className={styles.appIcon} aria-hidden="true">{appInitials(a.name)}</span>
                    <div className={styles.appInfo}>
                      <b className={styles.appName} dir="ltr">{a.name}</b>
                      <span className={styles.appPurpose}>{a.purpose_ar}</span>
                    </div>
                    <StoreButtons appName={a.name} platform={storePlatform} />
                  </article>
                ))}
              </div>
            ) : (
              <BrandEmptyState title="لا توجد تطبيقات مسجلة لهذه الدولة بعد" />
            )}
            <p className="muted">«محلي» = تطبيق محلي أو الأشهر استخدامًا داخل هذه الدولة نفسها · «عالمي» = تطبيق دولي أو إقليمي يعمل في دول كثيرة. توفر أي تطبيق قد يختلف من مدينة لأخرى داخل الدولة — تأكد قبل السفر.</p>
          </Card>
        )}

        {tab === 'cinema' && <CinemaSection code={code} countryName={data.country.name_ar} />}

        {tab === 'phrases' && (
          <section>
            <h3 className={styles.sectionTitle}><Icon name="message" /> عبارات المسافر</h3>
            {phrasesLoading ? (
              <p className="muted">جارٍ تحميل العبارات…</p>
            ) : phrases.length > 0 ? (
              <>
                <div className={styles.phrasesStrip}>
                  {phrases.slice(0, 8).map((p, i) => (
                    <article key={i} className={styles.phraseCard}>
                      <div className={styles.phraseRow}>
                        <b className={styles.phraseText}>{p.phrase}</b>
                        <button
                          type="button"
                          className={styles.speakBtn}
                          aria-label="استمع للنطق"
                          title="استمع للنطق"
                          onClick={async () => {
                            // Natural-voice recording first; device speech only as
                            // a labelled fallback when the recording is unavailable.
                            const res = await playPhrase({ phrase: p.phrase, language: p.language ?? 'en', audio_url: p.audio_url ?? null });
                            if (res === 'audio') setVoiceNote('');
                            else if (res === 'device') setVoiceNote(deviceVoiceNote('ar'));
                            else setErr(noSpeechMessage('ar'));
                          }}
                        ><Icon name="speaker" size={19} /></button>
                      </div>
                      {p.meaning_ar ? <span className={styles.phraseMeaning}>{p.meaning_ar}</span> : null}
                      <span className={styles.votes}><Icon name="thumbs" size={15} /> {p.votes}</span>
                    </article>
                  ))}
                </div>
                {voiceNote && (
                  <p role="status" style={{ background: 'var(--notice-bg)', border: '1px solid var(--brand-saffron)', color: 'var(--notice-fg)', borderRadius: 10, padding: '0.5rem 0.75rem', marginTop: '0.5rem' }}>
                    {voiceNote}
                  </p>
                )}
              </>
            ) : (
              <BrandEmptyState title="لا توجد عبارات مسجلة لهذه الدولة بعد" />
            )}
          </section>
        )}

        {tab === 'emergency' && (
          <Card>
            <h3 className={styles.sectionTitle}><Icon name="alert" /> أرقام الطوارئ في {data.country.name_ar}</h3>
            {data.extras?.emergency ? (
              <div className={styles.sosNums}>
                <div className={styles.sosNum}>
                  <span className={styles.sosLabel}>الشرطة</span>
                  <span className={styles.sosNumber}>{data.extras.emergency.police}</span>
                  <a href={`tel:${data.extras.emergency.police}`}><Icon name="call" size={15} /> اتصال</a>
                </div>
                <div className={styles.sosNum}>
                  <span className={styles.sosLabel}>الإسعاف</span>
                  <span className={styles.sosNumber}>{data.extras.emergency.ambulance}</span>
                  <a href={`tel:${data.extras.emergency.ambulance}`}><Icon name="call" size={15} /> اتصال</a>
                </div>
                <div className={styles.sosNum}>
                  <span className={styles.sosLabel}>الحريق</span>
                  <span className={styles.sosNumber}>{data.extras.emergency.fire}</span>
                  <a href={`tel:${data.extras.emergency.fire}`}><Icon name="call" size={15} /> اتصال</a>
                </div>
                {data.extras.emergency.extraNumber ? (
                  <div className={styles.sosNum}>
                    <span className={styles.sosLabel}>{data.extras.emergency.extraLabelAr}</span>
                    <span className={styles.sosNumber}>{data.extras.emergency.extraNumber}</span>
                    <a href={`tel:${data.extras.emergency.extraNumber}`}><Icon name="call" size={15} /> اتصال</a>
                  </div>
                ) : (
                  <div className={styles.sosNum}>
                    <span className={styles.sosLabel}>الطوارئ العامة</span>
                    <span className={styles.sosNumber}>112</span>
                    <a href="tel:112"><Icon name="call" size={15} /> اتصال</a>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className={styles.sosNums}>
                  <div className={styles.sosNum}>
                    <span className={styles.sosLabel}>جرّب الطوارئ الدولية</span>
                    <span className={styles.sosNumber}>112</span>
                    <a href="tel:112"><Icon name="call" size={15} /> اتصال</a>
                  </div>
                  <div className={styles.sosNum}>
                    <span className={styles.sosLabel}>استقبال فندقك</span>
                    <span className={styles.sosNumber}>0</span>
                  </div>
                </div>
                <p className={styles.sosNote}>أرقام هذه الدولة لم تُضف بعد إلى دليلنا الموثّق — الرقم 112 يعمل على شبكات الجوال في معظم دول العالم، وتجد أقرب مستشفى وقسم شرطة من أزرار الخرائط بالأسفل.</p>
              </>
            )}
            <div className={styles.sosActions}>
              <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`hospital near ${data.country.capital_en ?? ''} ${data.country.name_en}`)}`}>أقرب مستشفى</a>
              <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`police station near ${data.country.capital_en ?? ''} ${data.country.name_en}`)}`}>أقرب قسم شرطة</a>
              <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`embassy near ${data.country.capital_en ?? ''} ${data.country.name_en}`)}`}>سفارة بلدك</a>
              <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`24 hour pharmacy near ${data.country.capital_en ?? ''} ${data.country.name_en}`)}`}>صيدلية ٢٤ ساعة</a>
            </div>
            {data.extras?.emergency?.noteAr ? <p className={styles.sosNote}>{data.extras.emergency.noteAr}</p> : null}
            <ul className={styles.sosTips}>
              {SAFETY_TIPS_AR.map((t) => <li key={t}><Icon name="check" size={16} /> <span>{t}</span></li>)}
            </ul>
            <p className={styles.sosNote}><Icon name="alert" size={16} /> في خطر فوري اتصل برقم الطوارئ المحلي أولًا قبل أي شيء آخر — هذه الخانة دليل سريع ولا تغني عن الاتصال الرسمي.</p>
          </Card>
        )}
      </div>
    </Shell>
  );
}
