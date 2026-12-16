'use client';
import { useState } from 'react';
const REASONS = ['محتوى مسيء أو عنصري', 'تحرش أو تنمّر', 'محتوى جنسي أو عنيف', 'معلومات مضللة أو احتيال', 'انتحال شخصية', 'سبب آخر'];
export function ReportButton({ targetType, targetId }: { targetType: 'experience' | 'comment' | 'story' | 'user'; targetId: string }) {
  const [msg, setMsg] = useState('');
  async function report() {
    const reason = window.prompt('سبب الإبلاغ:\n' + REASONS.map((r, i) => `${i + 1}. ${r}`).join('\n') + '\nاكتب رقم السبب:');
    if (!reason) return;
    const picked = REASONS[Number(reason) - 1] || reason;
    const r = await fetch('/api/moderation/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target_type: targetType, target_id: targetId, reason: picked }) });
    const d = await r.json().catch(() => ({}));
    setMsg(d.ok ? 'وصلنا بلاغك، شكرًا ✓' : d.error || 'تعذّر الإبلاغ');
  }
  return (<span><button type="button" className="btn btn-ghost" onClick={report}>🚩 إبلاغ</button>{msg && <span className="muted"> {msg}</span>}</span>);
}
export function BlockButton({ userId, userName }: { userId: string; userName: string }) {
  const [msg, setMsg] = useState('');
  async function block() {
    if (!window.confirm(`حظر ${userName}؟ مش هتشوف محتواه ومش هيقدر يتابعك.`)) return;
    const r = await fetch('/api/moderation/block', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ blocked_id: userId }) });
    const d = await r.json().catch(() => ({}));
    setMsg(d.ok ? 'تم الحظر ✓' : d.error || 'تعذّر الحظر');
  }
  return (<span><button type="button" className="btn btn-ghost" onClick={block}>⛔ حظر</button>{msg && <span className="muted"> {msg}</span>}</span>);
}
