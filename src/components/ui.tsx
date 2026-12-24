'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { LanguageToggle } from '@/components/LanguageToggle';
import { MONEY_FEATURES } from '@/lib/features';

export function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.user) setUser(d.user);
      })
      .catch(() => undefined);
  }, []);
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="logo" aria-label="سفرة — الرئيسية">
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#073b3a"/><path d="M14 42c7-14 12-4 18-12 5-7 10-8 16-6" fill="none" stroke="#f7f0e3" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 7"/><circle cx="14" cy="42" r="4" fill="#c8552e"/><circle cx="49" cy="24" r="5" fill="#e9a23b"/></svg>
            <span>سفرة <small>SFRAA</small></span>
          </Link>
          <nav className="nav">
            <Link href="/">{t('nav.home')}</Link>
            <Link href="/challenges">{t('nav.challenges')}</Link>
            <Link href="/game">{t('nav.game')}</Link>
            <Link href="/phrases">{t('nav.phrases')}</Link>
            <Link href="/passport">{t('nav.passport')}</Link>
            <Link href="/planner">{t('nav.planner')}</Link>
            <Link href="/map">الخريطة</Link>
            <Link href="/search">بحث</Link>
            <Link href="/around">لف العالم</Link>
            <Link href="/group-trips">رحلات جماعية</Link>
            <Link href="/golden-ticket">التذكرة الذهبية</Link>
            <Link href="/creators">صنّاع المحتوى</Link>
            <Link href="/visa">فحص الفيزا</Link>
            <Link href="/scam-shield">درع النصب</Link>
            <Link href="/camera-translator">مترجم الكاميرا</Link>
            <Link href="/conversation-translator">مترجم المحادثة</Link>
            <Link href="/cultures">ثقافات</Link>
            {MONEY_FEATURES && (
              <>
                <Link href="/guides">{t('nav.guides')}</Link>
                <Link href="/trips">{t('nav.trips')}</Link>
                <Link href="/market">{t('nav.market')}</Link>
                <Link href="/bring">{t('nav.bring')}</Link>
                <Link href="/earnings">{t('nav.earnings')}</Link>
                <Link href="/gold">{t('nav.gold')}</Link>
              </>
            )}
          </nav>
          <span style={{ flex: 1 }} />
          <LanguageToggle fixed={false} />
          {user ? (
            <>
              <Link href="/account" style={{ color: 'var(--brand-petrol)', fontWeight: 700 }}>
                {user.name} ({user.role === 'traveler' ? t('auth.traveler') : t('auth.explorer')})
              </Link>
              <Link href="/notifications" aria-label="الإشعارات" style={{ color: 'var(--brand-petrol)', display: 'inline-flex', padding: 10 }}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>
              </Link>
            </>
          ) : (
            <Link href="/auth" className="btn btn-gold">
              {t('auth.login')}
            </Link>
          )}
        </div>
      </header>
      <main className="container">{children}</main>
      <footer style={{ textAlign: 'center', color: 'var(--brand-muted)', padding: '1.5rem', fontSize: '0.9rem' }}>
        {t('footer.tagline')}
        <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/privacy">سياسة الخصوصية</Link>
          <Link href="/terms">شروط الاستخدام</Link>
          <Link href="/support">الدعم والتواصل</Link>
          <Link href="/delete-account">حذف الحساب</Link>
        </div>
      </footer>
    </>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  return <div className="card">{children}</div>;
}

export function ErrorBox({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="error">{msg}</div>;
}

/**
 * Respectful Arabic empty state in the app identity (purple/gold card):
 * use wherever a list/section has nothing to show yet instead of a bare
 * "لا يوجد" line. Optional call-to-action link and/or custom children.
 */
export function EmptyState({
  icon = '',
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: {
  icon?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className="card"
      role="status"
      style={{
        textAlign: 'center',
        padding: '2rem 1.25rem',
        background: 'var(--brand-card)',
        borderStyle: 'dashed',
        borderColor: 'var(--purple)',
      }}
    >
      <div aria-hidden="true" style={{ fontSize: '2.4rem', lineHeight: 1.2 }}>
        {icon}
      </div>
      <h3 style={{ margin: '0.5rem 0 0.25rem', color: 'var(--purple-dark)' }}>{title}</h3>
      {description && (
        <p className="muted" style={{ margin: '0 auto', maxWidth: '28rem' }}>
          {description}
        </p>
      )}
      {actionLabel && actionHref && (
        <p style={{ marginTop: '1rem' }}>
          <Link href={actionHref} className="btn btn-gold">
            {actionLabel}
          </Link>
        </p>
      )}
      {children}
    </div>
  );
}
