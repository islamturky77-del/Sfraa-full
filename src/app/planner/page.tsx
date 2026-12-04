'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';

type BuiltPlan = {
  country_code: string; days: number; budget_usd: number | null; tier: string; total_usd: number | null;
  source_experience_id: string; source_experience_title: string;
  itinerary: { day: number; title: string; places: string[]; notes?: string }[];
};
type SavedPlan = { id: string; country_code: string; days: number; budget_cents: number; tier: string | null; title: string | null; notes: string | null; plan_json: BuiltPlan | null; created_at: string };

export default function PlannerPage() {
  const [country, setCountry] = useState('EG');
  const [days, setDays] = useState('3');
  const [budget, setBudget] = useState('300');
  const [tier, setTier] = useState('');
  const [built, setBuilt] = useState<BuiltPlan | null>(null);
  const [mine, setMine] = useState<SavedPlan[]>([]);
  const [viewing, setViewing] = useState<SavedPlan | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const loadMine = () => {
    fetch('/api/planner')
      .then((r) => r.json())
      .then((d) => { if (d.ok) setMine(d.trip_plans ?? []); })
      .catch(() => undefined);
  };
  useEffect(loadMine, []);

  const build = async () => {
    setErr(''); setMsg('');
    const r = await fetch('/api/planner', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'buildtripplan', country_code: country, days: Number(days), budget_usd: Number(budget), tier: tier || undefined }),
    });
    const d = await r.json();
    if (!d.ok) { setErr(d.error ?? 'تعذر بناء الخطة'); setBuilt(null); return; }
    setBuilt(d.plan);
  };

  const save = async () => {
    if (!built) return;
    const r = await fetch('/api/planner', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'savetripplan',
        country_code: built.country_code, days: built.days,
        budget_cents: built.budget_usd !== null ? Math.round(built.budget_usd * 100) : 0,
        tier: built.tier, title: `رحلة ${built.country_code} — ${built.days} أيام`, plan_json: built,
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

  return (
    <Shell>
      <h1>🧭 خطّط رحلتك</h1>
      <p className="muted">نختار لك التجربة الأنسب لميزانيتك وعدد أيامك، ونبني لك برنامجاً يوماً بيوم من خطتها الاقتصادية أو الفاخرة.</p>
      <ErrorBox msg={err} />
      {msg && <div className="notice">{msg}</div>}
      <Card>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 140 }}><label>رمز الدولة</label><input value={country} onChange={(e) => setCountry(e.target.value.toUpperCase())} maxLength={2} /></div>
          <div style={{ flex: 1, minWidth: 140 }}><label>عدد الأيام</label><input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} /></div>
          <div style={{ flex: 1, minWidth: 140 }}><label>الميزانية ($)</label><input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <label>الفئة</label>
            <select value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="">الأنسب لميزانيتي</option><option value="economy">اقتصادية</option><option value="luxury">فاخرة</option>
            </select>
          </div>
        </div>
        <p><button className="btn" onClick={build}>ابنِ خطتي</button></p>
      </Card>

      {built && (
        <Card>
          <h3>خطة {built.country_code} — {built.days} أيام · {built.tier === 'luxury' ? 'فاخرة' : 'اقتصادية'} {built.total_usd !== null ? `· $${built.total_usd}` : ''}</h3>
          <p className="muted">مبنية على تجربة: <Link href={`/experience/${built.source_experience_id}`}>{built.source_experience_title}</Link></p>
          {built.itinerary.map((d) => (
            <div key={d.day}><b>اليوم {d.day}: {d.title}</b><p className="muted">{d.places.join(' · ')}{d.notes ? ` — ${d.notes}` : ''}</p></div>
          ))}
          <p><button className="btn btn-gold" onClick={save}>💾 احفظ هذه الخطة</button></p>
        </Card>
      )}

      <h2>📋 خططي المحفوظة</h2>
      {mine.length === 0 && <p className="muted">لا توجد خطط محفوظة بعد — سجّل الدخول وابنِ خطتك الأولى.</p>}
      <div className="grid">
        {mine.map((p) => (
          <Card key={p.id}>
            <b>{p.title ?? `رحلة ${p.country_code}`}</b>
            <p className="muted">{p.country_code} · {p.days} أيام · ${(p.budget_cents / 100).toFixed(0)} · {p.tier ?? ''}</p>
            <p>
              <button className="btn btn-ghost" onClick={() => setViewing(p)}>عرض</button>{' '}
              <button className="btn btn-ghost" onClick={() => remove(p.id)}>حذف</button>
            </p>
          </Card>
        ))}
      </div>
      {viewing && viewing.plan_json && (
        <Card>
          <h3>{viewing.title ?? `رحلة ${viewing.country_code}`}</h3>
          {viewing.plan_json.itinerary?.map((d) => (
            <div key={d.day}><b>اليوم {d.day}: {d.title}</b><p className="muted">{(d.places ?? []).join(' · ')}</p></div>
          ))}
        </Card>
      )}
    </Shell>
  );
}
