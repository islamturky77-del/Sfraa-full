'use client';

/**
 * Mobile bottom navigation (brand wave A) — five destinations max:
 * home, search, publish (raised saffron CTA in the center), passport,
 * account. Rendered by the Shell (src/components/ui.tsx) on every page
 * that uses it; visible only ≤760px (see globals.css .bottom-nav, which
 * also reserves body bottom padding + safe-area while it is present).
 * Hidden on auth and immersive/full-screen routes where a fixed bar
 * would fight the content or the keyboard. Money routes are never here.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT, type DictKey } from '@/lib/i18n';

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
  href: string;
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
    labelKey: 'nav.search',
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
    href: '/passport',
    labelKey: 'nav.passportShort',
    icon: (
      <svg {...iconProps}>
        <rect x="5.5" y="3.5" width="13" height="17" rx="2" />
        <circle cx="12" cy="10.5" r="3" />
        <path d="M9 17.5h6" />
      </svg>
    ),
  },
  {
    href: '/account',
    labelKey: 'nav.account',
    also: ['/profile', '/notifications'],
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="8" r="3.6" />
        <path d="M5 20c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8" />
      </svg>
    ),
  },
];

function isActive(pathname: string, item: Item): boolean {
  if (item.href === '/') return pathname === '/';
  const prefixes = [item.href, ...(item.also ?? [])];
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function BottomNav() {
  const pathname = usePathname() ?? '/';
  const t = useT();

  if (HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return null;
  }

  return (
    <nav className="bottom-nav" aria-label={t('nav.bottomLabel')}>
      <ul className="bottom-nav-list">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item);
          return (
            <li key={item.href} className="bottom-nav-item">
              <Link
                href={item.href}
                className={`bottom-nav-link${item.cta ? ' bottom-nav-cta' : ''}${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                aria-label={item.cta ? t('nav.publishAria') : undefined}
              >
                <span className="bottom-nav-icon">{item.icon}</span>
                <span className="bottom-nav-label">{t(item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
