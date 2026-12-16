'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { coverFor, experienceCoverFor } from '@/lib/images';
import { COUNTRIES, COUNTRY_BY_CODE } from '@/data/countries';
import {
  TRIP_TYPE_OPTIONS, BUDGET_OPTIONS, SEASON_OPTIONS, SORT_OPTIONS,
  tripTypeLabel, budgetLabel, seasonLabel, normalizeSort, type ExperienceSort,
} from '@/lib/travelFilters';
import s from './search.module.css';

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
        <h1>🔍 ابحث في سفرة</h1>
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
          <Link href="/map">🗺️ خريطة التجارب</Link>
          <Link href="/planner">🧭 مخطط الرحلة الذكي</Link>
          <Link href="/passport">🛂 جواز السفر</Link>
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
      {loading && !results && <p className="muted">جارٍ تحميل التجارب…</p>}

      {results && (
        <>
          {results.countries.length > 0 && (
            <>
              <h2 className={s.secTitle}>🌍 دول</h2>
              <div className={s.grid}>
                {results.countries.map((c) => {
                  const cover = coverFor(c.code, null);
                  return (
                    <div key={c.code} className={s.photoCard}>
                      {cover && <Link href={`/country/${c.code}`}><img src={cover} alt={c.name_ar} className={s.thumb} /></Link>}
                      <div className={s.cardBody}>
                        <Link href={`/country/${c.code}`}><b>{c.name_ar}</b></Link>
                        <p className="muted">
                          {c.name_en}
                          {counts[c.code] ? ` · ${counts[c.code]} تجربة` : ''}
                        </p>
                        <p className={s.cardLinks}>
                          <Link href={`/planner?country=${c.code}`}>🧭 خطّط رحلة</Link>
                          <Link href={`/map?country=${c.code}`}>🗺️ على الخريطة</Link>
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
              <h2 className={s.secTitle}>🏙️ مدن (عواصم)</h2>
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
            ✈️ {results.browse && !hasFilters ? 'تجارب حقيقية من المسافرين' : 'التجارب المطابقة'}
            {` (${results.experiences_total})`}
          </h2>
          {loading && <p className="muted">جارٍ التحديث…</p>}
          {results.experiences.length === 0 ? (
            <div className={s.empty}>
              <p>🧭 لا توجد تجارب مطابقة لبحثك وفلاترك الحالية.</p>
              <p className="muted">
                جرّب توسيع الميزانية أو إلغاء نوع الرحلة
                {country ? <>، أو شوف <Link href={`/country/${country}`}>صفحة {COUNTRY_BY_CODE[country]?.name_ar ?? country}</Link> كلها</> : null}
                {' '}أو <Link href="/map">تصفح الخريطة</Link>.
              </p>
              {hasFilters && <button type="button" className="btn btn-gold" onClick={clearAll}>عرض كل التجارب</button>}
            </div>
          ) : (
            <div className={s.grid}>
              {results.experiences.map((e) => {
                const cover = experienceCoverFor(e.id, e.country_code, e.cover_image_url);
                const cName = COUNTRY_BY_CODE[e.country_code]?.name_ar ?? e.country_code;
                return (
                  <article key={e.id} className={s.photoCard}>
                    {cover && <Link href={`/experience/${e.id}`}><img src={cover} alt={e.title} className={s.thumb} loading="lazy" /></Link>}
                    <div className={s.cardBody}>
                      <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                      <p className="muted">
                        <Link href={`/country/${e.country_code}`}>{cName}</Link>
                        {e.city ? ` · ${e.city}` : ''}
                        {e.trip_type ? ` · ${tripTypeLabel(e.trip_type)}` : ''}
                        {e.season ? ` · ${seasonLabel(e.season)}` : ''}
                        {e.days ? ` · ${e.days} أيام` : ''}
                      </p>
                      <p className="muted">
                        ⭐ {Number(e.rating_avg).toFixed(1)}
                        {e.rating_count ? ` (${e.rating_count})` : ''} · 👁 {Number(e.views_count).toLocaleString('en-US')}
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
              <h2 className={s.secTitle}>🧳 مسافرون</h2>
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
    <Suspense fallback={<Shell><p className="muted">جارٍ تحميل البحث…</p></Shell>}>
      <SearchInner />
    </Suspense>
  );
}
