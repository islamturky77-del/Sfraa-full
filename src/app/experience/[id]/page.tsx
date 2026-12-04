'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { coverFor } from '@/lib/images';
import { experiencePlans, type ExperiencePlan } from '@/lib/experiencePlans';
import s from './experience.module.css';

type Comment = { id: string; parent_id: string | null; body: string; created_at: string; author: { name: string; username: string } | null };

export default function ExperiencePage() {
  const params = useParams();
  const id = String(params.id ?? '');
  const [data, setData] = useState<{
    experience: { id: string; title: string; body: string; country_code: string; trip_type: string | null; season: string | null; days: number | null; economy_total: number | null; luxury_total: number | null; economy_plan: unknown; luxury_plan: unknown; rating_avg: number; rating_count: number; views_count: number; likes_count: number; cover_image_url: string | null; users: { id: string; name: string; username: string; nationality: string | null; bio: string | null } | null };
    comments: Comment[];
    viewer: { liked: boolean; saved: boolean; myRating: number | null; followingAuthor: boolean };
    viewEarningsNote: string;
  } | null>(null);
  const [ad, setAd] = useState<{ title?: string; body?: string; link_url?: string; image_url?: string } | null>(null);
  const [err, setErr] = useState('');
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [myRating, setMyRating] = useState(5);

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

  const post = async (path: string, body?: Record<string, unknown>) => {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json();
    if (!d.ok) setErr(d.error ?? 'حدث خطأ');
    return d;
  };
  const toggleLike = async () => { const d = await post(`/api/experiences/${id}/like`); if (d.ok) load(); };
  const toggleSave = async () => { const d = await post(`/api/experiences/${id}/save`); if (d.ok) load(); };
  const submitRating = async () => { const d = await post(`/api/experiences/${id}/rate`, { rating: myRating }); if (d.ok) load(); };
  const submitComment = async () => {
    if (!comment.trim()) return;
    const d = await post(`/api/experiences/${id}/comment`, { body: comment, parentCommentId: replyTo });
    if (d.ok) { setComment(''); setReplyTo(null); load(); }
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
      <p className="muted">{data.viewEarningsNote}</p>
      <div className={s.actions}>
        <button className="btn" onClick={toggleLike}>{data.viewer.liked ? '❤️ أعجبتك' : '🤍 أعجبني'}</button>
        <button className="btn btn-ghost" onClick={toggleSave}>{data.viewer.saved ? '🔖 محفوظة' : '🔖 احفظها'}</button>
        <select value={myRating} onChange={(ev) => setMyRating(Number(ev.target.value))} style={{ width: 'auto' }}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} نجوم</option>)}
        </select>
        <button className="btn btn-gold" onClick={submitRating}>قيّم التجربة</button>
      </div>
      <ErrorBox msg={err} />
      {ad && (
        <div className={s.adCard}>
          <span className="badge">إعلان ممول</span>
          <h3>{ad.title ?? 'إعلان'}</h3>
          {ad.body && <p className="muted">{ad.body}</p>}
          {ad.link_url && <a href={ad.link_url} target="_blank" rel="noreferrer" className="btn">اعرف المزيد</a>}
        </div>
      )}
      <div className={s.plans}>
        {renderPlan(e.economy_plan, experiencePlans[e.id]?.economy, '💰 الخطة الاقتصادية', e.economy_total, false)}
        {renderPlan(e.luxury_plan, experiencePlans[e.id]?.luxury, '👑 الخطة الفاخرة', e.luxury_total, true)}
      </div>

      <h2 className={s.secTitle}>💬 التعليقات ({data.comments.length})</h2>
      <div className={s.composer}>
        <textarea value={comment} onChange={(ev) => setComment(ev.target.value)} rows={3} placeholder={replyTo ? 'اكتب رداً…' : 'شارك رأيك في هذه التجربة…'} />
        {replyTo && <p className="muted">ترد على تعليق — <button className="btn btn-ghost" onClick={() => setReplyTo(null)}>إلغاء الرد</button></p>}
        <p><button className="btn" onClick={submitComment}>أرسل التعليق</button></p>
      </div>
      {data.comments.filter((c) => !c.parent_id).map((c) => (
        <div key={c.id} className={s.commentCard}>
          <b>{c.author?.name ?? 'مسافر'}</b> <span className="muted">{new Date(c.created_at).toLocaleDateString('ar-EG')}</span>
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
      {data.comments.length === 0 && <p className="muted">لا توجد تعليقات بعد — كن أول من يعلّق.</p>}
    </Shell>
  );
}
