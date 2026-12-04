'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { coverFor } from '@/lib/images';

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
  if (!data) return <Shell><p className="muted">جارٍ تحميل التجربة…</p></Shell>;
  const e = data.experience;
  const cover = coverFor(e.country_code, e.cover_image_url);
  const renderPlan = (plan: unknown, label: string, total: number | null) => {
    const days = (plan as { days?: { day: number; title: string; places: string[]; notes?: string }[] } | null)?.days ?? [];
    return (
      <Card>
        <h3>{label} {total !== null ? `— $${total}` : ''}</h3>
        {days.length > 0 ? days.map((d) => (
          <div key={d.day}><b>اليوم {d.day}: {d.title}</b><p className="muted">{(d.places ?? []).join(' · ')}{d.notes ? ` — ${d.notes}` : ''}</p></div>
        )) : <p className="muted">لا توجد خطة يومية مسجلة لهذه الفئة.</p>}
      </Card>
    );
  };
  return (
    <Shell>
      <p><Link href={`/country/${e.country_code}`}>← {e.country_code}</Link></p>
      {cover && <img src={cover} alt={e.title} style={{ width: '100%', borderRadius: '1rem', maxHeight: 360, objectFit: 'cover' }} />}
      <h1>{e.title}</h1>
      <p className="muted">
        {e.users ? <>بقلم <b>{e.users.name}</b> (@{e.users.username}) · </> : ''}
        ⭐ {Number(e.rating_avg).toFixed(1)} ({e.rating_count}) · 👁 {Number(e.views_count).toLocaleString('en-US')} · ❤️ {e.likes_count}
        {e.days ? ` · ${e.days} أيام` : ''}{e.trip_type ? ` · ${e.trip_type}` : ''}{e.season ? ` · ${e.season}` : ''}
      </p>
      <p style={{ whiteSpace: 'pre-wrap' }}>{e.body}</p>
      <p className="muted">{data.viewEarningsNote}</p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '1rem 0' }}>
        <button className="btn" onClick={toggleLike}>{data.viewer.liked ? '❤️ أعجبتك' : '🤍 أعجبني'}</button>
        <button className="btn btn-ghost" onClick={toggleSave}>{data.viewer.saved ? '🔖 محفوظة' : '🔖 احفظها'}</button>
        <select value={myRating} onChange={(ev) => setMyRating(Number(ev.target.value))} style={{ width: 'auto' }}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} نجوم</option>)}
        </select>
        <button className="btn btn-gold" onClick={submitRating}>قيّم التجربة</button>
      </div>
      <ErrorBox msg={err} />
      {ad && (
        <Card>
          <span className="badge">إعلان ممول</span>
          <h3>{ad.title ?? 'إعلان'}</h3>
          {ad.body && <p className="muted">{ad.body}</p>}
          {ad.link_url && <a href={ad.link_url} target="_blank" rel="noreferrer" className="btn">اعرف المزيد</a>}
        </Card>
      )}
      {renderPlan(e.economy_plan, '💰 الخطة الاقتصادية', e.economy_total)}
      {renderPlan(e.luxury_plan, '👑 الخطة الفاخرة', e.luxury_total)}

      <h2>💬 التعليقات ({data.comments.length})</h2>
      <textarea value={comment} onChange={(ev) => setComment(ev.target.value)} rows={3} placeholder={replyTo ? 'اكتب رداً…' : 'شارك رأيك في هذه التجربة…'} />
      {replyTo && <p className="muted">ترد على تعليق — <button className="btn btn-ghost" onClick={() => setReplyTo(null)}>إلغاء الرد</button></p>}
      <p><button className="btn" onClick={submitComment}>أرسل التعليق</button></p>
      {data.comments.filter((c) => !c.parent_id).map((c) => (
        <Card key={c.id}>
          <b>{c.author?.name ?? 'مسافر'}</b> <span className="muted">{new Date(c.created_at).toLocaleDateString('ar-EG')}</span>
          <p>{c.body}</p>
          <button className="btn btn-ghost" onClick={() => setReplyTo(c.id)}>↩ رد</button>
          {data.comments.filter((r) => r.parent_id === c.id).map((r) => (
            <div key={r.id} style={{ borderRight: '3px solid #d4af37', paddingRight: '0.8rem', marginTop: '0.8rem' }}>
              <b>{r.author?.name ?? 'مسافر'}</b> <span className="muted">{new Date(r.created_at).toLocaleDateString('ar-EG')}</span>
              <p>{r.body}</p>
            </div>
          ))}
        </Card>
      ))}
      {data.comments.length === 0 && <p className="muted">لا توجد تعليقات بعد — كن أول من يعلّق.</p>}
    </Shell>
  );
}
