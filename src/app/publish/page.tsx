'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shell, ErrorBox } from '@/components/ui';
import s from './publish.module.css';

type PlanDay = { title: string; places: string; notes: string };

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
    places: d.places.split('\n').map((s) => s.trim()).filter(Boolean),
    notes: d.notes || undefined,
  })),
});

export default function PublishPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [country, setCountry] = useState('EG');
  const [tripType, setTripType] = useState('');
  const [season, setSeason] = useState('');
  const [days, setDays] = useState('3');
  const [budgetTier, setBudgetTier] = useState('');
  const [ecoTotal, setEcoTotal] = useState('');
  const [luxTotal, setLuxTotal] = useState('');
  const [ecoDays, setEcoDays] = useState<PlanDay[]>([{ title: '', places: '', notes: '' }]);
  const [luxDays, setLuxDays] = useState<PlanDay[]>([{ title: '', places: '', notes: '' }]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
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
          trip_type: tripType || undefined,
          season: season || undefined,
          days: Number(days) || undefined,
          budget_tier: budgetTier || undefined,
          economy_total: ecoTotal ? Number(ecoTotal) : null,
          luxury_total: luxTotal ? Number(luxTotal) : null,
          economy_plan: toPlan(ecoDays, 'economy', ecoTotal ? Number(ecoTotal) : null),
          luxury_plan: toPlan(luxDays, 'luxury', luxTotal ? Number(luxTotal) : null),
        }),
      });
      const d = await r.json();
      if (!d.ok) { setErr(d.error ?? 'تعذر النشر'); return; }
      router.push(`/experience/${d.experience.id}`);
    } catch {
      setErr('تعذر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <div className={s.hero}>
        <h1>✍️ انشر تجربة سفر</h1>
        <p>النشر متاح لحسابات المسافرين فقط. اكتب تجربتك الحقيقية، وأضف خطتك الاقتصادية والفاخرة يوماً بيوم.</p>
      </div>
      <ErrorBox msg={err} />
      <div className={s.section}>
        <div className={s.secHead}><span className={s.step}>1</span><h2>تفاصيل التجربة</h2></div>
        <label>عنوان التجربة</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: القاهرة لأول مرة" />
        <label>رمز الدولة (حرفان)</label>
        <input value={country} onChange={(e) => setCountry(e.target.value.toUpperCase())} maxLength={2} placeholder="EG" />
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
            <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} />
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
      <div className={s.plansGrid}>
        <PlanEditor label="💰 الخطة الاقتصادية" days={ecoDays} setDays={setEcoDays} tone="eco" />
        <PlanEditor label="👑 الخطة الفاخرة" days={luxDays} setDays={setLuxDays} tone="lux" />
      </div>
      <p className={s.submitRow}><button className="btn btn-gold" onClick={submit} disabled={busy}>{busy ? 'جارٍ النشر…' : 'انشر التجربة'}</button></p>
    </Shell>
  );
}
