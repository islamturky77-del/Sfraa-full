'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';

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
      <h1>🔍 بحث</h1>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') run(q); }} placeholder="ابحث عن دولة، مدينة، تجربة، أو مسافر…" />
        <button className="btn" onClick={() => run(q)} style={{ width: 'auto' }}>ابحث</button>
      </div>
      <ErrorBox msg={err} />
      {results && (
        <>
          <h2>🌍 دول</h2>
          {results.countries.length === 0 && <p className="muted">لا توجد دول مطابقة.</p>}
          <div className="grid">
            {results.countries.map((c) => (
              <Card key={c.code}><Link href={`/country/${c.code}`}><b>{c.name_ar}</b></Link><p className="muted">{c.name_en}</p></Card>
            ))}
          </div>
          <h2>🏙️ مدن (عواصم)</h2>
          {results.cities.length === 0 ? <p className="muted">لا توجد مدن مطابقة.</p> : (
            <ul>{results.cities.map((c, i) => <li key={i}>{c.name_ar ?? c.name_en} <span className="muted">— {c.country_ar}</span></li>)}</ul>
          )}
          <h2>✈️ تجارب</h2>
          {results.experiences.length === 0 && <p className="muted">لا توجد تجارب مطابقة.</p>}
          <div className="grid">
            {results.experiences.map((e) => (
              <Card key={e.id}>
                <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                <p className="muted">{e.country_code} · ⭐ {Number(e.rating_avg).toFixed(1)} · 👁 {Number(e.views_count).toLocaleString('en-US')}</p>
              </Card>
            ))}
          </div>
          <h2>🧳 مسافرون</h2>
          {results.travelers.length === 0 && <p className="muted">لا يوجد مسافرون مطابقون.</p>}
          <div className="grid">
            {results.travelers.map((t) => (
              <Card key={t.id}><b>{t.name}</b><p className="muted">@{t.username}{t.nationality ? ` · ${t.nationality}` : ''}</p></Card>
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
