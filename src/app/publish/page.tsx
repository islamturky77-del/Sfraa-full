'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shell, ErrorBox } from '@/components/ui';
import { recordTaskEvent } from '@/lib/taskEvents';
import s from './publish.module.css';

/* ---------- ported verbatim from the public preview (renderPubForm /
   onCoverFile / cropTo / setCoverRatio / COVER_SIZES / onGalleryFiles /
   addGalleryFiles / renderGalMeta) — same sizes, limits and wording. --- */
const COVER_SIZES: Record<string, [number, number, string]> = {
  '169': [1200, 675, '16:9'],
  '43': [1200, 900, '4:3'],
  '11': [1080, 1080, '1:1'],
};
const GAL_SIZE = 800;
const GAL_MIN = 12;
const GAL_MAX = 30;
const MAX_PICK_MB = 15;

// Preview defaults used when the author leaves best/avoid/tip empty.
const DEFAULT_TIP = 'وثّق أسعارك الحقيقية كما دفعتها — هذا أكثر ما يفيد المسافرين بعدك.';
const DEFAULT_BEST = 'على مدار العام';
const DEFAULT_AVOID = 'لا تحجز أي شيء قبل مقارنة سعره هنا أولًا.';

type PlanDay = { title: string; places: string; notes: string };

type CountryOpt = { code: string; name_ar: string; name_en: string };
type Me = { id: string; role: string } | null;
type Photo = { id: number; dataUrl: string; url: string | null; uploading: boolean };
type Cover = { dataUrl: string; url: string | null; nat: string };

