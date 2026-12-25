'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { flagEmoji } from '@/lib/reelEdit';
import s from './compare.module.css';

export type CompareCountry = {
  code: string; nameAr: string; nameEn: string; capitalAr: string | null;
  currency: string | null; currencySymbol: string | null; languages: string[];
  region: string | null; callingCode: string | null; timezone: string | null; lat: number | null; lng: number | null;
  familyExpCount: number;
  image: string | null; expCount: number; avgRating: number | null; totalViews: number;
  dailyEco: number | null; dailyLux: number | null; costSamples: number;
  bestTime: string | null; season: string | null; tripTypes: string[]; cities: string[];
  tips: string[]; topExp: { id: string; title: string; image: string | null; views: number; rating: number | null }[];
  placesCount: number | null; topPlaces: string[];
  reels: { id: string; caption: string; category: string | null; video: string | null; poster: string | null; views: number }[];
  culture: { title: string; cat: string }[]; scamAlerts: string[];
  reelsCount: number; transport: string[]; transportWarn: string | null; apps: string[];
  visaEG: string; visaSA: string;
};

const VISA_AR: Record<string, string> = {
  free: 'بدون فيزا مسبقة', arrival: 'فيزا عند الوصول', evisa: 'فيزا إلكترونية',
  prior: 'فيزا مسبقة', unknown: 'غير مؤكدة — تحقق رسميًا',
};
const INTERESTS = ['شاطئ', 'طعام', 'مغامرة', 'ثقافي', 'تاريخي', 'عائلي', 'اقتصادي', 'طبيعة', 'مدينة'];
const money = (v: number | null) => (v == null ? 'لا بيانات كافية' : `$${Math.round(v)}`);
// Arabic labels for raw DB values (seasons / trip types / categories).
const LABEL_AR: Record<string, string> = {
  spring: 'الربيع', summer: 'الصيف', autumn: 'الخريف', fall: 'الخريف', winter: 'الشتاء',
  kids: 'أطفال', family: 'عائلي', youth: 'شبابي', couple: 'رومانسي', solo: 'منفرد',
  friends: 'أصدقاء', honeymoon: 'شهر عسل', adventure: 'مغامرة', beach: 'شاطئ',
  cultural: 'ثقافي', culture: 'ثقافة', history: 'تاريخي', historical: 'تاريخي',
  food: 'طعام', nature: 'طبيعة', city: 'مدينة', shopping: 'تسوق', luxury: 'فاخر',
  budget: 'اقتصادي', economy: 'اقتصادي', business: 'أعمال', religious: 'ديني',
  art: 'فن', music: 'موسيقى', festival: 'مهرجانات', tradition: 'تقاليد',
};
const arLabel = (v: string | null | undefined) =>
  !v ? v : LABEL_AR[v.trim().toLowerCase()] ?? v;

