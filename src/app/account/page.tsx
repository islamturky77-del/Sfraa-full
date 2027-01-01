'use client';

import { AnimatedNumber } from '@/components/Animated';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, ErrorBox, Shell } from '@/components/ui';
import { MONEY_FEATURES } from '@/lib/features';
import { cacheSavedExperiences, readCachedSavedExperiences } from '@/lib/native';
import { coverFor } from '@/lib/images';
import styles from './account.module.css';
import ProfileTasksCard from '@/components/ProfileTasksCard';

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
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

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
      .then(async (d) => {
        if (d.ok) { const items = (d.experiences ?? d.saved ?? []) as SavedExperience[]; setSaved(items); void cacheSavedExperiences(items); }
        else { const cached = await readCachedSavedExperiences<SavedExperience[]>(); if (cached) setSaved(cached); else setSavedError(d.error || 'التجارب المحفوظة غير متاحة بعد'); }
      })
      .catch(() => setSavedError('التجارب المحفوظة غير متاحة بعد'));
    // Referral info — owned by the earnings batch.
    (MONEY_FEATURES ? fetch('/api/earnings/referral') : Promise.reject(new Error('off')))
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
        <h1 className={styles.pageTitle}>👤 حسابي</h1>
        <div className={styles.identityRow}>
          {me.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={me.avatar_url} alt={me.name} className={styles.avatar} />
          ) : (
            <div className={`${styles.avatar} ${styles.avatarFallback}`}>{me.name.charAt(0)}</div>
          )}
          <div className={styles.identityMeta}>
            <strong style={{ color: 'var(--purple-dark)', fontSize: '1.1rem' }}>{me.name}</strong>
            {' · '}@{me.username}
            <br />
            {me.email}
            {me.is_admin ? ' · مشرف' : ''}
            {me.is_verified ? ' · موثّق ✓' : ''}
            <br />
            <span className={styles.rolePill}>{me.role === 'traveler' ? '✈️ مسافر' : '🧭 مستكشف'}</span>
          </div>
          <span className={styles.pointsPill}>⭐ <AnimatedNumber value={me.points} /> نقطة</span>
        </div>
        <ErrorBox msg={error} />
        {notice && <div className={styles.noticeOk}>{notice}</div>}

        <form onSubmit={saveProfile} className={styles.formGrid}>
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
          <div>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'جارٍ الحفظ…' : 'حفظ الملف'}
            </button>
          </div>
        </form>
      </Card>

      <ProfileTasksCard />

      <Card>
        <h2 className={styles.sectionTitle}>🖼️ الصورة الشخصية والغلاف</h2>
        <div className={styles.photoRow}>
          <div className={styles.photoBlock}>
            <p>الصورة الشخصية</p>
            {me.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.avatar_url} alt="الصورة الشخصية" className={styles.photoAvatar} />
            ) : (
              <p className={styles.empty}>لا توجد صورة بعد</p>
            )}
            <div className={styles.photoActions}>
              <label className={`btn btn-ghost ${styles.uploadLabel}`}>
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
          <div className={styles.photoBlock}>
            <p>صورة الغلاف</p>
            {me.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.cover_url} alt="صورة الغلاف" className={styles.photoCover} />
            ) : (
              <p className={styles.empty}>لا توجد صورة غلاف بعد</p>
            )}
            <div className={styles.photoActions}>
              <label className={`btn btn-ghost ${styles.uploadLabel}`}>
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
        <p className={styles.photoHint}>الصور المسموحة: JPG / PNG / WebP / GIF — بحد أقصى 5MB.</p>
      </Card>

      <Card>
        <h2 className={styles.sectionTitle}>🔄 الدور</h2>
        <p className={styles.sectionDesc}>
          دورك الحالي: <strong>{me.role === 'traveler' ? 'مسافر' : 'مستكشف'}</strong> — التبديل لا يفقد أي بيانات
          (تجاربك ومحفوظاتك ومتابعاتك تبقى كما هي).
        </p>
        <button type="button" className="btn btn-gold" onClick={() => void switchRole()} disabled={busy}>
          التبديل إلى {me.role === 'traveler' ? 'مستكشف' : 'مسافر'}
        </button>
      </Card>

      {MONEY_FEATURES && (
<Card>
        <h2 className={styles.sectionTitle}>💬 سعر الاستشارة</h2>
        <p className={styles.sectionDesc}>سعر جلسة الاستشارة معك بالدولار. اتركه فارغاً أو 0 لتعطيل الاستشارات.</p>
        <form onSubmit={saveConsultPrice} className={styles.inlineForm}>
          <label>
            السعر ($)
            <input
              type="number"
              min={0}
              step={0.5}
              value={consultUsd}
              onChange={(e) => setConsultUsd(e.target.value)}
              dir="ltr"
            />
          </label>
          <button type="submit" className="btn" disabled={busy}>
            حفظ السعر
          </button>
        </form>
      </Card>
)}

      {MONEY_FEATURES && (
<Card>
        <h2 className={styles.sectionTitle}>🎁 كود الإحالة الخاص بي</h2>
        {referral ? (
          <div>
            <p>
              كودك: <span className={styles.referralCode}>{referral.referral_code ?? me.referral_code}</span>
            </p>
            {(typeof referral.referrals_count === 'number' || typeof referral.earned_cents === 'number') && (
              <div className={styles.referralStats}>
                {typeof referral.referrals_count === 'number' && (
                  <span className={styles.referralStat}>
                    انضم عبر كودك: <b>{referral.referrals_count}</b>
                  </span>
                )}
                {typeof referral.earned_cents === 'number' && (
                  <span className={styles.referralStat}>
                    أرباح الإحالة: <b>${(referral.earned_cents / 100).toFixed(2)}</b>
                  </span>
                )}
              </div>
            )}
            <p className={styles.sectionDesc} style={{ marginTop: '0.8rem' }}>
              شارك كودك مع أصدقائك؛ عند تسجيلهم به تُسجَّل الإحالة في حسابك.
            </p>
          </div>
        ) : (
          <div>
            <p>
              كودك: <span className={styles.referralCode}>{me.referral_code}</span>
            </p>
            {referralError && <p className={styles.sectionDesc}>{referralError}</p>}
          </div>
        )}
      </Card>
)}

      <Card>
        <h2 className={styles.sectionTitle}>🔖 تجاربي المحفوظة</h2>
        {saved === null ? (
          <p className={styles.empty}>{savedError || 'جارٍ التحميل…'}</p>
        ) : saved.length === 0 ? (
          <p className={styles.empty}>لا توجد تجارب محفوظة بعد.</p>
        ) : (
          <div className={styles.savedGrid}>
            {saved.map((e) => {
              const photo = coverFor(e.country_code, e.cover_image_url);
              return (
                <Link key={e.id} href={`/experience/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className={styles.savedCard}>
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt={e.title} className={styles.savedPhoto} />
                    )}
                    <div className={styles.savedBody}>
                      <strong>{e.title}</strong>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <h2 className={styles.sectionTitle}>🗑 حذف الحساب نهائيًا</h2>
        <p className={styles.sectionDesc}>الحذف نهائي ولا يمكن التراجع عنه: هيتمسح ملفك وتجاربك وتعليقاتك وقصصك وصورك ومتابعاتك وخطط رحلاتك. اكتب كلمة المرور وأكّد عشان تكمل.</p>
        <form onSubmit={async (e) => { e.preventDefault(); if (!deleteConfirm) { setError('لازم تأكد إنك فاهم إن الحذف نهائي'); return; } const r = await fetch('/api/account/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: deletePassword, confirm: true }) }); const d = await r.json().catch(() => ({})); if (d.ok) window.location.href = '/'; else setError(d.error || 'تعذّر حذف الحساب'); }} style={{ display: 'grid', gap: '0.75rem', maxWidth: 420 }}>
          <label>كلمة المرور<input type="password" required value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} /></label>
          <label style={{ display: 'flex', gap: '0.5rem' }}><input type="checkbox" checked={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.checked)} /> فاهم إن الحذف نهائي وكل بياناتي هتتمسح</label>
          <button type="submit" className="btn" style={{ background: '#b91c1c', color: '#fff' }}>حذف حسابي وبياناتي نهائيًا</button>
        </form>
      </Card>

      <Card>
        <div className={styles.footerActions}>
          <Link href={`/profile/${me.id}`} className="btn btn-ghost">
            عرض ملفي العام
          </Link>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
            تسجيل الخروج
          </button>
        </div>
      </Card>
    </Shell>
  );
}
