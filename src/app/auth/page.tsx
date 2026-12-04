'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, ErrorBox, Shell } from '@/components/ui';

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
      <Card>
        <h1>{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h1>
        <p style={{ color: '#6b7280' }}>
          {mode === 'login'
            ? 'أهلاً بعودتك إلى سفرة — شارك تجارب سفرك مع العالم.'
            : 'انضم إلى سفرة وابدأ بمشاركة تجارب سفرك وكسب الأرباح.'}
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', margin: '1rem 0' }}>
          <button type="button" className={mode === 'login' ? 'btn' : 'btn btn-ghost'} onClick={() => setMode('login')}>
            تسجيل الدخول
          </button>
          <button type="button" className={mode === 'register' ? 'btn' : 'btn btn-ghost'} onClick={() => setMode('register')}>
            حساب جديد
          </button>
        </div>

        <ErrorBox msg={error} />

        <form onSubmit={submit} style={{ display: 'grid', gap: '0.75rem', maxWidth: 480 }}>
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
              <fieldset style={{ border: '1px solid #e5e7eb', borderRadius: '0.6rem', padding: '0.75rem' }}>
                <legend>أنا…</legend>
                <label style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <input type="radio" name="role" checked={role === 'traveler'} onChange={() => setRole('traveler')} />
                  مسافر — أشارك تجاربي وأكسب منها
                </label>
                <label style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <input type="radio" name="role" checked={role === 'explorer'} onChange={() => setRole('explorer')} />
                  مستكشف — أتابع المسافرين وأخطط لرحلاتي
                </label>
                <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: '0.5rem 0 0' }}>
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
          <button type="submit" className="btn btn-gold" disabled={busy}>
            {busy ? 'جارٍ التنفيذ…' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
          </button>
        </form>

        <hr style={{ margin: '1.5rem 0', borderColor: '#e5e7eb' }} />
        <h3>جرّب بحساب تجريبي</h3>
        <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>كلمة المرور للحسابين التجريبيين: demo1234</p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={() => demo('layla@sfraa.demo')} disabled={busy}>
            دخول كـ ليلى (مسافرة)
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => demo('omar@sfraa.demo')} disabled={busy}>
            دخول كـ عمر (مرشد)
          </button>
        </div>
      </Card>
    </Shell>
  );
}
