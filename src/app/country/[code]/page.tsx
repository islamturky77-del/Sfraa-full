'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { coverFor, experienceCoverFor } from '@/lib/images';
import { placePhotoFor } from '@/lib/placePhotos';
import { appInitials } from '@/lib/countryApps';
import { playPhrase, noSpeechMessage, deviceVoiceNote } from '@/lib/speak';
import styles from './country.module.css';

type Exp = { id: string; title: string; trip_type: string | null; season: string | null; days: number | null; economy_total: number | null; luxury_total: number | null; rating_avg: number; views_count: number; cover_image_url?: string | null; users?: { name: string } | null };

export default function CountryPage() {
  const params = useParams();
  const code = String(params.code ?? '').toUpperCase();
  const [data, setData] = useState<{ country: { name_ar: string; name_en: string; capital_ar: string | null; currency: string | null; population: number | null; languages: string[]; region: string | null }; experiences: Exp[]; extras: { facts: Record<string, unknown>; apps: { name: string; purpose_ar: string; url: string }[]; appGroups?: { key: string; icon: string; label_ar: string; label_en: string; apps: { name: string; purpose_ar: string; purpose_en: string; color: string; local: boolean; url: string }[] }[]; appsCurated?: boolean; appsTotal?: number }; following: boolean; followersCount: number } | null>(null);
  const [places, setPlaces] = useState<{ name: string; name_en: string | null; category: string; rating: number | null }[] | null>(null);
  const [placesNote, setPlacesNote] = useState('');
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
      .then((d) => { if (d.ok) { setPlaces(d.places); setPlacesNote(d.note ?? ''); } })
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
    const list = (places ?? []).filter((p) =>
      (!placeCat || p.category === placeCat) &&
      (!placeQuery.trim() || p.name.includes(placeQuery.trim())),
    );
    return [...list].sort((a, b) =>
      placeSort === 'name'
        ? a.name.localeCompare(b.name, 'ar')
        : (b.rating ?? 0) - (a.rating ?? 0),
    );
  }, [places, placeCat, placeQuery, placeSort]);

  if (err && !data) return <Shell><ErrorBox msg={err} /></Shell>;
  if (!data) return <Shell><p className="muted">جارٍ تحميل الدولة…</p></Shell>;
  const facts = data.extras?.facts ?? {};
  const heroImg = coverFor(code, null);
  const stats: { label: string; value: string }[] = [
    ...(data.country.capital_ar ? [{ label: 'العاصمة', value: data.country.capital_ar }] : []),
    ...(data.country.currency ? [{ label: 'العملة', value: data.country.currency }] : []),
    ...(data.country.population ? [{ label: 'السكان', value: Number(data.country.population).toLocaleString('en-US') }] : []),
    ...(data.country.region ? [{ label: 'المنطقة', value: data.country.region }] : []),
    { label: 'متابع', value: String(data.followersCount) },
    { label: 'تجربة', value: String(data.experiences.length) },
  ];
  return (
    <Shell>
      {/* ===== Hero ===== */}
      <section className={styles.hero}>
        {heroImg ? (
          <img src={heroImg} alt={data.country.name_ar} className={styles.heroImg} />
        ) : (
          <div className={styles.heroFallback} aria-hidden="true">🌍</div>
        )}
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroCode}>{code}</span>
          <h1 className={styles.heroTitle}>{data.country.name_ar}</h1>
          <p className={styles.heroSub}>{data.country.name_en}</p>
          <div className={styles.heroActions}>
            <button className={`btn btn-gold ${styles.followBtn}`} onClick={toggleFollow}>
              {data.following ? '✓ تتابع هذه الدولة' : '＋ تابع الدولة'}
            </button>
            <span className={styles.followers}>👥 {data.followersCount} متابع</span>
          </div>
        </div>
      </section>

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

      {/* ===== Famous places ===== */}
      <Card>
        <h3 className={styles.sectionTitle}>🗺️ أماكن مشهورة</h3>
        {placesNote && <p className="muted">{placesNote}</p>}
        {places === null ? (
          <p className="muted">جارٍ تحميل الأماكن…</p>
        ) : places.length > 0 ? (
          <>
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
                <option value="rating">★ الأعلى تقييماً</option>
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
                >{c}</button>
              ))}
            </div>
            {visiblePlaces.length > 0 ? (
              <div className={styles.placesGrid}>
                {visiblePlaces.map((p, i) => {
                  // A real, distinct <img> per place (Wikimedia, verified 200);
                  // hero image only as last resort when a place has no mapping.
                  const photo = placePhotoFor(p.name_en) ?? heroImg;
                  const failed = Boolean(imgFailed[p.name_en ?? p.name]);
                  return (
                    <article key={i} className={styles.placeCard}>
                      <div className={styles.placeImgWrap}>
                        {photo && !failed ? (
                          <img
                            src={photo}
                            alt={p.name}
                            className={styles.placeImg}
                            loading="lazy"
                            onError={() => setImgFailed((f) => ({ ...f, [p.name_en ?? p.name]: true }))}
                          />
                        ) : (
                          <div className={styles.placeImgError} role="alert">⚠️ تعذّر تحميل صورة هذا المكان</div>
                        )}
                        <span className={styles.placeCat}>{p.category}</span>
                      </div>
                      <div className={styles.placeBody}>
                        <b className={styles.placeName}>{p.name}</b>
                        {p.rating ? <span className={styles.rating}>★ {Number(p.rating).toFixed(1)}</span> : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="muted">لا توجد أماكن مطابقة لبحثك.</p>
            )}
          </>
        ) : <p className="muted">لا توجد أماكن محفوظة لهذه الدولة بعد.</p>}
      </Card>

      {/* ===== Phrases ===== */}
      {phrasesLoading ? (
        <section>
          <h3 className={styles.sectionTitle}>💬 عبارات المسافر</h3>
          <p className="muted">جارٍ تحميل العبارات…</p>
        </section>
      ) : phrases.length > 0 && (
        <section>
          <h3 className={styles.sectionTitle}>💬 عبارات المسافر</h3>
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
                  >🔊</button>
                </div>
                {p.meaning_ar ? <span className={styles.phraseMeaning}>{p.meaning_ar}</span> : null}
                <span className={styles.votes}>👍 {p.votes}</span>
              </article>
            ))}
          </div>
          {voiceNote && (
            <p role="status" style={{ background: '#fff7e0', border: '1px solid #e8c15a', color: '#7a5b00', borderRadius: 10, padding: '0.5rem 0.75rem', marginTop: '0.5rem' }}>
              {voiceNote}
            </p>
          )}
        </section>
      )}

      {/* ===== Apps ===== */}
      <Card>
        <h3 className={styles.sectionTitle}>📱 تطبيقات مفيدة في {data.country.name_ar}</h3>
        <p className="muted">قائمة مختارة حسب الدولة — ليست نتائج بحث حية</p>
        <p className={styles.appsBadge}>
          {data.extras?.appsCurated
            ? '✅ قائمة محلية لهذه الدولة'
            : '🌍 تطبيقات عالمية وإقليمية شائعة لهذه المنطقة'}
        </p>
        {(data.extras?.appGroups ?? []).length > 0 ? (
          (data.extras?.appGroups ?? []).map((g) => (
            <div key={g.key}>
              <h4 className={styles.appCatHead}>
                {g.icon} {g.label_ar}
                <span className={styles.appCatCount}>{g.apps.length} تطبيقات</span>
              </h4>
              <div className={styles.appsGrid}>
                {g.apps.map((a) => (
                  <article key={a.name} className={styles.appCard}>
                    <span className={styles.appIcon} style={{ background: a.color }} aria-hidden="true">{appInitials(a.name)}</span>
                    <div className={styles.appInfo}>
                      <b className={styles.appName} dir="ltr">{a.name}</b>
                      <span className={styles.appPurpose}>{a.purpose_ar}</span>
                      <span className={styles.appTag}>{a.local ? '⭐ محلي' : '🌍 عالمي'}</span>
                    </div>
                    <a className={`btn btn-gold ${styles.appOpen}`} href={a.url} target="_blank" rel="noreferrer">فتح التطبيق ↗</a>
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
                <a className={`btn btn-gold ${styles.appOpen}`} href={a.url} target="_blank" rel="noreferrer">فتح التطبيق ↗</a>
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">لا توجد تطبيقات مسجلة لهذه الدولة بعد.</p>
        )}
        <p className="muted">⭐ «محلي» = تطبيق محلي أو الأشهر استخدامًا داخل هذه الدولة نفسها · 🌍 «عالمي» = تطبيق دولي أو إقليمي يعمل في دول كثيرة. توفر أي تطبيق قد يختلف من مدينة لأخرى داخل الدولة — تأكد قبل السفر.</p>
      </Card>

      {/* ===== Experiences ===== */}
      <h2 className={styles.sectionTitle}>✈️ تجارب {data.country.name_ar}</h2>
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
                {cover ? (
                  <img src={cover} alt={e.title} className={styles.expImg} loading="lazy" />
                ) : (
                  <div className={styles.expImgFallback} aria-hidden="true">✈️</div>
                )}
                {e.days ? <span className={styles.daysBadge}>{e.days} أيام</span> : null}
                {e.trip_type ? <span className={styles.typeBadge}>{e.trip_type}</span> : null}
              </Link>
              <div className={styles.expBody}>
                <Link href={`/experience/${e.id}`} className={styles.expTitle}>{e.title}</Link>
                <p className={styles.expMeta}>
                  {e.users?.name ? `${e.users.name} · ` : ''}★ {Number(e.rating_avg).toFixed(1)} · 👁 {Number(e.views_count).toLocaleString('en-US')}
                </p>
                <p className={styles.expPrices}>
                  <span>اقتصادي: <b>${e.economy_total ?? '—'}</b></span>
                  <span>فاخر: <b>${e.luxury_total ?? '—'}</b></span>
                </p>
              </div>
            </article>
          );
        })}
        {data.experiences.length === 0 && <p className="muted">لا توجد تجارب مطابقة للفلاتر بعد.</p>}
      </div>
      <p><Link href="/publish" className="btn btn-gold">＋ انشر تجربتك في {data.country.name_ar}</Link></p>
    </Shell>
  );
}
