'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { BrandEmptyState, BrandLoadingState } from '@/components/BrandStates';
import { coverFor, experienceCoverFor } from '@/lib/images';
import { COUNTRIES, COUNTRY_BY_CODE } from '@/data/countries';
import {
  TRIP_TYPE_OPTIONS, BUDGET_OPTIONS, SEASON_OPTIONS, SORT_OPTIONS,
  tripTypeLabel, budgetLabel, seasonLabel, normalizeSort, type ExperienceSort,
} from '@/lib/travelFilters';
import s from './search.module.css';
/* Authored inline SVG icons (1.8px stroke, round caps — DESIGN.md).
   Brand wave D: no emoji as interface icons on this page. */
const ICON_PATHS: Record<string, React.ReactNode> = {
  search: (<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></>),
  map: (<><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z" /><path d="M8 2v16M16 6v16" /></>),
  compass: (<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" /></>),
  book: (<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  globe: (<><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>),
  pin: (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />,
  eye: (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>),
  users: (<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>),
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


type Exp = {
  id: string; title: string; country_code: string; city: string | null;
  trip_type: string | null; season: string | null; days: number | null;
  budget_tier: string | null; economy_total: number | null; luxury_total: number | null;
  cover_image_url: string | null; rating_avg: number; rating_count: number;
  views_count: number; created_at: string;
  users?: { id: string; name: string; username: string } | null;
};
type Results = {
  browse: boolean;
  experiences_total: number;
  countries: { code: string; name_ar: string; name_en: string }[];
  cities: { country_code: string; country_ar: string; name_ar: string | null; name_en: string | null }[];
  experiences: Exp[];
  travelers: { id: string; name: string; username: string; nationality: string | null }[];
};

const BUDGET_MAX_OPTIONS = [
  { value: '', label: 'أي ميزانية' },
  { value: '200', label: 'حتى $200' },
  { value: '500', label: 'حتى $500' },
  { value: '1000', label: 'حتى $1,000' },
  { value: '2000', label: 'حتى $2,000' },
  { value: '5000', label: 'حتى $5,000' },
];

function SearchInner() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [country, setCountry] = useState((searchParams.get('country') ?? '').toUpperCase());
  const [tripType, setTripType] = useState(searchParams.get('trip_type') ?? '');
  const [budget, setBudget] = useState(searchParams.get('budget') ?? '');
  const [budgetMax, setBudgetMax] = useState(searchParams.get('budget_max') ?? '');
  const [season, setSeason] = useState(searchParams.get('season') ?? '');
  const [sort, setSort] = useState<ExperienceSort>(normalizeSort(searchParams.get('sort') ?? 'top-rated'));
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const reqId = useRef(0);

  // Country select shows real experience counts (public catalog, no login).
  useEffect(() => {
    fetch('/api/catalog')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          const map: Record<string, number> = {};
          for (const c of d.countries ?? []) map[c.code] = c.experience_count ?? 0;
          setCounts(map);
        }
      })
      .catch(() => undefined);
  }, []);

  const run = useCallback(() => {
    const id = ++reqId.current;
    setLoading(true);
    const qs = new URLSearchParams({ browse: '1', sort, limit: '30' });
    if (q.trim().length >= 2) qs.set('q', q.trim());
    if (country) qs.set('country', country);
    if (tripType) qs.set('trip_type', tripType);
    if (budget) qs.set('budget', budget);
    if (budgetMax) qs.set('budget_max', budgetMax);
    if (season) qs.set('season', season);
    fetch(`/api/search?${qs}`)
      .then((r) => r.json())
      .then((d) => {
        if (id !== reqId.current) return;
        if (d.ok) { setResults(d); setErr(''); }
        else setErr(d.error ?? 'تعذر البحث');
      })
      .catch(() => { if (id === reqId.current) setErr('تعذر الاتصال بالخادم'); })
      .finally(() => { if (id === reqId.current) setLoading(false); });
  }, [q, country, tripType, budget, budgetMax, season, sort]);

  // Browse on open + re-run on filter change (debounced for typing).
  useEffect(() => {
    const t = setTimeout(run, q ? 350 : 0);
    return () => clearTimeout(t);
  }, [run, q]);

  const hasFilters = Boolean(q.trim() || country || tripType || budget || budgetMax || season);
  const clearAll = () => {
    setQ(''); setCountry(''); setTripType(''); setBudget(''); setBudgetMax(''); setSeason('');
    setSort('top-rated');
  };
  const countriesWithExp = COUNTRIES.filter((c) => (counts[c.code] ?? 0) > 0);
  const countryOptions = countriesWithExp.length > 0 ? countriesWithExp : COUNTRIES;

  return (
    <Shell>
      <div className={s.hero}>
        <h1><Icon name="search" size={28} /> ابحث في سفرة</h1>
        <p>دولة، مدينة، تجربة، أو مسافر — وفلتر بالدولة والميزانية ونوع الرحلة، من غير تسجيل دخول.</p>
        <div className={s.searchBar}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن دولة، مدينة، تجربة، أو مسافر…"
            aria-label="بحث"
          />
          <button className="btn btn-gold" onClick={run}>ابحث</button>
        </div>
        <p className={s.heroLinks}>
          <Link href="/map"><Icon name="map" size={16} /> خريطة التجارب</Link>
          <Link href="/planner"><Icon name="compass" size={16} /> مخطط الرحلة الذكي</Link>
          <Link href="/passport"><Icon name="book" size={16} /> جواز السفر</Link>
        </p>
      </div>

      <div className={s.filterBar} role="group" aria-label="فلاتر البحث">
        <label>
          الدولة
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">كل الدول</option>
            {countryOptions.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name_ar}{counts[c.code] ? ` (${counts[c.code]})` : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          نوع الرحلة
          <select value={tripType} onChange={(e) => setTripType(e.target.value)}>
            <option value="">كل الأنواع</option>
            {TRIP_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>
          فئة الميزانية
          <select value={budget} onChange={(e) => setBudget(e.target.value)}>
            <option value="">كل الفئات</option>
            {BUDGET_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>
          الحد الأقصى للتكلفة
          <select value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)}>
            {BUDGET_MAX_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>
          الفصل
          <select value={season} onChange={(e) => setSeason(e.target.value)}>
            <option value="">كل الفصول</option>
            {SEASON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>
          الترتيب
          <select value={sort} onChange={(e) => setSort(e.target.value as ExperienceSort)}>
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        {hasFilters && (
          <button type="button" className={`btn btn-ghost ${s.clearBtn}`} onClick={clearAll}>
            ✕ مسح الفلاتر
          </button>
        )}
      </div>

      <ErrorBox msg={err} />
      {loading && !results && <BrandLoadingState label="جارٍ تحميل التجارب…" />}

      {results && (
        <>
          {results.countries.length > 0 && (
            <>
              <h2 className={s.secTitle}><Icon name="globe" /> دول</h2>
              <div className={s.grid}>
                {results.countries.map((c) => {
                  const cover = coverFor(c.code, null);
                  return (
                    <div key={c.code} className={s.photoCard}>
                      {cover && <Link href={`/country/${c.code}`}><img src={cover} alt={c.name_ar} className={`${s.thumb} img-warm`} loading="lazy" /></Link>}
                      <div className={s.cardBody}>
                        <Link href={`/country/${c.code}`}><b>{c.name_ar}</b></Link>
                        <p className="muted">
                          {c.name_en}
                          {counts[c.code] ? ` · ${counts[c.code]} تجربة` : ''}
                        </p>
                        <p className={s.cardLinks}>
                          <Link href={`/planner?country=${c.code}`}><Icon name="compass" size={15} /> خطّط رحلة</Link>
                          <Link href={`/map?country=${c.code}`}><Icon name="map" size={15} /> على الخريطة</Link>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {results.cities.length > 0 && (
            <>
              <h2 className={s.secTitle}><Icon name="pin" /> مدن (عواصم)</h2>
              <ul className={s.cityList}>
                {results.cities.map((c, i) => (
                  <li key={i} className={s.cityItem}>
                    <Link href={`/country/${c.country_code}`}>{c.name_ar ?? c.name_en}</Link>{' '}
                    <span className="muted">— {c.country_ar}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className={s.secTitle}>
            <Icon name="compass" /> {results.browse && !hasFilters ? 'تجارب حقيقية من المسافرين' : 'التجارب المطابقة'}
            {` (${results.experiences_total})`}
          </h2>
          {loading && <p className="muted">جارٍ التحديث…</p>}
          {results.experiences.length === 0 ? (
            <BrandEmptyState title="لا توجد تجارب مطابقة لبحثك وفلاترك الحالية">
              <p className="muted">
                جرّب توسيع الميزانية أو إلغاء نوع الرحلة
                {country ? <>، أو شوف <Link href={`/country/${country}`}>صفحة {COUNTRY_BY_CODE[country]?.name_ar ?? country}</Link> كلها</> : null}
                {' '}أو <Link href="/map">تصفح الخريطة</Link>.
              </p>
              {hasFilters && (
                <div className="brand-state-actions">
                  <button type="button" className="btn btn-gold" onClick={clearAll}>عرض كل التجارب</button>
                </div>
              )}
            </BrandEmptyState>
          ) : (
            <div className={s.grid}>
              {results.experiences.map((e) => {
                const cover = experienceCoverFor(e.id, e.country_code, e.cover_image_url);
                const cName = COUNTRY_BY_CODE[e.country_code]?.name_ar ?? e.country_code;
                return (
                  <article key={e.id} className={s.photoCard}>
                    {cover && <Link href={`/experience/${e.id}`}><img src={cover} alt={e.title} className={`${s.thumb} img-warm`} loading="lazy" /></Link>}
                    <div className={s.cardBody}>
                      <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                      <p className="muted">
                        <Link href={`/country/${e.country_code}`}>{cName}</Link>
                        {e.city ? ` · ${e.city}` : ''}
                        {e.trip_type ? ` · ${tripTypeLabel(e.trip_type)}` : ''}
                        {e.season ? ` · ${seasonLabel(e.season)}` : ''}
                        {e.days ? ` · ${e.days} أيام` : ''}
                      </p>
                      <p className={`muted ${s.metaLine}`}>
                        <Icon name="star" size={15} filled /> {Number(e.rating_avg).toFixed(1)}
                        {e.rating_count ? ` (${e.rating_count})` : ''} · <Icon name="eye" size={15} /> {Number(e.views_count).toLocaleString('en-US')}
                        {e.users?.name ? ` · ${e.users.name}` : ''}
                      </p>
                      <p className={s.prices}>
                        {e.budget_tier && <span className="badge">{budgetLabel(e.budget_tier)}</span>}
                        {e.economy_total !== null && <span>اقتصادي <b>${e.economy_total}</b></span>}
                        {e.luxury_total !== null && <span>فاخر <b>${e.luxury_total}</b></span>}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {results.travelers.length > 0 && (
            <>
              <h2 className={s.secTitle}><Icon name="users" /> مسافرون</h2>
              <div className={s.grid}>
                {results.travelers.map((t) => (
                  <Link key={t.id} href={`/profile/${t.id}`} className={s.travelerCard}>
                    <span className={s.avatar}>{t.name.charAt(0)}</span>
                    <span>
                      <b>{t.name}</b>
                      <span className={`muted ${s.travelerMeta}`}>@{t.username}{t.nationality ? ` · ${t.nationality}` : ''}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Shell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<Shell><BrandLoadingState label="جارٍ تحميل البحث…" /></Shell>}>
      <SearchInner />
    </Suspense>
  );
}
