'use client';

// Interactive experiences map (phase 7).
// Deliberately an SVG world plotted from the country coordinates already in
// src/data/countries.ts (lat/lng for all 196 countries) instead of Leaflet
// via CDN: no external tiles/scripts to fail, builds offline, works in the
// Capacitor shell, and every point is a real country centre. Experience
// counts + top experiences come from the public APIs (no login needed).

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { COUNTRIES, COUNTRY_BY_CODE, type CountryEntry } from '@/data/countries';
import { regionLabel, tripTypeLabel } from '@/lib/travelFilters';
import s from './map.module.css';

const W = 1000;
const H = 500;
const projX = (lng: number) => ((lng + 180) / 360) * W;
const projY = (lat: number) => ((90 - lat) / 180) * H;

const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
const REGION_LABEL_POS: Record<string, { lat: number; lng: number }> = {
  Africa: { lat: 2, lng: 20 },
  Asia: { lat: 48, lng: 92 },
  Europe: { lat: 54, lng: 16 },
  'North America': { lat: 46, lng: -102 },
  'South America': { lat: -18, lng: -60 },
  Oceania: { lat: -26, lng: 140 },
};

type TopExp = {
  id: string; title: string; trip_type: string | null; days: number | null;
  economy_total: number | null; rating_avg: number; views_count: number;
};