function PlanEditor({ label, days, setDays, tone }: { label: string; days: PlanDay[]; setDays: (d: PlanDay[]) => void; tone: 'eco' | 'lux' }) {
  const update = (i: number, patch: Partial<PlanDay>) => {
    const next = [...days];
    next[i] = { ...next[i], ...patch };
    setDays(next);
  };
  return (
    <div className={`${s.planEditor} ${tone === 'lux' ? s.planLux : ''}`}>
      <h3>{label}</h3>
      {days.map((d, i) => (
        <div key={i} className={s.dayCard}>
          <b>اليوم {i + 1}</b>
          <label>عنوان اليوم</label>
          <input value={d.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="مثال: أهرامات الجيزة والمتحف" />
          <label>الأماكن (مكان في كل سطر)</label>
          <textarea value={d.places} onChange={(e) => update(i, { places: e.target.value })} rows={3} placeholder={'أهرامات الجيزة\nالمتحف المصري الكبير\nخان الخليلي'} />
          <label>ملاحظات</label>
          <input value={d.notes} onChange={(e) => update(i, { notes: e.target.value })} placeholder="نصيحة أو تفصيلة" />
          <p><button className="btn btn-ghost" onClick={() => setDays(days.filter((_, j) => j !== i))}>حذف اليوم</button></p>
        </div>
      ))}
      <button className="btn btn-ghost" onClick={() => setDays([...days, { title: '', places: '', notes: '' }])}>＋ أضف يوماً</button>
    </div>
  );
}

const toPlan = (days: PlanDay[], tier: string, total: number | null) => ({
  tier,
  total_usd: total,
  days: days.map((d, i) => ({
    day: i + 1,
    title: d.title || `اليوم ${i + 1}`,
    places: d.places.split('\n').map((x) => x.trim()).filter(Boolean),
    notes: d.notes || undefined,
  })),
});

/** Preview's loadImgFile: image files only, ≤15MB, decoded via object URL. */
function loadImgFile(file: File): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!file || file.type.indexOf('image/') !== 0) { resolve(null); return; }
    if (file.size > MAX_PICK_MB * 1024 * 1024) { resolve(null); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

/** Preview's cropTo: smart centre-crop to W×H, JPEG — no stretching, no distortion. */
function cropTo(img: HTMLImageElement, W: number, H: number, q: number): Promise<{ dataUrl: string; blob: Blob | null }> {
  return new Promise((resolve) => {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const cx = cv.getContext('2d');
    if (!cx) { resolve({ dataUrl: '', blob: null }); return; }
    const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    cx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    cv.toBlob((blob) => resolve({ dataUrl: cv.toDataURL('image/jpeg', q), blob }), 'image/jpeg', q);
  });
}

/** Upload one cropped image through the shared /api/uploads route (sfraa-uploads bucket). */
async function uploadImage(blob: Blob, kind: 'cover' | 'experience'): Promise<string | null> {
  const fd = new FormData();
  fd.append('file', blob, kind === 'cover' ? 'cover.jpg' : 'photo.jpg');
  fd.append('kind', kind);
  try {
    const r = await fetch('/api/uploads', { method: 'POST', body: fd });
    const d = await r.json().catch(() => null) as { ok?: boolean; url?: string } | null;
    return d && d.ok && d.url ? d.url : null;
  } catch {
    return null;
  }
}

let photoSeq = 1;

export default function PublishPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | 'loading'>('loading');
  const [countries, setCountries] = useState<CountryOpt[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [country, setCountry] = useState('EG');
  const [city, setCity] = useState('');
  const [tripType, setTripType] = useState('');
  const [season, setSeason] = useState('');
  const [days, setDays] = useState('3');
  const [budgetTier, setBudgetTier] = useState('');
  const [ecoTotal, setEcoTotal] = useState('');
  const [luxTotal, setLuxTotal] = useState('');
  const [ecoDays, setEcoDays] = useState<PlanDay[]>([{ title: '', places: '', notes: '' }]);
  const [luxDays, setLuxDays] = useState<PlanDay[]>([{ title: '', places: '', notes: '' }]);
  const [tip, setTip] = useState('');
  const [best, setBest] = useState('');
  const [avoid, setAvoid] = useState('');
  // Cover + gallery (preview's PUB state)
  const [ratio, setRatio] = useState('169');
  const [cover, setCover] = useState<Cover | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const coverImgRef = useRef<HTMLImageElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);
  const galFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json().catch(() => null))
      .then((d: { ok?: boolean; user?: { id: string; role: string } } | null) => setMe(d && d.ok && d.user ? { id: d.user.id, role: d.user.role } : null))
      .catch(() => setMe(null));
    fetch('/api/catalog')
      .then((r) => r.json().catch(() => null))
      .then((d: { countries?: CountryOpt[] } | null) => {
        if (d && Array.isArray(d.countries)) setCountries(d.countries);
      })
      .catch(() => undefined);
  }, []);

  /** Preview's applyCover: re-crop to the chosen frame and upload the result. */
  const applyCover = async (img: HTMLImageElement) => {
    const cs = COVER_SIZES[ratio] ?? COVER_SIZES['169'];
    const { dataUrl, blob } = await cropTo(img, cs[0], cs[1], 0.86);
    if (!blob) return;
    setCover({ dataUrl, url: null, nat: `${img.naturalWidth}×${img.naturalHeight}` });
    setCoverUploading(true);
    const url = await uploadImage(blob, 'cover');
    setCoverUploading(false);
    if (url) {
      setCover((c) => (c && c.dataUrl === dataUrl ? { ...c, url } : c));
      setNote(`تمت إعادة تحجيم الكوفر فورًا إلى ${cs[0]}×${cs[1]} ✓`);
    } else {
      setErr('تعذّر رفع صورة الكوفر — حاول مرة أخرى');
    }
  };

  const onCoverFile = async (files: FileList | null) => {
    const f = files && files[0];
    if (!f) return;
    const img = await loadImgFile(f);
    if (!img) { setErr('اختر ملف صورة صالحًا (حتى 15MB)'); return; }
    coverImgRef.current = img;
    await applyCover(img);
  };

  /** Preview's setCoverRatio: switch frame, re-crop the kept original, re-upload. */
  const onRatio = async (k: string) => {
    if (ratio === k) return;
    setRatio(k);
    if (coverImgRef.current) {
      const cs = COVER_SIZES[k] ?? COVER_SIZES['169'];
      const { dataUrl, blob } = await cropTo(coverImgRef.current, cs[0], cs[1], 0.86);
      if (!blob) return;
      setCover({ dataUrl, url: null, nat: `${coverImgRef.current.naturalWidth}×${coverImgRef.current.naturalHeight}` });
      setCoverUploading(true);
      const url = await uploadImage(blob, 'cover');
      setCoverUploading(false);
      if (url) setCover((c) => (c && c.dataUrl === dataUrl ? { ...c, url } : c));
    }
  };

  /** Preview's addGalleryFiles: crop every photo to a uniform 800×800 and upload it. */
  const addGalleryFiles = async (files: File[]) => {
    if (!files.length) return;
    const room = GAL_MAX - photos.length;
    if (room <= 0) { setErr(`وصلت للحد الأقصى: ${GAL_MAX} صورة`); return; }
    const batch = files.slice(0, room);
    const staged: Photo[] = batch.map(() => ({ id: photoSeq++, dataUrl: '', url: null, uploading: true }));
    setPhotos((prev) => [...prev, ...staged]);
    await Promise.all(batch.map(async (f, i) => {
      const img = await loadImgFile(f);
      if (!img) {
        setPhotos((prev) => prev.filter((p) => p.id !== staged[i].id));
        return;
      }
      const { dataUrl, blob } = await cropTo(img, GAL_SIZE, GAL_SIZE, 0.82);
      setPhotos((prev) => prev.map((p) => (p.id === staged[i].id ? { ...p, dataUrl } : p)));
      if (!blob) return;
      const url = await uploadImage(blob, 'experience');
      setPhotos((prev) => prev.map((p) => (p.id === staged[i].id ? { ...p, url, uploading: false } : p)));
    }));
  };

  const onGalleryFiles = (files: FileList | null) => {
    if (!files) return;
    void addGalleryFiles(Array.prototype.slice.call(files));
  };

  const removePhoto = (id: number) => setPhotos((prev) => prev.filter((p) => p.id !== id));

  const readyPhotos = photos.filter((p) => p.url);
  useEffect(() => {
    if (readyPhotos.length >= GAL_MIN) setNote(`اكتمل الحد الأدنى — ${readyPhotos.length} صورة جاهزة 🎉`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyPhotos.length]);
  const pendingUploads = coverUploading || photos.some((p) => p.uploading);
  const canPublish =
    me !== 'loading' && me !== null && me.role === 'traveler' &&
    title.trim().length >= 3 && body.trim().length > 0 &&
    !!cover && !!cover.url && readyPhotos.length >= GAL_MIN && !pendingUploads && !busy;

  const missing: string[] = [];
  if (title.trim().length < 3) missing.push('عنوان من 3 أحرف على الأقل');
  if (!body.trim()) missing.push('نص التجربة');
  if (!cover || !cover.url) missing.push('صورة الكوفر');
  if (readyPhotos.length < GAL_MIN) missing.push(`${GAL_MIN - readyPhotos.length} صورة أخرى على الأقل`);
  if (pendingUploads) missing.push('انتظار انتهاء رفع الصور');

  const submit = async () => {
    if (!canPublish) return;
    setErr('');
    setBusy(true);
    try {
      const r = await fetch('/api/experiences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          body,
          country_code: country,
          city: city.trim() || undefined,
          tip: tip.trim() || DEFAULT_TIP,
          best_time: best.trim() || DEFAULT_BEST,
          avoid: avoid.trim() || DEFAULT_AVOID,
          trip_type: tripType || undefined,
          season: season || undefined,
          days: Number(days) || undefined,
          budget_tier: budgetTier || undefined,
          economy_total: ecoTotal ? Number(ecoTotal) : null,
          luxury_total: luxTotal ? Number(luxTotal) : null,
          economy_plan: toPlan(ecoDays, 'economy', ecoTotal ? Number(ecoTotal) : null),
          luxury_plan: toPlan(luxDays, 'luxury', luxTotal ? Number(luxTotal) : null),
          cover_image_url: cover?.url ?? undefined,
          images: readyPhotos.map((p) => p.url as string),
        }),
      });
      const d = await r.json();
      if (!d.ok) { setErr(d.error ?? 'تعذر النشر'); return; }
      recordTaskEvent('publish');
      router.push(`/experience/${d.experience.id}`);
    } catch {
      setErr('تعذر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  };

  const cs = COVER_SIZES[ratio] ?? COVER_SIZES['169'];
  const galPct = Math.min(100, Math.round((readyPhotos.length / GAL_MIN) * 100));
  const isTraveler = me !== 'loading' && me !== null && me.role === 'traveler';

  return (
    <Shell>
      <div className={s.hero}>
        <h1>✍️ انشر تجربة سفر</h1>
        <p>النشر متاح لحسابات المسافرين فقط. اكتب تجربتك الحقيقية، وأضف خطتك الاقتصادية والفاخرة يوماً بيوم.</p>
      </div>
      <ErrorBox msg={err} />
      {note && !err ? <p style={{ color: '#15803d', fontWeight: 700, margin: '.4rem 0' }}>{note}</p> : null}

      {me === 'loading' ? (
        <div className={s.section}><p>جارٍ التحميل…</p></div>
      ) : me === null ? (
        <div className={s.section}>
          <h3>✍️ نشر تجربة جديدة</h3>
          <p>النشر متاح للعضو «مسافر» فقط — سجّل الدخول أولاً لتوثيق رحلتك بصورها.</p>
          <p><button className="btn btn-gold" onClick={() => router.push('/auth')}>تسجيل الدخول</button></p>
        </div>
      ) : !isTraveler ? (
        <div className={s.section}>
          <h3>✍️ نشر تجربة جديدة</h3>
          <p>النشر متاح للعضو «مسافر» فقط — بدّل عضويتك من حسابك لتوثيق رحلتك بصورها.</p>
          <p><button className="btn btn-gold" onClick={() => router.push('/account')}>الذهاب إلى حسابي</button></p>
        </div>
      ) : (
        <>
          <div className={s.section}>
            <div className={s.secHead}><span className={s.step}>1</span><h2>تفاصيل التجربة</h2></div>
            <p style={{ color: '#6b7280', marginTop: 0 }}>املأ بيانات الرحلة وارفع صورها — الموقع يعيد تحجيم كل صورة تلقائيًا فور رفعها، فلا تقلق بشأن المقاسات أبدًا.</p>
            <label>عنوان التجربة</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="مثال: أسبوع بين المعابد والخريف" />
            <div className={s.fieldRow}>
              <div>
                <label>الدولة</label>
                <select value={country} onChange={(e) => setCountry(e.target.value)}>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>{c.name_ar}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>المدينة</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={40} placeholder="مثال: كيوتو" />
              </div>
            </div>
            <label>نص التجربة</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} placeholder="احكِ رحلتك: ماذا فعلت، ماذا أكلت، ماذا تنصح به…" />
            <div className={s.fieldRow}>
              <div>
                <label>نوع الرحلة</label>
                <select value={tripType} onChange={(e) => setTripType(e.target.value)}>
                  <option value="">—</option><option value="عائلي">عائلي</option><option value="مغامرة">مغامرة</option>
                  <option value="ثقافي">ثقافي</option><option value="شاطئ">شاطئ</option><option value="طعام">طعام</option><option value="تاريخي">تاريخي</option>
                </select>
              </div>
              <div>
                <label>الموسم</label>
                <select value={season} onChange={(e) => setSeason(e.target.value)}>
                  <option value="">—</option><option value="شتاء">شتاء</option><option value="ربيع">ربيع</option>
                  <option value="صيف">صيف</option><option value="خريف">خريف</option>
                </select>
              </div>
              <div>
                <label>عدد الأيام</label>
                <input type="number" min={1} max={60} value={days} onChange={(e) => setDays(e.target.value)} />
              </div>
              <div>
                <label>فئة الميزانية</label>
                <select value={budgetTier} onChange={(e) => setBudgetTier(e.target.value)}>
                  <option value="">—</option><option value="اقتصادي">اقتصادي</option><option value="متوسط">متوسط</option><option value="فاخر">فاخر</option>
                </select>
              </div>
            </div>
            <div className={s.fieldRow}>
              <div>
                <label>التكلفة الاقتصادية الإجمالية ($)</label>
                <input type="number" min={0} value={ecoTotal} onChange={(e) => setEcoTotal(e.target.value)} placeholder="156" />
              </div>
              <div>
                <label>التكلفة الفاخرة الإجمالية ($)</label>
                <input type="number" min={0} value={luxTotal} onChange={(e) => setLuxTotal(e.target.value)} placeholder="980" />
              </div>
            </div>
          </div>

          <div className={s.section}>
            <div className={s.secHead}><span className={s.step}>2</span><h2>نصائح ذهبية للمسافرين</h2></div>
            <label>نصيحة ذهبية</label>
            <input value={tip} onChange={(e) => setTip(e.target.value)} maxLength={110} placeholder="أهم نصيحة من رحلتك…" />
            <div className={s.fieldRow}>
              <div>
                <label>أفضل وقت للزيارة</label>
                <input value={best} onChange={(e) => setBest(e.target.value)} maxLength={60} placeholder="مثال: على مدار العام" />
              </div>
              <div>
                <label>خطأ تجنّبه</label>
                <input value={avoid} onChange={(e) => setAvoid(e.target.value)} maxLength={110} placeholder="مثال: لا تحجز قبل مقارنة الأسعار" />
              </div>
            </div>
          </div>

          <div className={s.section}>
            <div className={s.secHead}><span className={s.step}>3</span><h2>صور التجربة</h2></div>
            <p style={{ color: '#6b7280', marginTop: 0 }}>الموقع يعيد تحجيم كل صورة تلقائيًا فور رفعها، فلا تقلق بشأن المقاسات أبدًا.</p>

            <label>🖼️ كوفر التجربة</label>
            <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', margin: '.4rem 0 .8rem' }} role="group" aria-label="إطار الكوفر">
              {Object.keys(COVER_SIZES).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`btn ${ratio === k ? 'btn-gold' : 'btn-ghost'}`}
                  onClick={() => void onRatio(k)}
                >
                  {COVER_SIZES[k][2]} · {COVER_SIZES[k][0]}×{COVER_SIZES[k][1]}
                </button>
              ))}
            </div>
            <div
              style={{ border: '2px dashed #c4b5fd', borderRadius: '.8rem', padding: '1.2rem', textAlign: 'center', cursor: 'pointer', background: 'var(--surface-muted)', color: 'var(--text-primary)' }}
              onClick={() => coverFileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void onCoverFile(e.dataTransfer.files); }}
            >
              <div style={{ fontSize: '1.6rem' }}>🖼️</div>
              <b>اضغط أو اسحب صورة الكوفر هنا</b>
              <p style={{ color: '#6b7280', margin: '.3rem 0 0' }}>
                أي مقاس مقبول — صورة صغيرة أو ضخمة من الكاميرا — والموقع يقصّها ويعيد تحجيمها فورًا إلى إطار {cs[2]} ({cs[0]}×{cs[1]}) بجودة عالية ومن غير أي تشويه.
              </p>
              <input
                ref={coverFileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => { void onCoverFile(e.target.files); e.target.value = ''; }}
              />
            </div>
            {cover && cover.dataUrl ? (
              <div style={{ marginTop: '.8rem' }}>
                <div style={{ position: 'relative', borderRadius: '.8rem', overflow: 'hidden', aspectRatio: `${cs[0]} / ${cs[1]}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cover.dataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  <span style={{ position: 'absolute', top: '.5rem', insetInlineStart: '.5rem', background: '#15803d', color: '#fff', borderRadius: '999px', padding: '.15rem .6rem', fontSize: '.85rem', fontWeight: 700 }}>
                    ✓ {coverUploading ? 'جارٍ الرفع…' : 'جاهز للنشر'} · {cs[0]}×{cs[1]}
                  </span>
                </div>
                <p style={{ color: '#6b7280', fontSize: '.9rem' }}>
                  مقاس الصورة الأصلية: <b dir="ltr">{cover.nat}</b> ← بعد إعادة التحجيم التلقائية: <b dir="ltr">{cs[0]}×{cs[1]}</b> · قصّ وسطي ذكي — بلا تمديد وبلا تشويه
                </p>
              </div>
            ) : null}

            <label style={{ marginTop: '1.2rem', display: 'block' }}>📸 صور التجربة — الحد الأدنى {GAL_MIN} صورة</label>
            <div
              style={{ border: '2px dashed #c4b5fd', borderRadius: '.8rem', padding: '1.2rem', textAlign: 'center', cursor: 'pointer', background: 'var(--surface-muted)', color: 'var(--text-primary)' }}
              onClick={() => galFileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onGalleryFiles(e.dataTransfer.files); }}
            >
              <div style={{ fontSize: '1.6rem' }}>🎞️</div>
              <b>اضغط أو اسحب صور رحلتك هنا — اخترها كلها مرة واحدة</b>
              <p style={{ color: '#6b7280', margin: '.3rem 0 0' }}>
                كل الصور تُعاد معالجتها تلقائيًا إلى مقاس موحّد {GAL_SIZE}×{GAL_SIZE}، وتُعرض داخل تجربتك في «عجلة الذكريات» الدوّارة.
              </p>
              <input
                ref={galFileRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => { onGalleryFiles(e.target.files); e.target.value = ''; }}
              />
            </div>
            <div style={{ marginTop: '.8rem' }}>
              <div style={{ fontWeight: 700, color: readyPhotos.length >= GAL_MIN ? '#15803d' : 'inherit' }}>
                📸 <b>{readyPhotos.length}</b> / {GAL_MIN} صور كحد أدنى
                {readyPhotos.length >= GAL_MIN ? ' — ✓ اكتمل العدد المطلوب' : <> — أضف <b>{GAL_MIN - readyPhotos.length}</b> صورة أخرى على الأقل</>}
              </div>
              <div style={{ height: '8px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden', margin: '.4rem 0' }}>
                <i style={{ display: 'block', height: '100%', width: `${galPct}%`, background: '#d4af37' }} />
              </div>
              {photos.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: '.5rem' }}>
                  {photos.map((p, i) => (
                    <div key={p.id} style={{ position: 'relative', borderRadius: '.5rem', overflow: 'hidden', aspectRatio: '1 / 1', background: '#ede9fe' }}>
                      {p.dataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={p.dataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: p.uploading ? 0.5 : 1 }} />
                      ) : null}
                      <span style={{ position: 'absolute', bottom: '2px', insetInlineStart: '4px', background: 'rgba(0,0,0,.55)', color: '#fff', borderRadius: '999px', padding: '0 .4rem', fontSize: '.75rem' }}>
                        {p.uploading ? '…' : i + 1}
                      </span>
                      <button
                        type="button"
                        aria-label="حذف الصورة"
                        onClick={() => removePhoto(p.id)}
                        style={{ position: 'absolute', top: '2px', insetInlineEnd: '2px', background: 'rgba(0,0,0,.6)', color: '#fff', border: 'none', borderRadius: '50%', width: '22px', height: '22px', cursor: 'pointer', lineHeight: 1 }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className={s.plansGrid}>
            <PlanEditor label="💰 الخطة الاقتصادية" days={ecoDays} setDays={setEcoDays} tone="eco" />
            <PlanEditor label="👑 الخطة الفاخرة" days={luxDays} setDays={setLuxDays} tone="lux" />
          </div>
          <p className={s.submitRow}>
            <button className="btn btn-gold" onClick={submit} disabled={!canPublish}>{busy ? 'جارٍ النشر…' : '🚀 انشر التجربة'}</button>
          </p>
          {!canPublish && missing.length > 0 ? (
            <p style={{ color: '#6b7280', fontSize: '.9rem' }}>لإتمام النشر ينقصك: {missing.join('، ')}.</p>
          ) : null}
        </>
      )}
    </Shell>
  );
}
