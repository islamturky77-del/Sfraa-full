'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { coverFor } from '@/lib/images';
import s from './search.module.css';

type Results = {
  countries: { code: string; name_ar: string; name_en: string }[];
  cities: { country_code: string; country_ar: string; name_ar: string | null; name_en: string | null }[];
  experiences: { id: string; title: string; country_code: string; rating_avg: number; views_count: number }[];
  travelers: { id: string; name: string; username: string; nationality: string | null }[];
};

function SearchInner() {
  const searchParams = useSearchParams();
  const initial = searchParams.get('q') ?? '';
  const [q, setQ] = useState(initial);
  const [results, setResults] = useState<Results | null>(null);
  const [err, setErr] = useState('');

  const run = (term: string) => {
    if (term.trim().length < 2) { setResults(null); return; }
    fetch(`/api/search?q=${encodeURIComponent(term.trim())}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setResults(d); else setErr(d.error ?? 'تعذر البحث'); })
      .catch(() => setErr('تعذر الاتصال بالخادم'));
  };
  useEffect(() => { if (initial) run(initial); }, [initial]);

  return (
    <Shell>
      <div className={s.hero}>
        <h1>🔍 ابحث في سفرة</h1>
        <p>دولة، مدينة، تجربة، أو مسافر — كل رحلات العالم في مكان واحد.</p>
        <div className={s.searchBar}>
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') run(q); }} placeholder="ابحث عن دولة، مدينة، تجربة، أو مسافر…" />
          <button className="btn btn-gold" onClick={() => run(q)}>ابحث</button>
        </div>
      </div>
      <ErrorBox msg={err} />
      {results && (
        <>
          <h2 className={s.secTitle}>🌍 دول</h2>
          {results.countries.length === 0 && <p className="muted">لا توجد دول مطابقة.</p>}
          <div className={s.grid}>
            {results.countries.map((c) => {
              const cover = coverFor(c.code, null);
              return (
                <div key={c.code} className={s.photoCard}>
                  {cover && <Link href={`/country/${c.code}`}><img src={cover} alt={c.name_ar} className={s.thumb} /></Link>}
                  <div className={s.cardBody}><Link href={`/country/${c.code}`}><b>{c.name_ar}</b></Link><p className="muted">{c.name_en}</p></div>
                </div>
              );
            })}
          </div>
          <h2 className={s.secTitle}>🏙️ مدن (عواصم)</h2>
          {results.cities.length === 0 ? <p className="muted">لا توجد مدن مطابقة.</p> : (
            <ul className={s.cityList}>{results.cities.map((c, i) => <li key={i} className={s.cityItem}>{c.name_ar ?? c.name_en} <span className="muted">— {c.country_ar}</span></li>)}</ul>
          )}
          <h2 className={s.secTitle}>✈️ تجارب</h2>
          {results.experiences.length === 0 && <p className="muted">لا توجد تجارب مطابقة.</p>}
          <div className={s.grid}>
            {results.experiences.map((e) => {
              const cover = coverFor(e.country_code, null);
              return (
                <div key={e.id} className={s.photoCard}>
                  {cover && <Link href={`/experience/${e.id}`}><img src={cover} alt={e.title} className={s.thumb} /></Link>}
                  <div className={s.cardBody}>
                    <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                    <p className="muted">{e.country_code} · ⭐ {Number(e.rating_avg).toFixed(1)} · 👁 {Number(e.views_count).toLocaleString('en-US')}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <h2 className={s.secTitle}>🧳 مسافرون</h2>
          {results.travelers.length === 0 && <p className="muted">لا يوجد مسافرون مطابقون.</p>}
          <div className={s.grid}>
            {results.travelers.map((t) => (
              <div key={t.id} className={s.travelerCard}>
                <span className={s.avatar}>{t.name.charAt(0)}</span>
                <div><b>{t.name}</b><p className="muted">@{t.username}{t.nationality ? ` · ${t.nationality}` : ''}</p></div>
              </div>
            ))}
          </div>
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