function Selector({ label, value, countries, onChange }: {
  label: string; value: string; countries: CompareCountry[]; onChange: (c: string) => void;
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const cur = countries.find((c) => c.code === value);
  const list = countries.filter((c) =>
    !q || c.nameAr.includes(q) || c.nameEn.toLowerCase().includes(q.toLowerCase()) || c.code === q.toUpperCase(),
  ).slice(0, 30);
  return (
    <div className={s.selector}>
      <label>{label}</label>
      <button type="button" className={s.selectorBtn} onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className={s.flag}>{flagEmoji(value)}</span>
        <span><b>{cur?.nameAr}</b><small>{cur?.capitalAr ?? ''}</small></span>
        <span aria-hidden>⌄</span>
      </button>
      {open && (
        <div className={s.dropdown}>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن دولة…" aria-label="بحث دولة" />
          <div className={s.options}>
            {list.map((c) => (
              <button key={c.code} type="button" onClick={() => { onChange(c.code); setOpen(false); setQ(''); }}>
                <span>{flagEmoji(c.code)}</span> {c.nameAr}
              </button>
            ))}
            {!list.length && <p>لا نتائج</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function Bar({ label, icon, a, b, fmt, lowerWins, aName, bName }: {
  label: string; icon: string; a: number | null; b: number | null;
  fmt: (v: number | null) => string; lowerWins?: boolean; aName: string; bName: string;
}) {
  // No winner badge when the displayed values tie (e.g. 4.6 vs 4.6).
  const winner = a == null || b == null || fmt(a) === fmt(b) ? null : (lowerWins ? a < b : a > b) ? 'a' : 'b';
  const max = Math.max(a ?? 0, b ?? 0, 1);
  return (
    <div className={s.barRow}>
      <div className={s.barLabel}><span aria-hidden>{icon}</span> {label}</div>
      <div className={s.barSide}>
        <small className={s.barWho}>{aName}</small>
        <b className={winner === 'a' ? s.win : ''}>{fmt(a)}{winner === 'a' && <span className={s.badge}>🏆 الفائز</span>}</b>
        <div className={s.track}><i style={{ width: `${((a ?? 0) / max) * 100}%` }} /></div>
      </div>
      <div className={`${s.barSide} ${s.barSideB}`}>
        <small className={s.barWho}>{bName}</small>
        <b className={winner === 'b' ? s.win : ''}>{fmt(b)}{winner === 'b' && <span className={s.badge}>🏆 الفائز</span>}</b>
        <div className={s.track}><i className={s.trackB} style={{ width: `${((b ?? 0) / max) * 100}%` }} /></div>
      </div>
    </div>
  );
}

export default function CompareClient({ countries, initialA, initialB }: {
  countries: CompareCountry[]; initialA: string; initialB: string;
}) {
  const [aCode, setACode] = useState(initialA);
  const [bCode, setBCode] = useState(initialB === initialA ? 'SA' : initialB);
  const [budget, setBudget] = useState(500);
  const [days, setDays] = useState(5);
  const [interest, setInterest] = useState('');
  const [vote, setVote] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [swapping, setSwapping] = useState(false);

  const A = countries.find((c) => c.code === aCode) ?? countries[0];
  const B = countries.find((c) => c.code === bCode) ?? countries[1];
  const pairKey = [aCode, bCode].sort().join('-');

  useEffect(() => {
    const url = `/compare?a=${aCode}&b=${bCode}`;
    window.history.replaceState(null, '', url);
    setVote(localStorage.getItem(`sfraa-compare-vote-${pairKey}`));
  }, [aCode, bCode, pairKey]);

  // Fair score: only components with real data count, normalized to 100,
  // so a country with no published experiences is not punished for missing
  // data — it shows «لسه بنجمع بياناتها» with a data-confidence label.
  const score = (c: CompareCountry) => {
    let got = 0, max = 0; const why: string[] = [];
    if (c.dailyEco != null) {
      max += 35;
      const total = c.dailyEco * days;
      if (total <= budget) { got += 35; why.push(`ميزانيتك تكفي تقريبًا (${money(total)} لـ${days} أيام اقتصادية، من ${c.costSamples} تجربة)`); }
      else { got += Math.max(0, 35 - (total - budget) / 50); why.push(`أغلى من ميزانيتك (تقريبًا ${money(total)}، من ${c.costSamples} تجربة)`); }
    }
    if (c.expCount > 0 || c.placesCount) {
      max += 35;
      got += Math.min(20, c.expCount * 2) + Math.min(15, (c.placesCount ?? 0) * 0.6);
      if (c.expCount) why.push(`${c.expCount} تجربة مسافرين منشورة`);
      if (c.placesCount) why.push(`${c.placesCount} مكان مشهور موثق`);
    }
    if (c.avgRating) { max += 15; got += (c.avgRating / 5) * 15; why.push(`متوسط تقييم التجارب ${c.avgRating.toFixed(1)}`); }
    if (interest && (c.tripTypes.length || c.reels.length)) {
      max += 15;
      if (c.tripTypes.some((t) => arLabel(t) === interest || t.includes(interest)) || c.reels.some((r) => arLabel(r.category) === interest)) {
        got += 15; why.push(`فيها محتوى ${interest}`);
      }
    }
    const confidence = max >= 70 ? 'عالية' : max >= 40 ? 'متوسطة' : max > 0 ? 'منخفضة' : null;
    return { sc: max ? Math.round((got / max) * 100) : null, why, confidence };
  };
  const sa = useMemo(() => score(A), [A, budget, days, interest]); // eslint-disable-line
  const sb = useMemo(() => score(B), [B, budget, days, interest]); // eslint-disable-line
  const winner = sa.sc == null || sb.sc == null || sa.sc === sb.sc ? null : sa.sc > sb.sc ? A : B;

  const doVote = (code: string) => {
    localStorage.setItem(`sfraa-compare-vote-${pairKey}`, code);
    setVote(code); setMsg('اتسجل صوتك على جهازك. التصويت المجتمعي الكامل هيتفعل مع قاعدة البيانات.');
  };
  const share = async () => {
    const url = `${location.origin}/compare?a=${aCode}&b=${bCode}`;
    try {
      if (navigator.share) await navigator.share({ title: `${A.nameAr} ضد ${B.nameAr} | Sfraa`, url });
      else { await navigator.clipboard.writeText(url); setMsg('اتنسخ رابط المقارنة'); }
    } catch { /* cancelled */ }
  };

  const shareCard = () => {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    const x = cv.getContext('2d'); if (!x) return;
    x.fillStyle = '#14575a'; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = '#fbf6ec'; x.textAlign = 'center';
    x.font = 'bold 64px sans-serif'; x.fillText('دولة ضد دولة', 540, 150);
    x.font = 'bold 92px sans-serif';
    x.fillText(`${flagEmoji(A.code)} ${A.nameAr}`, 540, 380);
    x.fillStyle = '#f0b27a'; x.fillText('VS', 540, 540);
    x.fillStyle = '#fbf6ec'; x.fillText(`${flagEmoji(B.code)} ${B.nameAr}`, 540, 700);
    x.font = 'bold 72px sans-serif';
    x.fillText(`${sa.sc ?? '—'}  —  ${sb.sc ?? '—'}`, 540, 900);
    x.font = '44px sans-serif';
    x.fillText(winner ? `الأنسب لك: ${winner.nameAr}` : sa.sc == null || sb.sc == null ? 'لسه بنجمع البيانات' : 'تعادل!', 540, 1020);
    x.fillText('Sfraa · قارن أي دولتين', 540, 1220);
    const a = document.createElement('a');
    a.download = `sfraa-compare-${aCode}-${bCode}.png`;
    a.href = cv.toDataURL('image/png'); a.click();
    setMsg('اتحملت بطاقة المشاركة');
  };

  const panel = (c: CompareCountry, sc: { sc: number | null; why: string[]; confidence: string | null }) => (
    <article className={s.panel}>
      {c.image && <img src={c.image} alt={c.nameAr} />}
      <h2>{flagEmoji(c.code)} {c.nameAr}</h2>
      <p className={s.meta}>{c.capitalAr ?? '—'} · {c.currency ?? '—'}{c.currencySymbol ? ` (${c.currencySymbol})` : ''} · {c.languages.join('، ') || '—'}</p>
      <div className={s.score}>{sc.sc ?? '—'}<small>{sc.sc == null ? 'لسه بنجمع بياناتها — مفيش تجارب منشورة كفاية للحكم' : `نقطة ملاءمة لك · ثقة البيانات ${sc.confidence}`}</small></div>
      <ul>{sc.why.map((w) => <li key={w}>{w}</li>)}</ul>
      <div className={s.ctas}>
        <Link className="btn" href={`/planner?country=${c.code}&days=${days}&budget=${budget}`}>انسخ رحلة هنا</Link>
        <Link className="btn btn-ghost" href={`/country/${c.code}`}>صفحة الدولة</Link>
      </div>
      <button type="button" className={vote === c.code ? 'btn' : 'btn btn-ghost'} onClick={() => doVote(c.code)}>
        {vote === c.code ? '✓ صوتك هنا' : `صوّت لـ${c.nameAr}`}
      </button>
    </article>
  );

  const facts = (c: CompareCountry) => (
    <div className={s.facts}>
      <p>🛂 للمصريين: <b>{VISA_AR[c.visaEG]}</b> · للسعوديين: <b>{VISA_AR[c.visaSA]}</b></p>
      <p>🌤️ أفضل وقت من التجارب: <b>{arLabel(c.bestTime ?? c.season) ?? 'لا بيانات كافية'}</b></p>
      <p>🏙️ مدن في التجارب: {c.cities.join('، ') || 'لا بيانات بعد'}</p>
      <p>🎒 أنواع رحلات: {c.tripTypes.map((t) => arLabel(t)).join('، ') || 'لا بيانات بعد'}</p>
      <p>🏛️ أماكن موثقة: {c.placesCount ?? 'لا بيانات موثقة بعد'}{c.topPlaces.length ? ` — ${c.topPlaces.join('، ')}` : ''}</p>
      {c.culture.map((x) => <p key={x.title}>🎭 {arLabel(x.cat)}: {x.title}</p>)}
      {c.tips.map((t) => <p key={t}>💡 {t}</p>)}
      {c.scamAlerts.map((t) => <p key={t}>🛡️ تنبيه نصب: {t}</p>)}
      <p>🕐 المنطقة الزمنية: <b>{c.timezone ?? 'غير متاحة'}</b> · 📞 كود الاتصال {c.callingCode ?? '—'}</p>
      <p>🚇 المواصلات: {c.transport.length ? c.transport.join(' · ') : 'لا بيانات مواصلات موثقة بعد'}</p>
      {c.transportWarn && <p>⚠️ {c.transportWarn}</p>}
      <p>📱 تطبيقات مفيدة وإنترنت: {c.apps.join('، ') || 'لا بيانات بعد'}</p>
      <p>👨‍👩‍👧 راحة العائلة: {c.familyExpCount > 0 ? `فيه ${c.familyExpCount} تجربة عائلية/أطفال منشورة` : 'لا تجارب عائلية كافية بعد للحكم'}</p>
    </div>
  );

  const faceOff = (c: CompareCountry) => (
    <div className={s.faceCol}>
      <h3>{flagEmoji(c.code)} {c.nameAr}</h3>
      {c.reels.length ? c.reels.map((r) => (
        <Link key={r.id} href="/reels" className={s.reelCard}>
          {r.poster && <img src={r.poster} alt="" />}
          <span>{r.caption}</span><small>{r.views.toLocaleString('ar-EG')} مشاهدة</small>
        </Link>
      )) : c.topExp.length ? c.topExp.map((e) => (
        <Link key={e.id} href={`/experience/${e.id}`} className={s.reelCard}>
          {e.image && <img src={e.image} alt="" />}
          <span>{e.title}</span><small>{e.views.toLocaleString('ar-EG')} مشاهدة</small>
        </Link>
      )) : <p>لسه مفيش ريلز أو تجارب من الدولة دي. كن أول واحد ينشر!</p>}
    </div>
  );

  return (
    <main className={s.wrap}>
      <header className={s.head}>
        <h1>⚔️ دولة ضد دولة</h1>
        <p>غيّر الدولتين براحتك وقارن بالبيانات الحقيقية من تجارب مسافرين Sfraa. الأرقام تقديرية من التجارب المنشورة، و«لا بيانات كافية» معناها لسه مفيش تجارب كفاية.</p>
      </header>

      <section className={`${s.hero} ${swapping ? s.swapping : ''}`} aria-label="مواجهة الدولتين">
        {[A, B].map((c, i) => (
          <div key={c.code + i} className={s.heroSide}>
            {c.image && <img src={c.image} alt={c.nameAr} />}
            <div className={s.heroShade} />
            <div className={s.heroText}><span>{flagEmoji(c.code)}</span><b>{c.nameAr}</b><small>{c.capitalAr ?? ''}</small></div>
          </div>
        ))}
        <div className={s.heroVs}>VS</div>
      </section>

      <div className={s.stickyScore} role="status">
        <span>{flagEmoji(A.code)} {A.nameAr} <b>{sa.sc ?? '—'}</b></span>
        <span className={s.stickyMid}>{winner ? `🏆 ${winner.nameAr}` : sa.sc == null || sb.sc == null ? 'بيانات ناقصة' : 'تعادل'}</span>
        <span><b>{sb.sc ?? '—'}</b> {B.nameAr} {flagEmoji(B.code)}</span>
      </div>

      <section className={s.pickers} aria-label="اختيار الدولتين">
        <Selector label="الدولة الأولى" value={aCode} countries={countries} onChange={setACode} />
        <button type="button" className={s.swap} aria-label="بدّل الدولتين"
          onClick={() => { setSwapping(true); setTimeout(() => { setACode(bCode); setBCode(aCode); setSwapping(false); }, 220); }}>⇄</button>
        <Selector label="الدولة الثانية" value={bCode} countries={countries} onChange={setBCode} />
      </section>
      {aCode === bCode && <p className={s.warn}>اخترت نفس الدولة مرتين — غيّر واحدة عشان المقارنة تبقى مفيدة.</p>}

      <section className={s.inputs} aria-label="تفضيلاتك">
        <label>💰 ميزانيتك بالدولار<input type="number" min={50} step={50} value={budget} onChange={(e) => setBudget(Math.max(0, +e.target.value))} /></label>
        <label>📅 عدد الأيام<input type="number" min={1} max={60} value={days} onChange={(e) => setDays(Math.max(1, +e.target.value))} /></label>
        <label>❤️ اهتمامك
          <select value={interest} onChange={(e) => setInterest(e.target.value)}>
            <option value="">الكل</option>
            {INTERESTS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-ghost" onClick={share}>🔗 شارك المقارنة</button>
        <button type="button" className="btn btn-ghost" onClick={shareCard}>🖼️ بطاقة مشاركة</button>
      </section>
      {msg && <p className={s.msg} role="status">{msg}</p>}

      <section className={s.panels}>
        {panel(A, sa)}
        <div className={s.vs} aria-hidden>ضد</div>
        {panel(B, sb)}
      </section>

      <section className={s.card}>
        <h2>📊 المواجهة بالأرقام</h2>
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="تكلفة اليوم الاقتصادية (تقدير من التجارب)" icon="💰" a={A.dailyEco} b={B.dailyEco} fmt={money} lowerWins />
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="تكلفة اليوم الفاخرة (تقدير من التجارب)" icon="✨" a={A.dailyLux} b={B.dailyLux} fmt={money} lowerWins />
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="تجارب مسافرين منشورة" icon="🧳" a={A.expCount} b={B.expCount} fmt={(v) => String(v ?? 0)} />
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="أماكن مشهورة موثقة" icon="🏛️" a={A.placesCount} b={B.placesCount} fmt={(v) => (v == null ? 'لا بيانات موثقة' : String(v))} />
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="متوسط تقييم التجارب" icon="⭐" a={A.avgRating} b={B.avgRating} fmt={(v) => (v == null ? 'لا تقييمات' : v.toFixed(1))} />
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="مشاهدات التجارب" icon="👀" a={A.totalViews} b={B.totalViews} fmt={(v) => (v ?? 0).toLocaleString('ar-EG')} />
        <Bar aName={`${flagEmoji(A.code)} ${A.nameAr}`} bName={`${flagEmoji(B.code)} ${B.nameAr}`} label="ريلز منشورة" icon="🎬" a={A.reelsCount} b={B.reelsCount} fmt={(v) => String(v ?? 0)} />
        <div className={s.breakdown}>
          {[A, B].map((c) => (
            <div key={c.code}>
              <h3>{flagEmoji(c.code)} تفصيل يوم {c.nameAr} الاقتصادي</h3>
              {c.dailyEco == null ? <p>لا بيانات تكلفة كافية بعد.</p> : (
                <ul>
                  <li>🏨 إقامة (تقدير توزيعي): {money(c.dailyEco * 0.4)}</li>
                  <li>🍽️ أكل: {money(c.dailyEco * 0.3)}</li>
                  <li>🚇 مواصلات: {money(c.dailyEco * 0.15)}</li>
                  <li>🎟️ أنشطة: {money(c.dailyEco * 0.15)}</li>
                  <li><b>المجموع اليومي: {money(c.dailyEco)} · {days} أيام: {money(c.dailyEco * days)}</b></li>
                </ul>
              )}
            </div>
          ))}
        </div>
        <p className={s.note}>تفصيل البنود نموذج توزيعي تقريبي من متوسط التكلفة اليومية في التجارب، مش أسعار حجز حية.</p>
        <p className={s.note}>عينات التكلفة: {A.nameAr} {A.costSamples} تجربة · {B.nameAr} {B.costSamples} تجربة. كل ما التجارب زادت، الرقم بقى أدق.</p>
        <p className={s.verdict}>
          {winner ? <>🏆 الأنسب لك حسب ميزانيتك واهتمامك: <b>{winner.nameAr}</b></>
            : sa.sc == null || sb.sc == null ? '📭 لسه بنجمع بيانات واحدة من الدولتين، فالنتيجة مش حكم عليها — انشر تجربة وساعدنا نكملها.'
            : '🤝 تعادل! الدولتين مناسبين لك بنفس القدر تقريبًا.'}
        </p>
      </section>

      <section className={s.card}>
        <h2>🧭 حقائق السفر</h2>
        <div className={s.twoCol}>
          <div><h3>{flagEmoji(A.code)} {A.nameAr}</h3>{facts(A)}</div>
          <div><h3>{flagEmoji(B.code)} {B.nameAr}</h3>{facts(B)}</div>
        </div>
        <p className={s.note}>حالة التأشيرة إرشادية من بيانات Sfraa، تحقق دائمًا من المصدر الرسمي قبل الحجز. الطقس التفصيلي غير متاح في بيانات التطبيق حاليًا، فبنعرض «أفضل وقت» من تجارب المسافرين فقط.</p>
      </section>

      <section className={s.card}>
        <h2>🎬 مواجهة الريلز والتجارب</h2>
        <div className={s.twoCol}>{faceOff(A)}{faceOff(B)}</div>
      </section>
    </main>
  );
}