function MapInner() {
  const searchParams = useSearchParams();
  const initial = (searchParams.get('country') ?? '').toUpperCase();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [stats, setStats] = useState<{ countriesWithExperiences: number; experiences: number } | null>(null);
  const [selected, setSelected] = useState<CountryEntry | null>(
    COUNTRY_BY_CODE[initial] ?? null,
  );
  const [topExps, setTopExps] = useState<TopExp[]>([]);
  const [topLoading, setTopLoading] = useState(false);
  const [region, setRegion] = useState('');
  const [query, setQuery] = useState('');
  const [onlyWithExp, setOnlyWithExp] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState('');

  useEffect(() => {
    fetch('/api/catalog')
      .then((r) => r.json())
      .then((d) => {
        if (!d.ok) { setErr(d.error ?? 'تعذر تحميل بيانات الخريطة'); return; }
        const map: Record<string, number> = {};
        for (const c of d.countries ?? []) map[c.code] = c.experience_count ?? 0;
        setCounts(map);
        setStats(d.stats ?? null);
      })
      .catch(() => setErr('تعذر الاتصال بالخادم — الخريطة تظهر الدول بدون أعداد التجارب'));
  }, []);

  useEffect(() => {
    if (!selected) { setTopExps([]); return; }
    setTopLoading(true);
    fetch(`/api/search?country=${selected.code}&sort=top-rated&limit=3`)
      .then((r) => r.json())
      .then((d) => setTopExps(d.ok ? d.experiences ?? [] : []))
      .catch(() => setTopExps([]))
      .finally(() => setTopLoading(false));
  }, [selected]);

  const hasCounts = Object.keys(counts).length > 0;
  const visible = useMemo(
    () =>
      COUNTRIES.filter((c) => {
        if (onlyWithExp && hasCounts && (counts[c.code] ?? 0) === 0 && c.code !== selected?.code) return false;
        if (region && c.region !== region) return false;
        const q = query.trim().toLowerCase();
        if (q && !c.name_ar.includes(query.trim()) && !c.name_en.toLowerCase().includes(q) && c.code !== q.toUpperCase()) return false;
        return true;
      }),
    [counts, hasCounts, onlyWithExp, region, query, selected],
  );

  const listed = useMemo(
    () =>
      [...visible].sort(
        (a, b) => (counts[b.code] ?? 0) - (counts[a.code] ?? 0) || a.name_ar.localeCompare(b.name_ar, 'ar'),
      ),
    [visible, counts],
  );

  // Zoom centres on the selected country (or the world centre).
  const cx = selected ? projX(selected.lng) : W / 2;
  const cy = selected ? projY(selected.lat) : H / 2;
  const vw = W / zoom;
  const vh = H / zoom;
  const vx = Math.min(Math.max(cx - vw / 2, 0), W - vw);
  const vy = Math.min(Math.max(cy - vh / 2, 0), H - vh);

  const select = (c: CountryEntry) => {
    setSelected(c);
    if (zoom === 1) setZoom(1.8);
  };

  return (
    <Shell>
      <div className={s.hero}>
        <h1>🗺️ خريطة تجارب سفرة</h1>
        <p>
          كل نقطة دولة، وحجمها بعدد تجاربها الحقيقية
          {stats ? ` — ${stats.experiences} تجربة عن ${stats.countriesWithExperiences} دولة` : ''}.
          اضغط أي نقطة عشان تشوف أعلى تجاربها وتخطط رحلتك.
        </p>
        <p className={s.heroLinks}>
          <Link href="/search">🔍 البحث والفلترة</Link>
          <Link href="/planner">🧭 مخطط الرحلة الذكي</Link>
          <Link href="/passport">🛂 جواز السفر</Link>
        </p>
      </div>

      <ErrorBox msg={err} />

      <div className={s.toolbar} role="group" aria-label="أدوات الخريطة">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن دولة…"
          aria-label="ابحث عن دولة"
          className={s.searchInput}
        />
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="القارة">
          <option value="">كل القارات</option>
          {REGIONS.map((r) => <option key={r} value={r}>{regionLabel(r)}</option>)}
        </select>
        <label className={s.check}>
          <input
            type="checkbox"
            checked={onlyWithExp}
            onChange={(e) => setOnlyWithExp(e.target.checked)}
          />
          الدول اللي عليها تجارب بس
        </label>
        <span className={s.zoomBtns}>
          <button type="button" className="btn btn-ghost" onClick={() => setZoom((z) => Math.min(4, +(z * 1.5).toFixed(2)))} aria-label="تكبير">＋</button>
          <button type="button" className="btn btn-ghost" onClick={() => setZoom((z) => Math.max(1, +(z / 1.5).toFixed(2)))} aria-label="تصغير">－</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setZoom(1); setSelected(null); }}>العالم كله</button>
        </span>
      </div>

      <div className={s.layout}>
        <div className={s.mapWrap}>
          <svg
            className={s.map}
            viewBox={`${vx} ${vy} ${vw} ${vh}`}
            role="img"
            aria-label="خريطة عالم بنقاط الدول والتجارب"
          >
            <defs>
              <linearGradient id="ocean" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2e1065" />
                <stop offset="60%" stopColor="#4c1d95" />
                <stop offset="100%" stopColor="#1e0845" />
              </linearGradient>
            </defs>
            <rect x={0} y={0} width={W} height={H} fill="url(#ocean)" />
            {/* graticule every 30° */}
            {Array.from({ length: 11 }, (_, i) => (i + 1) * 30 - 180).map((lng) => (
              <line key={`lng${lng}`} x1={projX(lng)} y1={0} x2={projX(lng)} y2={H} stroke="rgba(237,233,254,.14)" strokeWidth={1 / zoom} />
            ))}
            {Array.from({ length: 5 }, (_, i) => (i + 1) * 30 - 90).map((lat) => (
              <line key={`lat${lat}`} x1={0} y1={projY(lat)} x2={W} y2={projY(lat)} stroke="rgba(237,233,254,.14)" strokeWidth={1 / zoom} />
            ))}
            {REGIONS.filter((r) => !region || r === region).map((r) => (
              <text
                key={r}
                x={projX(REGION_LABEL_POS[r].lng)}
                y={projY(REGION_LABEL_POS[r].lat)}
                className={s.regionLabel}
                fontSize={15 / Math.sqrt(zoom)}
                textAnchor="middle"
              >
                {regionLabel(r)}
              </text>
            ))}
            {visible.map((c) => {
              const n = counts[c.code] ?? 0;
              const isSel = selected?.code === c.code;
              const r = (n > 0 ? 4 + Math.sqrt(n) * 2.2 : 2.4) / Math.sqrt(zoom);
              return (
                <g
                  key={c.code}
                  className={s.point}
                  role="button"
                  tabIndex={0}
                  aria-label={`${c.name_ar} — ${n} تجربة`}
                  onClick={() => select(c)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(c); } }}
                >
                  <title>{`${c.name_ar} (${c.name_en}) — ${n} تجربة`}</title>
                  {isSel && <circle cx={projX(c.lng)} cy={projY(c.lat)} r={r + 5 / zoom} fill="none" stroke="#d4af37" strokeWidth={2 / zoom} />}
                  <circle
                    cx={projX(c.lng)}
                    cy={projY(c.lat)}
                    r={r}
                    fill={isSel ? '#d4af37' : n > 0 ? '#f3c563' : 'rgba(237,233,254,.45)'}
                    stroke={isSel ? '#fff' : 'rgba(30,8,69,.7)'}
                    strokeWidth={1.2 / zoom}
                  />
                  {(isSel || n >= 3) && (
                    <text
                      x={projX(c.lng)}
                      y={projY(c.lat) - r - 3 / zoom}
                      className={s.pointLabel}
                      fontSize={(isSel ? 14 : 11) / Math.sqrt(zoom)}
                      textAnchor="middle"
                    >
                      {c.name_ar}{n > 0 ? ` · ${n}` : ''}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <p className={s.mapNote}>
            النقاط في مراكز الدول من بيانات سفرة، وحجم النقطة بعدد التجارب المنشورة — ليست خريطة شوارع.
            {visible.length === 0 && ' لا توجد دول مطابقة للفلاتر الحالية.'}
          </p>
        </div>

        <aside className={s.panel} aria-live="polite">
          {selected ? (
            <>
              <h2>{selected.name_ar} <span className="muted">{selected.name_en} · {regionLabel(selected.region)}</span></h2>
              <p className="muted">
                {hasCounts
                  ? (counts[selected.code] ?? 0) > 0
                    ? `${counts[selected.code]} تجربة منشورة عنها`
                    : 'لا توجد تجارب منشورة عنها بعد — كن أول من ينشر'
                  : 'جارٍ تحميل أعداد التجارب…'}
              </p>
              {topLoading && <p className="muted">جارٍ تحميل أعلى التجارب…</p>}
              {!topLoading && topExps.length > 0 && (
                <>
                  <h3>⭐ الأعلى تقييمًا</h3>
                  <ul className={s.topList}>
                    {topExps.map((e) => (
                      <li key={e.id}>
                        <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                        <span className="muted">
                          ⭐ {Number(e.rating_avg).toFixed(1)} · 👁 {Number(e.views_count).toLocaleString('en-US')}
                          {e.trip_type ? ` · ${tripTypeLabel(e.trip_type)}` : ''}
                          {e.days ? ` · ${e.days} أيام` : ''}
                          {e.economy_total !== null ? ` · من $${e.economy_total}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {!topLoading && topExps.length === 0 && hasCounts && (counts[selected.code] ?? 0) === 0 && (
                <p className="muted">لسه مفيش تجارب — بس دليل الدولة فيه أماكن ومواصلات وعبارات وطوارئ.</p>
              )}
              <p className={s.panelActions}>
                <Link href={`/country/${selected.code}`} className="btn btn-gold">صفحة {selected.name_ar}</Link>
                <Link href={`/planner?country=${selected.code}`} className="btn btn-ghost">🧭 خطّط رحلة</Link>
                <Link href={`/search?country=${selected.code}&sort=top-rated`} className="btn btn-ghost">كل تجاربها</Link>
              </p>
            </>
          ) : (
            <>
              <h2>اختر دولة من الخريطة 👆</h2>
              <p className="muted">
                النقاط الذهبية دول عليها تجارب حقيقية. اضغط أي نقطة — أو اختر من القائمة تحت —
                عشان تشوف أعلى تجاربها وروابط التخطيط.
              </p>
            </>
          )}
        </aside>
      </div>

      <h2 className={s.secTitle}>🌍 الدول ({listed.length})</h2>
      {listed.length === 0 ? (
        <div className={s.empty}>
          <p>لا توجد دول مطابقة.</p>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => { setQuery(''); setRegion(''); setOnlyWithExp(false); }}
          >
            عرض كل الدول
          </button>
        </div>
      ) : (
        <div className={s.countryGrid}>
          {listed.map((c) => (
            <button
              key={c.code}
              type="button"
              className={`${s.countryChip} ${selected?.code === c.code ? s.countryChipActive : ''}`}
              onClick={() => select(c)}
            >
              <b>{c.name_ar}</b>
              <span>{regionLabel(c.region)}{hasCounts ? ` · ${counts[c.code] ?? 0} تجربة` : ''}</span>
            </button>
          ))}
        </div>
      )}
    </Shell>
  );
}

export default function MapPage() {
  return (
    <Suspense fallback={<Shell><p className="muted">جارٍ تحميل الخريطة…</p></Shell>}>
      <MapInner />
    </Suspense>
  );
}
