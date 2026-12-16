'use client';
import { useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/lib/legal';
export default function DeleteAccountPage() {
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setMsg('');
    const r = await fetch('/api/account/delete-request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, reason }) });
    const d = await r.json().catch(() => ({}));
    if (d.ok) setMsg('وصلنا طلبك. هنحذف الحساب وبياناته بعد التحقق من ملكية البريد، وهنأكدلك بالإيميل.');
    else setErr(d.error || `تعذّر إرسال الطلب، راسلنا على ${SUPPORT_EMAIL}`);
  }
  return (<Shell><Card>
    <h1>حذف حسابك في سفرة</h1>
    <p>لو مسجّل دخول، الأسرع: احذف حسابك فورًا من صفحة <a href="/account">حسابي</a>. الحذف نهائي ويشمل ملفك وتجاربك وتعليقاتك وقصصك وصورك ومتابعاتك وخططك.</p>
    <p>لو مش قادر تسجّل دخول، ابعت طلب حذف من هنا ببريد حسابك:</p>
    <form onSubmit={submit} style={{ display: 'grid', gap: '0.75rem', maxWidth: 480 }}>
      <label>بريد الحساب<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" style={{ textAlign: 'left' }} /></label>
      <label>سبب الحذف (اختياري)<input value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      <button type="submit" className="btn btn-gold">طلب حذف الحساب والبيانات</button>
    </form>
    <ErrorBox msg={err} />
    {msg && <p>{msg}</p>}
    <p className="muted">للتواصل: {SUPPORT_EMAIL}</p>
  </Card></Shell>);
}
