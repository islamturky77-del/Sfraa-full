'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ErrorBox, Shell } from '@/components/ui';
import s from './auth.module.css';

type Mode = 'login' | 'register';

interface ApiUser {
  id: string;
  name: string;
  role: string;
}

async function postAuth(action: string, body: Record<string, unknown>): Promise<{ ok: boolean; error?: string; user?: ApiUser }> {
  const r = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...body }),
  });
  return r.json() as Promise<{ ok: boolean; error?: string; user?: ApiUser }>;
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'traveler' | 'explorer'>('traveler');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await postAuth('login', { email, password })
          : await postAuth('register', { name, username, email, password, role, referral_code: referralCode || undefined });
      if (!res.ok) {
        setError(res.error || 'حدث خطأ، حاول مجدداً');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  async function demo(email: string) {
    setError('');
    setBusy(true);
    try {
      const res = await postAuth('login', { email, password: 'demo1234' });
      if (!res.ok) {
        setError(res.error || 'تعذّر الدخول بالحساب التجريبي');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <div className={s.wrap}>
        <div className={s.card}>
          <div className={s.topBar} />
          <div className={s.inner}>
            <p className={s.logo}>sfraa <span>سفرة</span></p>
            <p className={s.tagline}>تجارب سفر حقيقية من مسافرين حقيقيين ✈️</p>
            <h1 className={s.title}>{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h1>
            <p className={s.subtitle}>
              {mode === 'login'
                ? 'أهلاً بعودتك إلى سفرة — شارك تجارب سفرك مع العالم.'
                : 'انضم إلى سفرة وابدأ بمشاركة تجارب سفرك وكسب الأرباح.'}
            </p>

            <div className={s.toggle}>
              <button type="button" className={mode === 'login' ? 'btn' : 'btn btn-ghost'} onClick={() => setMode('login')}>
                تسجيل الدخول
              </button>
              <button type="button" className={mode === 'register' ? 'btn' : 'btn btn-ghost'} onClick={() => setMode('register')}>
                حساب جديد
              </button>
            </div>

            <ErrorBox msg={error} />

            <form onSubmit={submit} className={s.form}>
              {mode === 'register' && (
                <>
                  <label>
                    الاسم الكامل
                    <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="مثال: ليلى حسن" />
                  </label>
                  <label>
                    اسم المستخدم
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      placeholder="layla_hassan"
                      dir="ltr"
                      style={{ textAlign: 'left' }}
                    />
                  </label>
                </>
              )}
              <label>
                البريد الإلكتروني
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  dir="ltr"
                  style={{ textAlign: 'left' }}
                />
              </label>
              <label>
                كلمة المرور
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="6 أحرف على الأقل"
                  dir="ltr"
                  style={{ textAlign: 'left' }}
                />
              </label>
              {mode === 'register' && (
                <>
                  <fieldset className={s.roleBox}>
                    <legend>أنا…</legend>
                    <label className={s.roleOption}>
                      <input type="radio" name="role" checked={role === 'traveler'} onChange={() => setRole('traveler')} />
                      مسافر — أشارك تجاربي وأكسب منها
                    </label>
                    <label className={s.roleOption}>
                      <input type="radio" name="role" checked={role === 'explorer'} onChange={() => setRole('explorer')} />
                      مستكشف — أتابع المسافرين وأخطط لرحلاتي
                    </label>
                    <p className={s.roleNote}>
                      يمكنك تبديل دورك لاحقاً من صفحة حسابي دون فقدان أي بيانات.
                    </p>
                  </fieldset>
                  <label>
                    كود الإحالة (اختياري)
                    <input
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value)}
                      placeholder="مثال: SF1A2B3C"
                      dir="ltr"
                      style={{ textAlign: 'left' }}
                    />
                  </label>
                </>
              )}
              <button type="submit" className={`btn btn-gold ${s.submit}`} disabled={busy}>
                {busy ? 'جارٍ التنفيذ…' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
              </button>
            </form>

            <hr className={s.divider} />
            <div className={s.demoBox}>
              <h3>✨ جرّب بحساب تجريبي</h3>
              <p>كلمة المرور للحسابين التجريبيين: <code>demo1234</code><br />البريد التجريبي: <code>layla@sfraa.demo</code></p>
              <div className={s.demoBtns}>
                <button type="button" className="btn btn-ghost" onClick={() => demo('layla@sfraa.demo')} disabled={busy}>
                  دخول كـ ليلى (مسافرة)
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => demo('omar@sfraa.demo')} disabled={busy}>
                  دخول كـ عمر (مرشد)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
