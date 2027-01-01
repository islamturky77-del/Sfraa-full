'use client';

/**
 * Professional overflow navigation for sfraa.
 *
 * Primary navigation stays intentionally small (header on desktop,
 * five-item bottom bar on mobile). Every secondary destination lives
 * here, grouped by intent, with local search. The same sheet is used
 * by the desktop «المزيد» button and the mobile bottom-nav «المزيد»
 * button, so there is one predictable place for everything else.
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MONEY_FEATURES } from '@/lib/features';
import { m } from 'motion/react';
import { SFRAA_TRANSITION } from '@/components/Animated';

export type NavUser = {
  name: string;
  role: string;
  is_admin?: boolean;
  avatar_url?: string | null;
} | null;

type NavItem = {
  href: string;
  label: string;
  description: string;
  keywords: string;
  icon: IconName;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

type IconName =
  | 'compass' | 'map' | 'play' | 'culture' | 'creators' | 'planner'
  | 'group' | 'visa' | 'shield' | 'phrases' | 'camera' | 'chat'
  | 'ticket' | 'challenge' | 'game' | 'poll' | 'account' | 'passport'
  | 'bell' | 'publish' | 'support' | 'privacy' | 'terms' | 'trash'
  | 'admin' | 'money' | 'cinema';

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  map: <><path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2-6-2Z" /><path d="M9 4v14M15 6v14" /></>,
  play: <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="m10 9 5 3-5 3z" /></>,
  culture: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" /></>,
  creators: <><circle cx="9" cy="8" r="3.5" /><path d="M3.5 20c.8-3.2 2.8-4.8 5.5-4.8s4.7 1.6 5.5 4.8M16 5.5a3.5 3.5 0 0 1 0 6.5M17.5 15.4c1.7.7 2.7 2.2 3.1 4.6" /></>,
  planner: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16M8 14h3M8 17h6" /></>,
  group: <><circle cx="8" cy="9" r="3" /><circle cx="17" cy="10" r="2.5" /><path d="M3 20c.6-3.4 2.4-5 5-5s4.4 1.6 5 5M14.5 15.5c2.8-.3 4.8 1.2 5.5 4.5" /></>,
  visa: <><rect x="5" y="3.5" width="14" height="17" rx="2" /><path d="m9 12 2 2 4-4M9 17.5h6" /></>,
  shield: <><path d="M12 3 5 5.5v5c0 4.8 2.9 8 7 10 4.1-2 7-5.2 7-10v-5z" /><path d="m9 12 2 2 4-4" /></>,
  phrases: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12.5h5" /></>,
  camera: <><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  chat: <><path d="M4 5h13v10H9l-5 4z" /><path d="M17 9h3v9l-3-2.5" /></>,
  ticket: <><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1a2.5 2.5 0 0 0 0-5z" /><path d="M13 6v2M13 11v2M13 16v2" /></>,
  challenge: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" /></>,
  game: <><path d="M7 8h10a5 5 0 0 1 4.7 6.7c-.5 1.5-2.2 2.1-3.5 1.2L16.5 14h-9L5.8 15.9c-1.3.9-3 .3-3.5-1.2A5 5 0 0 1 7 8Z" /><path d="M8 11v4M6 13h4M16.5 11.5h.01M18.5 13.5h.01" /></>,
  poll: <><path d="M5 20V10M12 20V4M19 20v-7" /></>,
  account: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8" /></>,
  passport: <><rect x="5.5" y="3.5" width="13" height="17" rx="2" /><circle cx="12" cy="10.5" r="3" /><path d="M9 17.5h6" /></>,
  bell: <><path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  publish: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  support: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5A2.7 2.7 0 0 1 12 8c1.5 0 2.7 1 2.7 2.3 0 1.8-2.7 2-2.7 3.7M12 17.5h.01" /></>,
  privacy: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2.5" /></>,
  terms: <><path d="M7 3.5h7L19 8v12.5H7z" /><path d="M14 3.5V8h5M10 12h5M10 15.5h5" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" /></>,
  admin: <><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.8" /><path d="M6.5 9.5h.01M17.5 14.5h.01" /></>,
  cinema: <><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4" /></>,
};

function NavIcon({ name }: { name: IconName }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

function buildGroups(user: NavUser): NavGroup[] {
  const groups: NavGroup[] = [
    {
      title: 'اكتشف',
      items: [
        { href: '/search', label: 'الدول والتجارب', description: 'ابحث وفلتر حكايات المسافرين', keywords: 'search countries experiences بحث دول تجارب', icon: 'compass' },
        { href: '/map', label: 'خريطة التجارب', description: 'شوف الحكايات على الخريطة', keywords: 'map globe خريطة كرة', icon: 'map' },
        { href: '/around', label: 'لف العالم', description: 'قصص وتجارب بملء الشاشة', keywords: 'stories reels قصص ريلز حول العالم', icon: 'play' },
        { href: '/cultures', label: 'ثقافات', description: 'عادات وحكايات من بلاد العالم', keywords: 'cultures ثقافات عادات', icon: 'culture' },
        { href: '/creators', label: 'صنّاع المحتوى', description: 'مسافرون يستحقون المتابعة', keywords: 'creators صناع محتوى مسافرون', icon: 'creators' },
        { href: '/search', label: 'السينما', description: 'من تبويب السينما داخل صفحة الدولة', keywords: 'cinema movies سينما أفلام', icon: 'cinema' },
      ],
    },
    {
      title: 'خطط وسافر بأمان',
      items: [
        { href: '/planner', label: 'مخطط الرحلة', description: 'ابنِ أيام رحلتك حسب ميزانيتك', keywords: 'planner plan مخطط خطة رحلة', icon: 'planner' },
        { href: '/group-trips', label: 'رحلات جماعية', description: 'سافر مع ناس على نفس الطريق', keywords: 'group trips رحلات جماعية مجموعة', icon: 'group' },
        { href: '/visa', label: 'فحص التأشيرة', description: 'اعرف متطلبات الدخول قبل السفر', keywords: 'visa تأشيرة فيزا دخول', icon: 'visa' },
        { href: '/scam-shield', label: 'درع النصب', description: 'تنبيهات احتيال حسب الوجهة', keywords: 'scam safety نصب أمان احتيال', icon: 'shield' },
        { href: '/phrases', label: 'عبارات المسافر', description: 'عبارات جاهزة بصوت طبيعي', keywords: 'phrases language عبارات لغة', icon: 'phrases' },
        { href: '/camera-translator', label: 'مترجم الكاميرا', description: 'ترجم القوائم واللافتات بصورة', keywords: 'camera translator ocr مترجم كاميرا', icon: 'camera' },
        { href: '/conversation-translator', label: 'مترجم المحادثة', description: 'اتكلم وترجم في الحال', keywords: 'conversation translator voice مترجم محادثة صوت', icon: 'chat' },
      ],
    },
    {
      title: 'العب وشارك',
      items: [
        { href: '/game', label: 'قطة سفرة', description: 'العب واجمع تقدمك كل يوم', keywords: 'game cat لعبة قطة', icon: 'game' },
        { href: '/challenges', label: 'التحديات', description: 'تحديات سفر ومهام أسبوعية', keywords: 'challenges تحديات مهام', icon: 'challenge' },
        { href: '/golden-ticket', label: 'التذكرة الذهبية', description: 'نقاط نشاطك وترتيب الشهر', keywords: 'golden ticket points تذكرة ذهبية نقاط', icon: 'ticket' },
        { href: '/polls', label: 'استطلاعات المسافرين', description: 'صوّت وشوف اختيارات الناس', keywords: 'polls vote استطلاعات تصويت', icon: 'poll' },
      ],
    },
    {
      title: 'حسابي',
      items: [
        { href: user ? '/account' : '/auth', label: user ? 'حسابي وإعداداتي' : 'تسجيل الدخول', description: user ? user.name : 'ادخل أو اعمل حساب جديد', keywords: 'account settings login حساب إعدادات دخول', icon: 'account' },
        { href: '/passport', label: 'جواز السفر', description: 'أختامك ومستواك وترتيبك', keywords: 'passport جواز باسبور أختام', icon: 'passport' },
        { href: '/notifications', label: 'الإشعارات', description: 'ردود وتفاعلات وتنبيهات', keywords: 'notifications إشعارات تنبيهات', icon: 'bell' },
        { href: '/publish', label: 'انشر تجربة', description: 'شارك حكاية سفرك الحقيقية', keywords: 'publish post انشر تجربة', icon: 'publish' },
      ],
    },
    {
      title: 'مساعدة وقانوني',
      items: [
        { href: '/support', label: 'الدعم والتواصل', description: 'كلمنا لو محتاج مساعدة', keywords: 'support help دعم مساعدة تواصل', icon: 'support' },
        { href: '/privacy', label: 'سياسة الخصوصية', description: 'بياناتك بتتستخدم إزاي', keywords: 'privacy خصوصية بيانات', icon: 'privacy' },
        { href: '/terms', label: 'شروط الاستخدام', description: 'قواعد استخدام سفرة', keywords: 'terms شروط استخدام', icon: 'terms' },
        { href: '/delete-account', label: 'حذف الحساب', description: 'طلب حذف حسابك وبياناتك', keywords: 'delete account حذف حساب', icon: 'trash' },
      ],
    },
  ];

  if (MONEY_FEATURES) {
    groups.splice(3, 0, {
      title: 'خدمات سفرة',
      items: [
        { href: '/guides', label: 'مرشد محلي', description: 'مرشدون محليون بالساعة', keywords: 'guides مرشد محلي', icon: 'compass' },
        { href: '/trips', label: 'رحلات منظمة', description: 'رحلات وتجارب منظمة', keywords: 'trips رحلات منظمة', icon: 'group' },
        { href: '/consultations', label: 'استشارات سفر', description: 'استشارة من مسافر خبير', keywords: 'consultations استشارات', icon: 'chat' },
        { href: '/market', label: 'سوق الهدايا', description: 'هدايا وتذكارات المسافرين', keywords: 'market gifts سوق هدايا', icon: 'money' },
        { href: '/bring', label: 'جبلي معاك', description: 'اطلب حاجة من مسافر راجع', keywords: 'bring جبلي معاك', icon: 'ticket' },
        { href: '/earnings', label: 'الأرباح', description: 'أرباحك ومدفوعاتك', keywords: 'earnings أرباح مدفوعات', icon: 'money' },
        { href: '/gold', label: 'النادي الذهبي', description: 'مزايا عضوية سفرة', keywords: 'gold club نادي ذهبي', icon: 'ticket' },
      ],
    });
  }

  if (user?.is_admin) {
    groups.push({
      title: 'الإدارة',
      items: [
        { href: '/admin', label: 'لوحة الإدارة', description: 'مراجعة المحتوى والبلاغات', keywords: 'admin إدارة لوحة', icon: 'admin' },
      ],
    });
  }

  return groups;
}

export const SECONDARY_ROUTE_PREFIXES = [
  '/map', '/around', '/passport', '/cultures', '/creators', '/planner', '/group-trips',
  '/visa', '/scam-shield', '/phrases', '/camera-translator',
  '/conversation-translator', '/game', '/challenges', '/golden-ticket',
  '/polls', '/notifications', '/support', '/privacy', '/terms',
  '/delete-account', '/admin', '/guides', '/trips', '/consultations',
  '/market', '/bring', '/earnings', '/gold',
];

export function MoreMenu({
  open,
  onClose,
  user,
  controls,
}: {
  open: boolean;
  onClose: () => void;
  user: NavUser;
  controls?: React.ReactNode;
}) {
  const pathname = usePathname() ?? '/';
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => buildGroups(user), [user]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const normalizedQuery = query.trim().toLocaleLowerCase('ar');
  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!normalizedQuery) return true;
        return `${item.label} ${item.description} ${item.keywords}`
          .toLocaleLowerCase('ar')
          .includes(normalizedQuery);
      }),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <m.div className="more-menu-backdrop" role="presentation"
      style={{ animation: 'none' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}>
      <m.section
        className="more-menu-sheet"
        style={{ animation: 'none' }}
        initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={SFRAA_TRANSITION}
        role="dialog"
        aria-modal="true"
        aria-labelledby="more-menu-title"
      >
        <div className="more-menu-handle" aria-hidden="true" />
        <div className="more-menu-head">
          <div>
            <h2 id="more-menu-title">كل أقسام سفرة</h2>
            <p>اختار القسم من غير ما تسحب شريط التنقل.</p>
          </div>
          <button type="button" className="more-menu-close" onClick={onClose} aria-label="إغلاق قائمة المزيد">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <label className="more-menu-search">
          <span className="sr-only">ابحث في أقسام سفرة</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث عن قسم… مثلًا: تأشيرة، لعبة، مترجم"
            autoComplete="off"
          />
        </label>

        {controls ? <div className="more-menu-controls">{controls}</div> : null}

        <div className="more-menu-scroll">
          {visibleGroups.length ? visibleGroups.map((group) => (
            <section className="more-menu-group" key={group.title} aria-label={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={`${group.title}-${item.href}-${item.label}`}>
                      <Link
                        href={item.href}
                        className={`more-menu-link${active ? ' is-active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                        onClick={onClose}
                      >
                        <span className="more-menu-icon"><NavIcon name={item.icon} /></span>
                        <span className="more-menu-copy">
                          <strong>{item.label}</strong>
                          <small>{item.description}</small>
                        </span>
                        <span className="more-menu-chevron" aria-hidden="true">‹</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )) : (
            <p className="more-menu-empty">مفيش قسم مطابق لبحثك. جرّب كلمة أقصر.</p>
          )}
        </div>
      </m.section>
    </m.div>
  );
}
