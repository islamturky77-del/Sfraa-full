'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BottomNav } from '@/components/BottomNav';
import { BrandEmptyState } from '@/components/BrandStates';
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
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#14575a"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fbf6ec" strokeWidth="3.2"/><circle cx="32" cy="32" r="11.5" fill="none" stroke="#a8c3a5" strokeWidth="2"/><path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#fbf6ec" strokeWidth="3" strokeLinecap="round"/><path d="M20 43c6-9 10-3 15-9 3-4 6-6 10-6" fill="none" stroke="#f0b27a" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 6"/><circle cx="32" cy="32" r="3" fill="#fbf6ec"/><path d="M45 18c3.8 0 6 2.4 6 5.2 0 4-6 8.8-6 8.8s-6-4.8-6-8.8C39 20.4 41.2 18 45 18z" fill="#f0b27a"/><circle cx="45" cy="23.2" r="2.2" fill="#14575a"/></svg>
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
          <ThemeToggle />
          <LanguageToggle fixed={false} />
          {user ? (
            <>
              <Link href="/account" style={{ color: 'var(--accent-strong)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
                {user.name} ({user.role === 'traveler' ? t('auth.traveler') : t('auth.explorer')})
              </Link>
              <Link href="/notifications" aria-label="الإشعارات" style={{ color: 'var(--accent-strong)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44 }}>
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
      <footer style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem', fontSize: '0.9rem' }}>
        {t('footer.tagline')}
        <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/privacy">سياسة الخصوصية</Link>
          <Link href="/terms">شروط الاستخدام</Link>
          <Link href="/support">الدعم والتواصل</Link>
          <Link href="/delete-account">حذف الحساب</Link>
        </div>
      </footer>
      <BottomNav />
    </>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={className ? `card ${className}` : 'card'}>{children}</div>;
}

export function ErrorBox({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <div className="error" role="alert">
      {msg}
    </div>
  );
}

/**
 * Branded Arabic empty state (route mark, no emoji icon). The legacy
 * `icon` prop is accepted for call-site compatibility but intentionally
 * not rendered — DESIGN.md bans emoji as interface icons.
 */
export function EmptyState({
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
    <BrandEmptyState
      title={title}
      description={description}
      actionLabel={actionLabel}
      actionHref={actionHref}
    >
      {children}
    </BrandEmptyState>
  );
}
