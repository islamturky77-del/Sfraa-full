'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useT } from '@/lib/i18n';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BottomNav } from '@/components/BottomNav';
import { BrandEmptyState } from '@/components/BrandStates';
import { MoreMenu, SECONDARY_ROUTE_PREFIXES, type NavUser } from '@/components/MoreMenu';

export function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname() ?? '/';
  const [moreOpen, setMoreOpen] = useState(false);
  const [user, setUser] = useState<NavUser>(null);
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.user) setUser(d.user);
      })
      .catch(() => undefined);
  }, []);

  const primaryLinks = [
    { href: '/', label: t('nav.home') },
    { href: '/search', label: t('nav.discover') },
    { href: '/passport', label: t('nav.passport') },
    { href: '/game', label: t('nav.game') },
  ];
  const isPrimaryActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const moreActive = SECONDARY_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const initials = user?.name?.trim().slice(0, 1) || 'س';

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="logo" aria-label="سفرة — الرئيسية">
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#14575a"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fbf6ec" strokeWidth="3.2"/><circle cx="32" cy="32" r="11.5" fill="none" stroke="#a8c3a5" strokeWidth="2"/><path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#fbf6ec" strokeWidth="3" strokeLinecap="round"/><path d="M20 43c6-9 10-3 15-9 3-4 6-6 10-6" fill="none" stroke="#f0b27a" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 6"/><circle cx="32" cy="32" r="3" fill="#fbf6ec"/><path d="M45 18c3.8 0 6 2.4 6 5.2 0 4-6 8.8-6 8.8s-6-4.8-6-8.8C39 20.4 41.2 18 45 18z" fill="#f0b27a"/><circle cx="45" cy="23.2" r="2.2" fill="#14575a"/></svg>
            <span>سفرة <small>Sfraa</small></span>
          </Link>

          <nav className="nav nav-primary" aria-label={t('nav.bottomLabel')}>
            {primaryLinks.map((link) => {
              const active = isPrimaryActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={active ? 'is-active' : undefined}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
            <button
              type="button"
              className={`nav-more-button${moreActive || moreOpen ? ' is-active' : ''}`}
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
            >
              {t('nav.more')}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </nav>

          <div className="topbar-actions">
            <Link href="/publish" className="btn btn-gold topbar-publish">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {t('nav.publish')}
            </Link>
            <Link href="/search" className="topbar-icon-button topbar-search" aria-label="ابحث في سفرة">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" />
              </svg>
            </Link>
            <Link href="/notifications" className="topbar-icon-button" aria-label="الإشعارات">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>
              </svg>
            </Link>
            <span className="topbar-theme"><ThemeToggle /></span>
            {user ? (
              <Link href="/account" className="topbar-avatar" aria-label={`حسابي: ${user.name}`} title={user.name}>
                {user.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatar_url} alt="" />
                ) : (
                  <span aria-hidden="true">{initials}</span>
                )}
              </Link>
            ) : (
              <Link href="/auth" className="topbar-avatar topbar-avatar-guest" aria-label={t('auth.login')} title={t('auth.login')}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.6" /><path d="M5 20c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8" />
                </svg>
              </Link>
            )}
          </div>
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
      <BottomNav onMore={() => setMoreOpen(true)} moreOpen={moreOpen} />
      <MoreMenu
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        user={user}
        controls={(
          <>
            <span>المظهر واللغة</span>
            <span className="more-menu-control-actions">
              <ThemeToggle />
              <LanguageToggle fixed={false} />
            </span>
          </>
        )}
      />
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
