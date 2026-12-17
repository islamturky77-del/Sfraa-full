'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox, EmptyState } from '@/components/ui';
import { GiftButton } from '@/components/GiftModal';
import { MONEY_FEATURES } from '@/lib/features';
import { ReportButton, BlockButton } from '@/components/ReportBlock';
import { ShareButtons } from '@/components/ShareButtons';
import { coverFor } from '@/lib/images';
import { recordTaskEvent } from '@/lib/taskEvents';
import { experiencePlans, type ExperiencePlan } from '@/lib/experiencePlans';
import s from './experience.module.css';

type Comment = { id: string; parent_id: string | null; body: string; created_at: string; author: { name: string; username: string } | null };

// Client UI for /experience/[id]. The route's page.tsx is a thin server
// wrapper that only provides generateMetadata (rich sharing) and renders
// this component; all data fetching/interaction stays here as before.
export default function ExperienceClient() {
  const params = useParams();
  const id = String(params.id ?? '');
  const [data, setData] = useState<{
    experience: { id: string; title: string; body: string; country_code: string; city: string | null; tip: string | null; best_time: string | null; avoid: string | null; trip_type: string | null; season: string | null; days: number | null; economy_total: number | null; luxury_total: number | null; economy_plan: unknown; luxury_plan: unknown; rating_avg: number; rating_count: number; views_count: number; likes_count: number; cover_image_url: string | null; users: { id: string; name: string; username: string; nationality: string | null; bio: string | null } | null };
    comments: Comment[];
    viewer: { liked: boolean; saved: boolean; myRating: number | null; followingAuthor: boolean };
    viewEarningsNote: string;
  } | null>(null);
  const [ad, setAd] = useState<{ title?: string; body?: string; link_url?: string; image_url?: string; traveler_id?: string; price_cents?: number } | null>(null);
  const [err, setErr] = useState('');
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [myRating, setMyRating] = useState(5);
  // Round 4 (Worker G) — plan compare switch, ported from the preview
  // (planBar/setPlan/S.plan + trackSection): default 'compare', like the
  // preview. Shows one plan or both side-by-side. Gift button + ad box above
  // are untouched.
  const [planView, setPlanView] = useState<'compare' | 'eco' | 'lux'>('compare');

  const load = () => {
    fetch(`/api/experiences/${id}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) { setData(d); if (d.viewer?.myRating) setMyRating(d.viewer.myRating); } else setErr(d.error ?? 'تعذر تحميل التجربة'); })
      .catch(() => setErr('تعذر الاتصال بالخادم'));
    fetch(`/api/experiences/${id}/ad`)
      .then((r) => r.json())
      .then((d) => { if (d.ok && d.ad) setAd(d.ad); })
      .catch(() => undefined);
  };
  useEffect(load, [id]);

  // «قطة سفرة» browse task: counts only after really reading the
  // experience — 8 seconds on the page or a meaningful scroll.
  const browsed = Boolean(data);
  useEffect(() => {
    if (!browsed) return;
    let done = false;
    const mark = () => {
      if (done) return;
      done = true;
      recordTaskEvent('browse');
    };
    const timer = setTimeout(mark, 8000);
    const onScroll = () => { if (window.scrollY > 350) mark(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [browsed, id]);

  const post = async (path: string, body?: Record<string, unknown>) => {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json();
    if (!d.ok) setErr(d.error ?? 'حدث خطأ');
    return d;
  };
  const toggleLike = async () => {
    const d = await post(`/api/experiences/${id}/like`);
    if (d.ok) {
      if (d.liked) recordTaskEvent('like');
      load();
    }
  };
  const toggleSave = async () => { const d = await post(`/api/experiences/${id}/save`); if (d.ok) load(); };
  const submitRating = async () => { const d = await post(`/api/experiences/${id}/rate`, { rating: myRating }); if (d.ok) load(); };
  const submitComment = async () => {
    if (!comment.trim()) return;
    const d = await post(`/api/experiences/${id}/comment`, { body: comment, parentCommentId: replyTo });
    if (d.ok) { recordTaskEvent('comment'); setComment(''); setReplyTo(null); load(); }
  };

  if (err && !data) return <Shell><ErrorBox msg={err} /></Shell>;
  if (!data) return (
    <Shell>
      <div className={s.skel} aria-busy="true" aria-label="جارٍ تحميل التجربة…">
        <div className={`${s.skelHero} ${s.skelPulse}`}>
          <div className={s.skelTitle} />
          <div className={s.skelChips}><span /><span /><span /></div>
        </div>
        <div className={`${s.skelLine} ${s.skelPulse}`} style={{ width: '55%' }} />
        <div className={`${s.skelLine} ${s.skelPulse}`} style={{ width: '85%' }} />
        <div className={`${s.skelLine} ${s.skelPulse}`} style={{ width: '70%' }} />
        <div className={s.skelPlans}>
          <div className={`${s.skelCard} ${s.skelPulse}`} />
          <div className={`${s.skelCard} ${s.skelPulse}`} />
        </div>
        <p className="muted">جارٍ تحميل التجربة…</p>
      </div>
    </Shell>
  );
  const e = data.experience;
  const cover = coverFor(e.country_code, e.cover_image_url);
  // أولوية البيانات: خطة قاعدة البيانات إن احتوت مصفوفة أيام، وإلا الخطة
  // التقديرية الاحتياطية من experiencePlans.ts (موسومة بوضوح)، وإلا رسالة الفراغ.
  const renderPlan = (plan: unknown, fallback: ExperiencePlan | undefined, label: string, total: number | null, lux: boolean) => {
    const db = (plan as { days?: { day: number; title: string; places: string[]; notes?: string }[]; costs?: { flights: number; hotels: number; food: number; transport: number; places: number; total: number }; stay?: { ar: string; en: string }; move?: { ar: string; en: string }; perks?: { ar: string; en: string } } | null);
    const dbDays = db?.days ?? [];
    const isFallback = dbDays.length === 0 && !!fallback;
    const days = dbDays.length > 0 ? dbDays : (fallback?.days ?? []);
    const costs = db?.costs ?? fallback?.costs;
    // Original preview per-tier details (stay/move/perks) — rendered when the
    // DB plan carries them; the page ignores any other unknown plan keys.
    const stay = db?.stay?.ar ?? null;
    const move = db?.move?.ar ?? null;
    const perks = db?.perks?.ar ?? null;
    const costItems: [string, string, number][] = costs ? [
      ['✈️', 'طيران', costs.flights],
      ['🏨', 'فنادق', costs.hotels],
      ['🍽️', 'طعام', costs.food],
      ['🚌', 'مواصلات', costs.transport],
      ['🎟️', 'أماكن', costs.places],
    ] : [];
    return (
      <div className={`${s.planCard} ${lux ? s.planLux : ''}`}>
        <div className={s.planHead}>
          <h3>{label}</h3>
          {total !== null && <span className={`${s.total} ${lux ? '' : s.totalEco}`}>الإجمالي ${total}</span>}
        </div>
        {costItems.length > 0 && (
          <div className={s.costStrip}>
            {costItems.map(([icon, name, v]) => (
              <span key={name} className={s.costChip}>{icon} {name} <b>${v}</b></span>
            ))}
          </div>
        )}
        {(stay || move || perks) && (
          <div className={s.planDetails}>
            {stay && <p>🏨 <b>الإقامة:</b> {stay}</p>}
            {move && <p>🚌 <b>التنقل:</b> {move}</p>}
            {perks && <p>✨ <b>مميزات:</b> {perks}</p>}
          </div>
        )}
        {isFallback && <p className={s.estNote}>📌 خطة تقديرية مقترحة من فريق sfraa بناءً على وصف التجربة — وليست خطة الكاتب الأصلية.</p>}
        {days.length > 0 ? days.map((d) => (
          <div key={d.day} className={s.day}><b>اليوم {d.day}: {d.title}</b><p className="muted">{(d.places ?? []).join(' · ')}{d.notes ? ` — ${d.notes}` : ''}</p></div>
        )) : <p className="muted">لا توجد خطة يومية مسجلة لهذه الفئة.</p>}
      </div>
    );
  };
  return (
    <Shell>
      <div className={s.hero}>
        {cover && <img src={cover} alt={e.title} className={s.heroImg} />}
        <div className={s.heroOverlay}>
          <Link href={`/country/${e.country_code}`} className={s.backLink}>← {e.country_code}</Link>
          <h1>{e.title}</h1>
          <div className={s.chips}>
            <span className={`${s.chip} ${s.chipGold}`}>⭐ {Number(e.rating_avg).toFixed(1)} ({e.rating_count})</span>
            <span className={s.chip}>👁 {Number(e.views_count).toLocaleString('en-US')}</span>
            <span className={s.chip}>❤️ {e.likes_count}</span>
            {e.days ? <span className={s.chip}>{e.days} أيام</span> : null}
            {e.city ? <span className={s.chip}>📍 {e.city}</span> : null}
            {e.trip_type ? <span className={s.chip}>{e.trip_type}</span> : null}
            {e.season ? <span className={s.chip}>{e.season}</span> : null}
          </div>
        </div>
      </div>
      {e.users && (
        <div className={s.author}>
          <span className={s.avatar}>{e.users.name.charAt(0)}</span>
          <div>
            <div className={s.authorName}>{e.users.name}</div>
            <div className={s.authorMeta}>@{e.users.username}{e.users.nationality ? ` · ${e.users.nationality}` : ''}</div>
            {e.users.bio && <p className={s.authorBio}>{e.users.bio}</p>}
          </div>
        </div>
      )}
      <div className={s.stats}>
        <span className={s.stat}>⭐ التقييم <b>{Number(e.rating_avg).toFixed(1)}</b> ({e.rating_count})</span>
        <span className={s.stat}>👁 المشاهدات <b>{Number(e.views_count).toLocaleString('en-US')}</b></span>
        <span className={s.stat}>❤️ الإعجابات <b>{e.likes_count}</b></span>
      </div>
      <p className={s.body}>{e.body}</p>
      {(e.city || e.tip || e.best_time || e.avoid) && (
        <div className={s.plans}>
          {e.tip && (
            <div className={s.planCard}>
              <h3>💡 نصيحة ذهبية</h3>
              <p>{e.tip}</p>
            </div>
          )}
          {e.best_time && (
            <div className={s.planCard}>
              <h3>🗓️ أفضل وقت للزيارة</h3>
              <p>{e.best_time}</p>
            </div>
          )}
          {e.avoid && (
            <div className={s.planCard}>
              <h3>⚠️ خطأ يجب تجنبه</h3>
              <p>{e.avoid}</p>
            </div>
          )}
        </div>
      )}
      {MONEY_FEATURES && <p className="muted">{data.viewEarningsNote}</p>}
      <div className={s.actions}>
        <button className="btn" onClick={toggleLike}>{data.viewer.liked ? '❤️ أعجبتك' : '🤍 أعجبني'}</button>
        <button className="btn btn-ghost" onClick={toggleSave}>{data.viewer.saved ? '🔖 محفوظة' : '🔖 احفظها'}</button>
        <select value={myRating} onChange={(ev) => setMyRating(Number(ev.target.value))} style={{ width: 'auto' }}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} نجوم</option>)}
        </select>
        <button className="btn btn-gold" onClick={submitRating}>قيّم التجربة</button>
        <ShareButtons title={e.title} text={`تجربة سفر على سفرة: ${e.title}`} />
        <ReportButton targetType="experience" targetId={id} />
        {e.users && <BlockButton userId={e.users.id} userName={e.users.name} />}
        <button className="btn btn-ghost" onClick={async () => { if (!window.confirm('حذف تجربتك نهائيًا؟')) return; const r = await fetch(`/api/experiences/${id}`, { method: 'DELETE' }); const d = await r.json().catch(() => ({})); if (d.ok) window.location.href = '/'; else setErr(d.error || 'تعذّر الحذف (تقدر تحذف تجاربك بس)'); }}>🗑 حذف تجربتي</button>
        {e.users && MONEY_FEATURES && (<GiftButton recipient={{ id: e.users.id, name: e.users.name }} label="🎁 أرسل هدية دعم" className="btn btn-gold" />)}
      </div>
      <ErrorBox msg={err} />
      {MONEY_FEATURES && ad && (
        <div className={s.adCard}>
          <span className="badge">إعلان ممول</span>
          <h3>{ad.title ?? 'إعلان'}</h3>
          {ad.body && <p className="muted">{ad.body}</p>}
          {ad.link_url && <a href={ad.link_url} target="_blank" rel="noreferrer" className="btn">اعرف المزيد</a>}
          {/* Round 4 (Worker D) — ad split, shown only when this ad belongs to
              this experience's author (the preview's rule: the ad runs only in
              its traveler's experiences). The gift button above is untouched. */}
          {e.users && ad.traveler_id === e.users.id && typeof ad.price_cents === 'number' && (
            <p className="muted">
              يظهر هذا الإعلان في تجارب {e.users.name} فقط — من سعر الحملة ${Math.round(ad.price_cents / 100)} يذهب $
              {Math.round((ad.price_cents / 100) * 0.6)} (60%) إلى {e.users.name} و$
              {Math.round((ad.price_cents / 100) * 0.4)} (40%) إلى إدارة sfraa.
            </p>
          )}
        </div>
      )}
      <h2 className={s.secTitle}>⇄ نظامان في هذا التقرير: اقتصادي وفاخر</h2>
      <p className="muted">نفس الرحلة ونفس الأيام — نظامان كاملان بالأسعار، قارن بينهما أو اعرض كل واحد لوحده:</p>
      <div className={s.actions} role="group" aria-label="خطة التقرير">
        <button
          type="button"
          className={planView === 'compare' ? 'btn btn-gold' : 'btn btn-ghost'}
          onClick={() => setPlanView('compare')}
          aria-pressed={planView === 'compare'}
        >
          ⇄ المقارنة
        </button>
        <button
          type="button"
          className={planView === 'eco' ? 'btn btn-gold' : 'btn btn-ghost'}
          onClick={() => setPlanView('eco')}
          aria-pressed={planView === 'eco'}
        >
          🌿 اقتصادي{e.economy_total !== null ? ` $${e.economy_total}` : ''}
        </button>
        <button
          type="button"
          className={planView === 'lux' ? 'btn btn-gold' : 'btn btn-ghost'}
          onClick={() => setPlanView('lux')}
          aria-pressed={planView === 'lux'}
        >
          👑 فاخر{e.luxury_total !== null ? ` $${e.luxury_total}` : ''}
        </button>
      </div>
      <div className={s.plans} style={planView === 'compare' ? undefined : { gridTemplateColumns: '1fr' }}>
        {planView !== 'lux' && renderPlan(e.economy_plan, experiencePlans[e.id]?.economy, '💰 الخطة الاقتصادية', e.economy_total, false)}
        {planView !== 'eco' && renderPlan(e.luxury_plan, experiencePlans[e.id]?.luxury, '👑 الخطة الفاخرة', e.luxury_total, true)}
      </div>
      {e.economy_total !== null && e.luxury_total !== null && (
        <p className="muted">
          ⇄ الفرق بين النظامين: <b>${e.luxury_total - e.economy_total}</b> — الفاخر يضيف إقامة أعلى، تنقّلًا خاصًا
          وتجارب حصرية، بينما الاقتصادي يحافظ على نفس المعالم بأذكى تكلفة.
        </p>
      )}

      <h2 className={s.secTitle}>💬 التعليقات ({data.comments.length})</h2>
      <div className={s.composer}>
        <textarea value={comment} onChange={(ev) => setComment(ev.target.value)} rows={3} placeholder={replyTo ? 'اكتب رداً…' : 'شارك رأيك في هذه التجربة…'} />
        {replyTo && <p className="muted">ترد على تعليق — <button className="btn btn-ghost" onClick={() => setReplyTo(null)}>إلغاء الرد</button></p>}
        <p><button className="btn" onClick={submitComment}>أرسل التعليق</button></p>
      </div>
      {data.comments.filter((c) => !c.parent_id).map((c) => (
        <div key={c.id} className={s.commentCard}>
          <b>{c.author?.name ?? 'مسافر'}</b> <ReportButton targetType="comment" targetId={c.id} /> <span className="muted">{new Date(c.created_at).toLocaleDateString('ar-EG')}</span>
          <p>{c.body}</p>
          <button className="btn btn-ghost" onClick={() => setReplyTo(c.id)}>↩ رد</button>
          {data.comments.filter((r) => r.parent_id === c.id).map((r) => (
            <div key={r.id} className={s.reply}>
              <b>{r.author?.name ?? 'مسافر'}</b> <span className="muted">{new Date(r.created_at).toLocaleDateString('ar-EG')}</span>
              <p>{r.body}</p>
            </div>
          ))}
        </div>
      ))}
      {data.comments.length === 0 && (
        <EmptyState icon="💬" title="لا توجد تعليقات بعد" description="كن أول من يشارك رأيه في هذه التجربة." />
      )}
    </Shell>
  );
}
