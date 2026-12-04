'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, ErrorBox, Shell } from '@/components/ui';

interface MeUser {
  id: string;
  name: string;
  username: string;
  email: string;
  bio: string | null;
  nationality: string | null;
  city: string | null;
  website: string | null;
  role: 'traveler' | 'explorer';
  is_admin: boolean;
  is_verified: boolean;
  avatar_url: string | null;
  cover_url: string | null;
  consult_price_cents: number;
  referral_code: string;
  points: number;
  created_at: string;
}

interface SavedExperience {
  id: string;
  title: string;
  country_code: string;
  cover_image_url: string | null;
}

interface ReferralInfo {
  referral_code?: string;
  referrals_count?: number;
  earned_cents?: number;
  [key: string]: unknown;
}

async function postAuth(action: string, body: Record<string, unknown> = {}): Promise<{ ok: boolean; error?: string; user?: MeUser }> {
  const r = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...body }),
  });
  return r.json() as Promise<{ ok: boolean; error?: string; user?: MeUser }>;
}

export default function AccountPage() {
  const [me, setMe] = useState<MeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [nationality, setNationality] = useState('');
  const [city, setCity] = useState('');
  const [website, setWebsite] = useState('');
  const [consultUsd, setConsultUsd] = useState('');

  const [saved, setSaved] = useState<SavedExperience[] | null>(null);
  const [savedError, setSavedError] = useState('');
  const [referral, setReferral] = useState<ReferralInfo | null>(null);
  const [referralError, setReferralError] = useState('');

  async function loadMe() {
    const r = await fetch('/api/auth/me');
    const d = (await r.json()) as { ok: boolean; user?: MeUser; error?: string };
    if (!d.ok || !d.user) throw new Error(d.error || 'يجب تسجيل الدخول أولاً');
    setMe(d.user);
    setName(d.user.name);
    setBio(d.user.bio ?? '');
    setNationality(d.user.nationality ?? '');
    setCity(d.user.city ?? '');
    setWebsite(d.user.website ?? '');
    setConsultUsd(d.user.consult_price_cents > 0 ? String(d.user.consult_price_cents / 100) : '');
    return d.user;
  }

  useEffect(() => {
    loadMe()
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
    // Saved experiences — owned by the experiences batch; call, don't reimplement.
    fetch('/api/experiences/saved')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setSaved((d.experiences ?? d.saved ?? []) as SavedExperience[]);
        else setSavedError(d.error || 'التجارب المحفوظة غير متاحة بعد');
      })
      .catch(() => setSavedError('التجارب المحفوظة غير متاحة بعد'));
    // Referral info — owned by the earnings batch.
    fetch('/api/earnings/referral')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setReferral(d as ReferralInfo);
        else setReferralError(d.error || 'معلومات الإحالة غير متاحة بعد');
      })
      .catch(() => setReferralError('معلومات الإحالة غير متاحة بعد'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyUser(u: MeUser) {
    setMe(u);
    setNotice('تم الحفظ بنجاح ✓');
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await postAuth('updateprofile', { name, bio, nationality, city, website });
      if (!res.ok || !res.user) setError(res.error || 'تعذّر حفظ الملف');
      else applyUser(res.user);
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  async function switchRole() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await postAuth('switchrole');
      if (!res.ok || !res.user) setError(res.error || 'تعذّر تبديل الدور');
      else {
        applyUser(res.user);
        setNotice(`تم التبديل إلى دور «${res.user.role === 'traveler' ? 'مسافر' : 'مستكشف'}» دون فقدان أي بيانات ✓`);
      }
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  async function saveConsultPrice(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    const usd = consultUsd.trim() === '' ? 0 : Number(consultUsd);
    if (Number.isNaN(usd) || usd < 0) {
      setError('سعر الاستشارة غير صالح');
      return;
    }
    setBusy(true);
    try {
      const res = await postAuth('setconsultprice', { price_cents: Math.round(usd * 100) });
      if (!res.ok || !res.user) setError(res.error || 'تعذّر حفظ السعر');
      else {
        applyUser(res.user);
        setNotice(usd === 0 ? 'تم تعطيل الاستشارات ✓' : `سعر الاستشارة الآن $${usd} ✓`);
      }
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto(kind: 'avatar' | 'cover', file: File) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('kind', kind);
      const up = await fetch('/api/uploads', { method: 'POST', body: form });
      const upData = (await up.json()) as { ok: boolean; error?: string; url?: string };
      if (!upData.ok || !upData.url) {
        setError(upData.error || 'تعذّر رفع الصورة');
        return;
      }
      const res = await postAuth(kind === 'avatar' ? 'uploadavatar' : 'uploadcover', { url: upData.url });
      if (!res.ok || !res.user) setError(res.error || 'تعذّر حفظ الصورة');
      else applyUser(res.user);
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(kind: 'avatar' | 'cover') {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await postAuth(kind === 'avatar' ? 'removeavatar' : 'removecover');
      if (!res.ok || !res.user) setError(res.error || 'تعذّر حذف الصورة');
      else applyUser(res.user);
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await postAuth('logout');
    window.location.href = '/';
  }

  if (loading) {
    return (
      <Shell>
        <Card>
          <p>جارٍ تحميل حسابك…</p>
        </Card>
      </Shell>
    );
  }

  if (!me) {
    return (
      <Shell>
        <Card>
          <ErrorBox msg={error || 'يجب تسجيل الدخول أولاً'} />
          <Link href="/auth" className="btn btn-gold">
            تسجيل الدخول
          </Link>
        </Card>
      </Shell>
    );
  }

  return (
    <Shell>
      <Card>
        <h1>حسابي</h1>
        <p style={{ color: '#6b7280' }}>
          {me.name} · @{me.username} · {me.email} · {me.role === 'traveler' ? 'مسافر' : 'مستكشف'}
          {me.is_admin ? ' · مشرف' : ''} · ⭐ {me.points} نقطة
        </p>
        <ErrorBox msg={error} />
        {notice && <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', borderRadius: '0.8rem', padding: '0.8rem 1rem', margin: '1rem 0' }}>{notice}</div>}

        <form onSubmit={saveProfile} style={{ display: 'grid', gap: '0.75rem', maxWidth: 520 }}>
          <label>
            الاسم
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            نبذة عني
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="اكتب نبذة قصيرة عنك وعن سفرك…" />
          </label>
          <label>
            الجنسية (كود الدولة ISO — مثال: EG)
            <input value={nationality} onChange={(e) => setNationality(e.target.value)} maxLength={2} dir="ltr" style={{ textAlign: 'left' }} />
          </label>
          <label>
            المدينة
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="القاهرة" />
          </label>
          <label>
            الموقع الإلكتروني
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" dir="ltr" style={{ textAlign: 'left' }} />
          </label>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'جارٍ الحفظ…' : 'حفظ الملف'}
          </button>
        </form>
      </Card>

      <Card>
        <h2>الصورة الشخصية والغلاف</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <p>الصورة الشخصية</p>
            {me.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.avatar_url} alt="الصورة الشخصية" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <p style={{ color: '#6b7280' }}>لا توجد صورة بعد</p>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
                رفع صورة
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadPhoto('avatar', f);
                    e.target.value = '';
                  }}
                />
              </label>
              {me.avatar_url && (
                <button type="button" className="btn btn-ghost" onClick={() => void removePhoto('avatar')} disabled={busy}>
                  حذف
                </button>
              )}
            </div>
          </div>
          <div>
            <p>صورة الغلاف</p>
            {me.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.cover_url} alt="صورة الغلاف" style={{ width: 220, height: 80, borderRadius: '0.6rem', objectFit: 'cover' }} />
            ) : (
              <p style={{ color: '#6b7280' }}>لا توجد صورة غلاف بعد</p>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
                رفع غلاف
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadPhoto('cover', f);
                    e.target.value = '';
                  }}
                />
              </label>
              {me.cover_url && (
                <button type="button" className="btn btn-ghost" onClick={() => void removePhoto('cover')} disabled={busy}>
                  حذف
                </button>
              )}
            </div>
          </div>
        </div>
        <p style={{ color: '#6b7280', fontSize: '0.85rem' }}>الصور المسموحة: JPG / PNG / WebP / GIF — بحد أقصى 5MB.</p>
      </Card>

      <Card>
        <h2>الدور</h2>
        <p>
          دورك الحالي: <strong>{me.role === 'traveler' ? 'مسافر' : 'مستكشف'}</strong> — التبديل لا يفقد أي بيانات
          (تجاربك، محفوظاتك، متابعاتك وأرباحك تبقى كما هي).
        </p>
        <button type="button" className="btn btn-gold" onClick={() => void switchRole()} disabled={busy}>
          التبديل إلى {me.role === 'traveler' ? 'مستكشف' : 'مسافر'}
        </button>
      </Card>

      <Card>
        <h2>سعر الاستشارة</h2>
        <p style={{ color: '#6b7280' }}>سعر جلسة الاستشارة معك بالدولار. اتركه فارغاً أو 0 لتعطيل الاستشارات.</p>
        <form onSubmit={saveConsultPrice} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <label>
            السعر ($)
            <input
              type="number"
              min={0}
              step={0.5}
              value={consultUsd}
              onChange={(e) => setConsultUsd(e.target.value)}
              dir="ltr"
              style={{ width: 140, textAlign: 'left' }}
            />
          </label>
          <button type="submit" className="btn" disabled={busy}>
            حفظ السعر
          </button>
        </form>
      </Card>

      <Card>
        <h2>كود الإحالة الخاص بي</h2>
        {referral ? (
          <div>
            <p>
              كودك: <strong dir="ltr">{referral.referral_code ?? me.referral_code}</strong>
            </p>
            {typeof referral.referrals_count === 'number' && <p>عدد من انضموا عبر كودك: {referral.referrals_count}</p>}
            {typeof referral.earned_cents === 'number' && <p>أرباح الإحالة: ${(referral.earned_cents / 100).toFixed(2)}</p>}
            <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>شارك كودك مع أصدقائك؛ عند تسجيلهم به تُسجَّل الإحالة في حسابك.</p>
          </div>
        ) : (
          <div>
            <p>
              كودك: <strong dir="ltr">{me.referral_code}</strong>
            </p>
            {referralError && <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>{referralError}</p>}
          </div>
        )}
      </Card>

      <Card>
        <h2>تجاربي المحفوظة</h2>
        {saved === null ? (
          <p style={{ color: '#6b7280' }}>{savedError || 'جارٍ التحميل…'}</p>
        ) : saved.length === 0 ? (
          <p style={{ color: '#6b7280' }}>لا توجد تجارب محفوظة بعد.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
            {saved.map((e) => (
              <Link key={e.id} href={`/experience/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '0.8rem', overflow: 'hidden' }}>
                  {e.cover_image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.cover_image_url} alt={e.title} style={{ width: '100%', height: 110, objectFit: 'cover' }} />
                  )}
                  <div style={{ padding: '0.75rem' }}>
                    <strong>{e.title}</strong>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <Link href={`/profile/${me.id}`} className="btn btn-ghost">
          عرض ملفي العام
        </Link>{' '}
        <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
          تسجيل الخروج
        </button>
      </Card>
    </Shell>
  );
}
