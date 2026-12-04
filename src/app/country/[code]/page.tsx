'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';

type Exp = { id: string; title: string; trip_type: string | null; season: string | null; days: number | null; economy_total: number | null; luxury_total: number | null; rating_avg: number; views_count: number; users?: { name: string } | null };

export default function CountryPage() {
  const params = useParams();
  const code = String(params.code ?? '').toUpperCase();
  const [data, setData] = useState<{ country: { name_ar: string; name_en: string; capital_ar: string | null; currency: string | null; population: number | null; languages: string[]; region: string | null }; experiences: Exp[]; extras: { facts: Record<string, unknown>; apps: { name: string; purpose_ar: string; url: string }[] }; following: boolean; followersCount: number } | null>(null);
  const [places, setPlaces] = useState<{ name: string; category: string; rating: number | null }[] | null>(null);
  const [placesNote, setPlacesNote] = useState('');
  const [phrases, setPhrases] = useState<{ phrase: string; meaning_ar: string | null; votes: number }[]>([]);
  const [err, setErr] = useState('');
  const [tripType, setTripType] = useState('');
  const [budget, setBudget] = useState('');
  const [season, setSeason] = useState('');
  const [sort, setSort] = useState('latest');

  const load = () => {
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
      .then((d) => { if (d.ok) { setPlaces(d.places); setPlacesNote(d.note ?? ''); } })
      .catch(() => undefined);
    fetch(`/api/countries/${code}?section=phrases`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setPhrases(d.phrases ?? []); })
      .catch(() => undefined);
  };
  useEffect(load, [code, tripType, budget, season, sort]);

  const toggleFollow = async () => {
    const r = await fetch('/api/countries/follow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country_code: code }) });
    const d = await r.json();
    if (d.ok) setData((prev) => (prev ? { ...prev, following: d.following, followersCount: d.followers_count } : prev));
    else setErr(d.error ?? 'تعذر المتابعة — سجّل الدخول أولاً');
  };

  if (err && !data) return <Shell><ErrorBox msg={err} /></Shell>;
  if (!data) return <Shell><p className="muted">جارٍ تحميل الدولة…</p></Shell>;
  const facts = data.extras?.facts ?? {};
  return (
    <Shell>
      <h1>🌍 {data.country.name_ar} <span className="muted">({data.country.name_en})</span></h1>
      <p className="muted">
        {data.country.capital_ar ? `العاصمة: ${data.country.capital_ar} · ` : ''}
        {data.country.currency ? `العملة: ${data.country.currency} · ` : ''}
        {data.country.population ? `السكان: ${Number(data.country.population).toLocaleString('en-US')} · ` : ''}
        {data.country.region ?? ''}
      </p>
      <p>
        <button className="btn" onClick={toggleFollow}>{data.following ? '✓ تتابع هذه الدولة' : '＋ تابع الدولة'}</button>
        <span className="muted"> {data.followersCount} متابع</span>
      </p>
      <ErrorBox msg={err} />

      <Card>
        <h3>🗺️ أماكن مشهورة</h3>
        <p className="muted">{placesNote}</p>
        {places && places.length > 0 ? (
          <ul>{places.map((p, i) => <li key={i}>{p.name} <span className="muted">— {p.category}{p.rating ? ` · ⭐ ${p.rating}` : ''}</span></li>)}</ul>
        ) : <p className="muted">لا توجد أماكن محفوظة لهذه الدولة بعد.</p>}
      </Card>

      {phrases.length > 0 && (
        <Card>
          <h3>💬 عبارات المسافر</h3>
          <ul>{phrases.slice(0, 8).map((p, i) => <li key={i}>{p.phrase} <span className="muted">— {p.meaning_ar ?? ''} · 👍 {p.votes}</span></li>)}</ul>
        </Card>
      )}

      <Card>
        <h3>📱 تطبيقات مفيدة في {data.country.name_ar}</h3>
        <p className="muted">قائمة ثابتة — ليست نتائج بحث حية</p>
        <ul>{(data.extras?.apps ?? []).map((a) => <li key={a.name}><a href={a.url} target="_blank" rel="noreferrer">{a.name}</a> <span className="muted">— {a.purpose_ar}</span></li>)}</ul>
      </Card>

      <h2>✈️ تجارب {data.country.name_ar}</h2>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <select value={tripType} onChange={(e) => setTripType(e.target.value)} style={{ width: 'auto' }}>
          <option value="">كل الأنواع</option>
          <option value="عائلي">عائلي</option><option value="مغامرة">مغامرة</option><option value="ثقافي">ثقافي</option>
          <option value="شاطئ">شاطئ</option><option value="طعام">طعام</option><option value="تاريخي">تاريخي</option>
        </select>
        <select value={budget} onChange={(e) => setBudget(e.target.value)} style={{ width: 'auto' }}>
          <option value="">كل الميزانيات</option>
          <option value="اقتصادي">اقتصادي</option><option value="متوسط">متوسط</option><option value="فاخر">فاخر</option>
        </select>
        <select value={season} onChange={(e) => setSeason(e.target.value)} style={{ width: 'auto' }}>
          <option value="">كل الفصول</option>
          <option value="شتاء">شتاء</option><option value="ربيع">ربيع</option><option value="صيف">صيف</option><option value="خريف">خريف</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 'auto' }}>
          <option value="latest">الأحدث</option><option value="popular">الأكثر مشاهدة</option>
          <option value="top-rated">الأعلى تقييماً</option><option value="cheapest">الأرخص</option>
        </select>
      </div>
      <div className="grid">
        {data.experiences.map((e) => (
          <Card key={e.id}>
            <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
            <p className="muted">{e.users?.name ?? ''} · ⭐ {Number(e.rating_avg).toFixed(1)} · 👁 {Number(e.views_count).toLocaleString('en-US')}</p>
            <p>اقتصادي: ${e.economy_total ?? '—'} · فاخر: ${e.luxury_total ?? '—'}{e.days ? ` · ${e.days} أيام` : ''}</p>
          </Card>
        ))}
        {data.experiences.length === 0 && <p className="muted">لا توجد تجارب مطابقة للفلاتر بعد.</p>}
      </div>
      <p><Link href="/publish" className="btn btn-gold">＋ انشر تجربتك في {data.country.name_ar}</Link></p>
    </Shell>
  );
}
