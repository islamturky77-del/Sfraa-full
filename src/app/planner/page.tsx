'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { COUNTRIES } from '@/data/countries';
import s from './planner.module.css';

type PlanDay = {
  day: number; title: string; places: string[]; notes?: string;
  cost_usd?: number | null;
  source_experience_id?: string; source_experience_title?: string;
};
type BuiltPlan = {
  country_code: string; country_name?: string; days: number;
  budget_usd: number | null; tier: string; total_usd: number | null;
  estimate_partial?: boolean; within_budget?: boolean | null;
  source_experience_id: string; source_experience_title: string;
  sources?: { id: string; title: string }[];
  itinerary: PlanDay[];
};
type Alternative = {
  id: string; title: string; tier: string; days: number | null;
  rating_avg: number; total_usd: number | null;
};
type Suggestion = { code: string; name_ar: string; name_en: string; experience_count: number };
type SavedPlan = {
  id: string; country_code: string; days: number; budget_cents: number;
  tier: string | null; title: string | null; notes: string | null;
  plan_json: BuiltPlan | null; created_at: string;
};

function PlannerInner() {
  const searchParams = useSearchParams();
  const [country, setCountry] = useState((searchParams.get('country') ?? 'EG').toUpperCase());
  const [days, setDays] = useState(searchParams.get('days') ?? '3');
  const [budget, setBudget] = useState(searchParams.get('budget') ?? '300');
  const [tier, setTier] = useState('');
  const [built, setBuilt] = useState<BuiltPlan | null>(null);
  const [alternatives, setAlternatives] = useState<Alternative[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [emptyMsg, setEmptyMsg] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [mine, setMine] = useState<SavedPlan[]>([]);
  const [guest, setGuest] = useState(false);
  const [viewing, setViewing] = useState<SavedPlan | null>(null);
  const [building, setBuilding] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  // Real experience counts per country (public catalog) so the select can
  // put countries that actually have plans first.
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

  const countryOptions = useMemo(
    () =>
      [...COUNTRIES].sort(
        (a, b) =>
          (counts[b.code] ?? 0) - (counts[a.code] ?? 0) ||
          a.name_ar.localeCompare(b.name_ar, 'ar'),
      ),
    [counts],
  );

  const loadMine = () => {
    fetch('/api/planner')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) { setMine(d.trip_plans ?? []); setGuest(false); }
        else setGuest(true);
      })
      .catch(() => undefined);
  };
  useEffect(loadMine, []);

  const build = async (codeOverride?: string) => {
    const code = (codeOverride ?? country).toUpperCase();
    if (codeOverride) setCountry(code);
    setErr(''); setMsg(''); setEmptyMsg(''); setSuggestions([]); setBuilding(true);
    try {
      const r = await fetch('/api/planner', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'buildtripplan', country_code: code,
          days: Number(days), budget_usd: budget === '' ? undefined : Number(budget),
          tier: tier || undefined,
        }),
      });
      const d = await r.json();
      if (!d.ok) { setErr(d.error ?? 'تعذر بناء الخطة'); setBuilt(null); return; }
      if (d.empty || !d.plan) {
        setBuilt(null); setAlternatives([]);
        setEmptyMsg(d.message ?? 'لا توجد تجارب منشورة لهذه الدولة بعد.');
        setSuggestions(d.suggestions ?? []);
        return;
      }
      setBuilt(d.plan);
      setAlternatives(d.alternatives ?? []);
    } catch {
      setErr('تعذر الاتصال بالخادم');
    } finally {
      setBuilding(false);
    }
  };

  const save = async () => {
    if (!built) return;
    const r = await fetch('/api/planner', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'savetripplan',
        country_code: built.country_code, days: built.days,
        budget_cents: built.budget_usd !== null ? Math.round(built.budget_usd * 100) : 0,
        tier: built.tier,
        title: `رحلة ${built.country_name ?? built.country_code} — ${built.days} أيام`,
        plan_json: built,
      }),
    });
    const d = await r.json();
    if (!d.ok) { setErr(d.error ?? 'تعذر الحفظ — سجّل الدخول أولاً'); return; }
    setMsg('تم حفظ الخطة في خططك.');
    loadMine();
  };

  const remove = async (id: string) => {
    const r = await fetch(`/api/planner?id=${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.ok) { setMine(mine.filter((p) => p.id !== id)); if (viewing?.id === id) setViewing(null); }
    else setErr(d.error ?? 'تعذر الحذف');
  };

  const renderItinerary = (plan: BuiltPlan) => (
    <div className={s.timeline}>
      {plan.itinerary.map((d) => (
        <div key={d.day} className={s.dayCard}>
          <span className={s.dayBadge}>اليوم {d.day}</span>
          {typeof d.cost_usd === 'number' && <span className={s.dayCost}>≈ ${d.cost_usd}</span>}
          <b> {d.title}</b>
          {d.places.length > 0 && <p className="muted">📍 {d.places.join(' · ')}</p>}
          {d.notes && <p className="muted">💡 {d.notes}</p>}
          {d.source_experience_id && (
            <p className={s.daySource}>
              من تجربة: <Link href={`/experience/${d.source_experience_id}`}>{d.source_experience_title}</Link>
            </p>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <Shell>
      <div className={s.hero}>
        <h1>🧭 مخطط الرحلة الذكي</h1>
        <p>
          برنامج يوم بيوم مبني من تجارب مسافرين حقيقية في الدولة اللي تختارها،
          مرتّب حسب ميزانيتك وعدد أيامك وتقييم التجارب — من غير تسجيل دخول.
        </p>
        <p className={s.heroLinks}>
          <Link href="/map">🗺️ خريطة التجارب</Link>
          <Link href="/search">🔍 ابحث وفلتر التجارب</Link>
        </p>
      </div>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}

      <div className={s.formCard}>
        <div className={s.fieldRow}>
          <div>
            <label htmlFor="planner-country">الدولة</label>
            <select id="planner-country" value={country} onChange={(e) => setCountry(e.target.value)}>
              {countryOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name_ar}{counts[c.code] ? ` — ${counts[c.code]} تجربة` : ' — لا تجارب بعد'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="planner-days">عدد الأيام</label>
            <input id="planner-days" type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} />
          </div>
          <div>
            <label htmlFor="planner-budget">الميزانية ($)</label>
            <input id="planner-budget" type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} />
          </div>
          <div>
            <label htmlFor="planner-tier">الفئة</label>
            <select id="planner-tier" value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="">الأنسب لميزانيتي</option>
              <option value="economy">اقتصادية</option>
              <option value="luxury">فاخرة</option>
            </select>
          </div>
        </div>
        <p>
          <button className="btn btn-gold" onClick={() => build()} disabled={building}>
            {building ? 'جارٍ بناء خطتك…' : 'ابنِ خطتي'}
          </button>{' '}
          <Link href={`/country/${country}`} className="btn btn-ghost">صفحة الدولة</Link>{' '}
          <Link href={`/search?country=${country}&sort=top-rated`} className="btn btn-ghost">تجاربها الأعلى تقييمًا</Link>
        </p>
      </div>

      {emptyMsg && (
        <div className={s.empty}>
          <p>🧭 {emptyMsg}</p>
          {suggestions.length > 0 && (
            <p className={s.suggestRow}>
              {suggestions.map((sg) => (
                <button key={sg.code} type="button" className="btn btn-ghost" onClick={() => build(sg.code)}>
                  {sg.name_ar} ({sg.experience_count} تجربة)
                </button>
              ))}
            </p>
          )}
          <p className="muted">
            أو <Link href={`/country/${country}`}>شوف دليل الدولة</Link> (أماكن ومواصلات وعبارات)
            و<Link href="/publish"> انشر أول تجربة عنها</Link>.
          </p>
        </div>
      )}

      {built && (
        <>
          <div className={s.budget}>
            <div className={s.budgetItem}><span>الوجهة</span><b>{built.country_name ?? built.country_code}</b></div>
            <div className={s.budgetItem}><span>المدة</span><b>{built.days} أيام</b></div>
            <div className={s.budgetItem}><span>الفئة</span><b>{built.tier === 'luxury' ? 'فاخرة 👑' : 'اقتصادية 💰'}</b></div>
            {built.total_usd !== null && (
              <>
                <div className={s.budgetItem}>
                  <span>التكلفة التقديرية{built.estimate_partial ? ' (جزئية)' : ''}</span>
                  <b>${built.total_usd}</b>
                </div>
                <div className={s.budgetItem}><span>متوسط اليوم</span><b>${Math.round(built.total_usd / built.days)}</b></div>
              </>
            )}
            {built.budget_usd !== null && built.total_usd !== null && (
              <div className={s.budgetItem}>
                <span>{built.within_budget ? 'داخل ميزانيتك ✅' : 'فوق ميزانيتك ⚠️'}</span>
                <b>{built.within_budget ? `يتبقى $${built.budget_usd - built.total_usd}` : `+ $${built.total_usd - built.budget_usd}`}</b>
              </div>
            )}
          </div>

          <div className={s.planCard}>
            <h3>
              خطة {built.country_name ?? built.country_code} — {built.days} أيام ·{' '}
              {built.tier === 'luxury' ? 'فاخرة' : 'اقتصادية'}
              {built.total_usd !== null ? ` · ≈ $${built.total_usd}` : ''}
            </h3>
            <p className="muted">
              مبنية من {(built.sources?.length ?? 1)} تجربة حقيقية:{' '}
              {(built.sources ?? [{ id: built.source_experience_id, title: built.source_experience_title }]).map((src, i) => (
                <span key={src.id}>
                  {i > 0 ? ' · ' : ''}
                  <Link href={`/experience/${src.id}`}>{src.title}</Link>
                </span>
              ))}
            </p>
            {renderItinerary(built)}
            <p className="muted">التكاليف تقديرية من إجماليات التجارب المصدر مقسومة على أيامها — ليست أسعار حجز حية.</p>
            <p>
              <button className="btn btn-gold" onClick={save}>💾 احفظ هذه الخطة</button>{' '}
              <Link href={`/map?country=${built.country_code}`} className="btn btn-ghost">🗺️ شوفها على الخريطة</Link>
            </p>
          </div>

          {alternatives.length > 0 && (
            <>
              <h2 className={s.secTitle}>🔀 تجارب بديلة قريبة من ميزانيتك</h2>
              <div className={s.savedGrid}>
                {alternatives.map((a) => (
                  <div key={a.id} className={s.savedCard}>
                    <Link href={`/experience/${a.id}`}><b>{a.title}</b></Link>
                    <p className="muted">
                      {a.tier === 'luxury' ? 'فاخرة' : 'اقتصادية'}
                      {a.days ? ` · ${a.days} أيام` : ''} · ⭐ {Number(a.rating_avg).toFixed(1)}
                      {a.total_usd !== null ? ` · $${a.total_usd}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <h2 className={s.secTitle}>📋 خططي المحفوظة</h2>
      {mine.length === 0 ? (
        <p className="muted">
          {guest
            ? <>ابنِ خطتك وتصفحها من غير حساب — و<Link href="/auth">سجّل الدخول</Link> عشان تحفظها هنا.</>
            : 'لا توجد خطط محفوظة بعد — ابنِ خطتك الأولى واحفظها.'}
        </p>
      ) : (
        <div className={s.savedGrid}>
          {mine.map((p) => (
            <div key={p.id} className={s.savedCard}>
              <b>{p.title ?? `رحلة ${p.country_code}`}</b>
              <p className="muted">{p.country_code} · {p.days} أيام · ${(p.budget_cents / 100).toFixed(0)} · {p.tier ?? ''}</p>
              <p>
                <button className="btn btn-ghost" onClick={() => setViewing(p)}>عرض</button>{' '}
                <button className="btn btn-ghost" onClick={() => remove(p.id)}>حذف</button>
              </p>
            </div>
          ))}
        </div>
      )}
      {viewing && viewing.plan_json && (
        <div className={s.planCard}>
          <h3>{viewing.title ?? `رحلة ${viewing.country_code}`}</h3>
          {renderItinerary(viewing.plan_json)}
        </div>
      )}
    </Shell>
  );
}

export default function PlannerPage() {
  return (
    <Suspense fallback={<Shell><p className="muted">جارٍ تحميل المخطط…</p></Shell>}>
      <PlannerInner />
    </Suspense>
  );
}
