'use client';

/**
 * Mobile bottom navigation (brand wave A) — five destinations max:
 * home, discover, publish (raised CTA in the center), reels,
 * and More (grouped sheet for every secondary section). Rendered by the Shell (src/components/ui.tsx) on every page
 * that uses it; visible only ≤760px (see globals.css .bottom-nav, which
 * also reserves body bottom padding + safe-area while it is present).
 * Hidden on auth and immersive/full-screen routes where a fixed bar
 * would fight the content or the keyboard. Money routes are never here.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT, type DictKey } from '@/lib/i18n';
import { SECONDARY_ROUTE_PREFIXES } from '@/components/MoreMenu';

const HIDDEN_PREFIXES = [
  '/auth',
  '/admin',
  '/around',
  '/map',
  '/camera-translator',
  '/conversation-translator',
  '/delete-account',
];

type Item = {
  href?: string;
  action?: 'more';
  labelKey: DictKey;
  icon: React.ReactNode;
  cta?: boolean;
  /** extra pathname prefixes that should light this item up */
  also?: string[];
};

const iconProps = {
  width: 23,
  height: 23,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

const ITEMS: Item[] = [
  {
    href: '/',
    labelKey: 'nav.home',
    icon: (
      <svg {...iconProps}>
        <path d="M4 11.5 12 4l8 7.5" />
        <path d="M6 10v9h12v-9" />
        <path d="M10 19v-5h4v5" />
      </svg>
    ),
  },
  {
    href: '/search',
    labelKey: 'nav.discover',
    also: ['/country', '/experience', '/creators'],
    icon: (
      <svg {...iconProps}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </svg>
    ),
  },
  {
    href: '/publish',
    labelKey: 'nav.publish',
    cta: true,
    icon: (
      <svg {...iconProps} width={26} height={26} strokeWidth={2.1}>
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    href: '/reels',
    labelKey: 'nav.reels',
    icon: (
      <svg {...iconProps}>
        <rect x="5" y="3.5" width="14" height="17" rx="3" />
        <path d="m10.5 9 5 3-5 3z" fill="currentColor" stroke="none" />
        <path d="M5 8h14M5 16h14" />
      </svg>
    ),
  },
  {
    action: 'more',
    labelKey: 'nav.more',
    also: SECONDARY_ROUTE_PREFIXES,
    icon: (
      <svg {...iconProps}>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    ),
  },
];

function isActive(pathname: string, item: Item): boolean {
  if (item.href === '/') return pathname === '/';
  const prefixes = [...(item.href ? [item.href] : []), ...(item.also ?? [])];
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function BottomNav({ onMore, moreOpen = false }: { onMore: () => void; moreOpen?: boolean }) {
  const pathname = usePathname() ?? '/';
  const t = useT();

  if (HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return null;
  }

  return (
    <nav className="bottom-nav" aria-label={t('nav.bottomLabel')}>
      <ul className="bottom-nav-list">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item) || (item.action === 'more' && moreOpen);
          const className = `bottom-nav-link${item.cta ? ' bottom-nav-cta' : ''}${active ? ' is-active' : ''}`;
          const content = (
            <>
              <span className="bottom-nav-icon">{item.icon}</span>
              <span className="bottom-nav-label">{t(item.labelKey)}</span>
            </>
          );
          return (
            <li key={item.href ?? item.action} className="bottom-nav-item">
              {item.action === 'more' ? (
                <button
                  type="button"
                  className={className}
                  onClick={onMore}
                  aria-haspopup="dialog"
                  aria-expanded={moreOpen}
                  aria-label={t('nav.moreAria')}
                >
                  {content}
                </button>
              ) : (
                <Link
                  href={item.href!}
                  className={className}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.cta ? t('nav.publishAria') : undefined}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
