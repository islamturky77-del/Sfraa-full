'use client';

/**
 * Worker F (round 4, wave 2) — language switching for sfraa.
 *
 * Mirrors the public preview (~/workspace/sfraa-deploy/index.html):
 *   - one language state, 'ar' default (`S.lang` in the preview)
 *   - `toggleLang()` flips ar <-> en; the toggle button always shows the
 *     TARGET language ('EN' while Arabic, 'عربي' while English)
 *   - switching sets `document.documentElement.lang` and `dir`
 *     (rtl for ar, ltr for en) and re-renders every string from a
 *     dictionary (`t(k)` / `I[k][lang]` in the preview)
 *
 * Two additions over the preview:
 *   - the choice is persisted in localStorage ('sfraa-lang') and applied
 *     on load WITHOUT a flash by the inline script exported below
 *     (NO_FLASH_SCRIPT), which runs in <head> before first paint;
 *     the provider below only keeps React state in sync with it.
 *   - cross-tab sync via the `storage` event.
 *
 * Scope (honest): the dictionary covers the app CHROME (nav, header,
 * footer, auth labels) and the HOME page sections that live in
 * src/app/page.tsx. Keys prefixed `sections.*` are the Worker C home
 * sections (Stories / Trending / Gifts / Feed / Atlas / PWA) — they live
 * in src/components/StoriesRail.tsx, which this worker does not own, so
 * those strings are translated here and ready, but not yet wired in.
 * Experience / country / guide content is user data, not chrome: titles
 * and names stay in their original language (country names switch via
 * the `Localized` component where both ar + en names exist).
 *
 * No money rules, demo accounts, or API contracts are touched here.
 */

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type Language = 'ar' | 'en';

export const LANG_STORAGE_KEY = 'sfraa-lang';
export const DEFAULT_LANGUAGE: Language = 'ar';

const dictAr = {
  // --- App chrome: nav (Shell topbar, src/components/ui.tsx) ---
  'nav.home': 'الرئيسية',
  'nav.guides': 'مرشد محلي',
  'nav.trips': 'رحلات جماعية',
  'nav.market': 'سوق الهدايا',
  'nav.bring': 'جبلي معاك',
  'nav.challenges': 'التحديات',
  'nav.game': 'قطة سفرة',
  'nav.phrases': 'عبارات المسافر',
  'nav.passport': 'جواز السفر',
  'nav.planner': 'خطّط رحلتك',
  'nav.earnings': 'الأرباح',
  'nav.gold': 'النادي الذهبي',
  'nav.search': 'ابحث',
  'nav.publish': 'انشر',
  'nav.publishAria': 'انشر تجربة سفر',
  'nav.passportShort': 'جوازي',
  'nav.reels': 'ريلز',
  'nav.account': 'حسابي',
  'nav.bottomLabel': 'التنقل الرئيسي',
  'nav.discover': 'اكتشف',
  'nav.more': 'المزيد',
  'nav.moreAria': 'افتح كل أقسام سفرة',
  'theme.toDark': 'الوضع الليلي البترولي',
  'theme.toLight': 'الوضع النهاري',
  // --- App chrome: auth / account (Shell topbar) ---
  'auth.login': 'تسجيل الدخول',
  'auth.traveler': 'مسافر',
  'auth.explorer': 'مستكشف',
  // --- App chrome: footer (Shell) ---
  'footer.tagline': 'Sfraa — سفرة · تجارب سفر حقيقية من مسافرين حقيقيين · برعاية Islam Turky',
  // --- Language toggle + untranslated-page note ---
  'lang.toggleAria': 'تغيير اللغة',
  'lang.note':
    'محتوى هذه الصفحة ما زال بالعربية حاليًا — القوائم والأزرار فقط بالإنجليزية.',
  // --- Home page (src/app/page.tsx) ---
  'home.heroTitle': 'السفر أحلى لما يتحكي على سفرة واحدة',
  'home.heroSub':
    'تجارب سفر حقيقية من مسافرين حقيقيين — لا إعلانات. اقرأ تجربة، خطّط رحلتك، واحجز مرشدًا محليًا بالساعة.',
  'home.heroSearchPh': 'ابحث عن دولة أو مدينة أو مسافر…',
  'home.statCountries': 'دولة حول العالم',
  'home.statCountriesWithExp': 'دولة بها تجارب',
  'home.statExperiences': 'تجربة',
  'home.statViews': 'إجمالي المشاهدات',
  'home.noticeTitle': 'أهلاً بيك في سفرة.',
  'home.noticeBody': 'سجّل دخولك عشان تنشر تجاربك وتحفظها وتخطط لرحلتك الجاية.',
  'home.featuredTitle': 'حكايات تستاهل تبدأ بيها',
  'home.featuredEmpty': 'لا توجد تجارب بعد — شغّل ملف seed.sql في Supabase (انظر README).',
  'home.economy': 'اقتصادي',
  'home.luxury': 'فاخر',
  'home.experienceCount': 'تجربة',
  'home.countriesTitle': 'وجهات عليها حكايات حقيقية',
  'home.guideTitle': '🧭 مرشد محلي بالساعة',
  'home.guideText':
    'جولات مشي وطعام وتسوق مع مقيمين في مراكش وكيوتو وسانتوريني والقاهرة وإسطنبول ودبي.',
  'home.guideBtn': 'تصفح المرشدين',
  'home.tripTitle': '👥 رحلة جماعية — اليونان',
  'home.tripText': 'أثينا وسانتوريني، 15–19 مارس 2027، 5 أيام، $1,450.',
  'home.tripBtn': 'احجز مقعدك',
  'home.marketTitle': '🎁 سوق الهدايا وجبلي معاك',
  'home.marketText': 'تذكارات أصلية من رحلات حقيقية، واطلب من مسافر يجيب لك حاجة من بلد رايحها.',
  'home.marketBtn': 'تسوّق الآن',
  // --- Home sections (Worker C, src/components/StoriesRail.tsx) ---
  // Translated and ready; NOT yet wired in — that file is outside this
  // worker's owned files. Do not claim these sections are translated
  // until StoriesRail.tsx uses them.
  'sections.storiesTitle': '📸 قصص 24 ساعة — يوم المسافر لحظة بلحظة',
  'sections.storiesSub':
    'مسافرون يوثّقون يومهم الآن بصور لحظية من رحلاتهم — القصة تختفي بعد 24 ساعة من أول لقطة، فارجع كل يوم لتشاهد الجديد قبل أن يختفي.',
  'sections.trendingTitle': '🔥 الترند دلوقتي',
  'sections.trendingLive': 'مباشر',
  'sections.trendingSub': 'بيتحدّث تلقائيًا كل ساعة من نشاط المسافرين الحقيقي',
  'sections.giftsTitle': '🎁 هدايا السفر — ادعم مسافرًا',
  'sections.giftsSub':
    'زي هدايا البث المباشر في تيك توك: افتح قائمة الهدايا، اختر هدية بطابع سفر وسعرها واضح تحتها، وأرسلها لدعم مسافرك المفضل — وآخر ٥ هدايا في القائمة هي الأفخم والأغلى على الإطلاق.',
  'sections.giftsOpen': '🎁 افتح قائمة الهدايا المباشرة',
  'sections.feedTitle': 'تجارب مميزة',
  'sections.feedSub':
    'كل تجربة فيها نظامان كاملان داخل التقرير نفسه: «اقتصادي» بأقل تكلفة ذكية، و«فاخر» بأعلى رفاهية — بنفس الأيام والمدينة، اختر ما يناسبك وقارن بينهما.',
  'sections.feedSearchPh': 'ابحث عن دولة أو مدينة أو مسافر…',
  'sections.feedAll': 'الكل',
  'sections.feedEco': 'اقتصادي',
  'sections.feedLux': 'فاخر',
  'sections.feedNoResults': 'لا نتائج مطابقة — جرّب كلمة أو فلترًا آخر.',
  'sections.atlasTitle': '🌍 أطلس العالم — كل دول العالم وأشهر أماكنها',
  'sections.atlasSub':
    'كل دول العالم في مكان واحد: اختر أي دولة — حتى لو لسه ما عليهاش تجارب — لتفتح ملفها الكامل: معلومات سريعة، وقسم تجارب المسافرين فيها، ودليل «أشهر الأماكن»، وخانة «تطبيقاتي في الدولة».',
  'sections.atlasSearchPh': 'ابحث عن دولة أو عاصمة…',
  'sections.pwaTitle': '📲 ثبّت Sfraa على موبايلك',
  'sections.pwaSub': 'افتح التطبيق بملء الشاشة من الشاشة الرئيسية — مجاني، بدون متجر تطبيقات.',
} as const;

export type DictKey = keyof typeof dictAr;

/** Same keys in both languages, plain strings as values. */
type Dict = Record<DictKey, string>;

const dictEn: Dict = {
  'nav.home': 'Home',
  'nav.guides': 'Local Guide',
  'nav.trips': 'Group Trips',
  'nav.market': 'Gift Market',
  'nav.bring': 'Bring for Me',
  'nav.challenges': 'Challenges',
  'nav.game': 'Sfraa Cat',
  'nav.phrases': 'Traveler Phrases',
  'nav.passport': 'Passport',
  'nav.planner': 'Plan Your Trip',
  'nav.earnings': 'Earnings',
  'nav.gold': 'Golden Club',
  'nav.search': 'Search',
  'nav.publish': 'Publish',
  'nav.publishAria': 'Publish a travel experience',
  'nav.passportShort': 'Passport',
  'nav.reels': 'Reels',
  'nav.account': 'Account',
  'nav.bottomLabel': 'Main navigation',
  'nav.discover': 'Discover',
  'nav.more': 'More',
  'nav.moreAria': 'Open all Sfraa sections',
  'theme.toDark': 'Petrol dark mode',
  'theme.toLight': 'Light mode',
  'auth.login': 'Sign in',
  'auth.traveler': 'Traveler',
  'auth.explorer': 'Explorer',
  'footer.tagline': 'Sfraa — Sfraa · Real travel experiences from real travelers · Sponsored by Islam Turky',
  'lang.toggleAria': 'Switch language',
  'lang.note':
    'This page’s content is still in Arabic for now — only the site navigation and buttons are in English.',
  'home.heroTitle': 'Travel is better shared around one table',
  'home.heroSub':
    'Real travel experiences from real travelers — no ads. Read an experience, plan your trip, and book a local guide by the hour.',
  'home.heroSearchPh': 'Search for a country, city, or traveler…',
  'home.statCountries': 'countries worldwide',
  'home.statCountriesWithExp': 'countries with experiences',
  'home.statExperiences': 'experiences',
  'home.statViews': 'total views',
  'home.noticeTitle': 'Welcome to sfraa.',
  'home.noticeBody': 'Sign in to publish and save experiences and plan your next trip.',
  'home.featuredTitle': 'Stories worth starting with',
  'home.featuredEmpty': 'No experiences yet — run seed.sql in Supabase (see README).',
  'home.economy': 'Budget',
  'home.luxury': 'Luxury',
  'home.experienceCount': 'experiences',
  'home.countriesTitle': 'Destinations with real stories',
  'home.guideTitle': '🧭 Local guide by the hour',
  'home.guideText':
    'Walking, food, and shopping tours with locals in Marrakech, Kyoto, Santorini, Cairo, Istanbul, and Dubai.',
  'home.guideBtn': 'Browse guides',
  'home.tripTitle': '👥 Group trip — Greece',
  'home.tripText': 'Athens and Santorini, March 15–19, 2027, 5 days, $1,450.',
  'home.tripBtn': 'Book your seat',
  'home.marketTitle': '🎁 Gift market & Bring for Me',
  'home.marketText':
    'Original souvenirs from real trips — and ask a traveler to bring you something from a country they are visiting.',
  'home.marketBtn': 'Shop now',
  'sections.storiesTitle': '📸 24-hour stories — a traveler’s day, moment by moment',
  'sections.storiesSub':
    'Travelers are documenting their day right now with live photos from their trips — a story disappears 24 hours after its first shot, so come back every day to catch what’s new before it’s gone.',
  'sections.trendingTitle': '🔥 Trending now',
  'sections.trendingLive': 'Live',
  'sections.trendingSub': 'Updates automatically every hour from real traveler activity',
  'sections.giftsTitle': '🎁 Travel gifts — support a traveler',
  'sections.giftsSub':
    'Like live-stream gifts on TikTok: open the gift list, pick a travel-themed gift with its price shown underneath, and send it to support your favorite traveler — the last 5 gifts in the list are the most luxurious and most expensive of all.',
  'sections.giftsOpen': '🎁 Open the live gifts list',
  'sections.feedTitle': 'Featured experiences',
  'sections.feedSub':
    'Every experience has two complete systems inside the same report: “Budget” at the smartest low cost, and “Luxury” at the highest comfort — same days, same city; pick what suits you and compare.',
  'sections.feedSearchPh': 'Search for a country, city, or traveler…',
  'sections.feedAll': 'All',
  'sections.feedEco': 'Budget',
  'sections.feedLux': 'Luxury',
  'sections.feedNoResults': 'No matching results — try another word or filter.',
  'sections.atlasTitle': '🌍 World atlas — every country and its famous places',
  'sections.atlasSub':
    'Every country in the world in one place: pick any country — even one with no experiences yet — to open its full profile: quick info, its traveler experiences, the “famous places” guide, and “my apps in this country”.',
  'sections.atlasSearchPh': 'Search for a country or capital…',
  'sections.pwaTitle': '📲 Install Sfraa on your phone',
  'sections.pwaSub': 'Open the app full-screen from your home screen — free, no app store needed.',
};

export const dict: Record<Language, Dict> = { ar: dictAr, en: dictEn };

/** Preview's `t(k)`: dictionary lookup with Arabic fallback, never a blank. */
export function translate(lang: Language, key: DictKey): string {
  return dict[lang][key] ?? dict.ar[key] ?? key;
}

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: DictKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * Provides the current language to the whole app. The inline
 * NO_FLASH_SCRIPT in <head> already applied the stored language to
 * <html> before paint; this provider only syncs React state with it,
 * persists changes, and keeps other tabs in sync.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(DEFAULT_LANGUAGE);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === 'ar' || stored === 'en') setLangState(stored);
    } catch {
      // Private mode / storage unavailable: stay on the default.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && (e.newValue === 'ar' || e.newValue === 'en')) {
        setLangState(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Storage unavailable: the switch still works for this session.
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  }, [lang, setLang]);

  const t = useCallback((key: DictKey) => translate(lang, key), [lang]);

  return createElement(
    LanguageContext.Provider,
    { value: { lang, setLang, toggleLang, t } },
    children,
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}

/** Shorthand for components that only need the `t` lookup. */
export function useT(): (key: DictKey) => string {
  return useLanguage().t;
}

/**
 * No-flash boot script, rendered inline in <head> by the root layout.
 * Reads the stored language and sets <html lang/dir> before first
 * paint, so English users never see an Arabic flash (and vice versa).
 * Same storage key the provider uses; fails silently if storage is
 * unavailable. Kept dependency-free and side-effect-free otherwise.
 */
export const NO_FLASH_SCRIPT = `(function(){try{var l=localStorage.getItem('${LANG_STORAGE_KEY}');if(l==='en'||l==='ar'){document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';}}catch(e){}})();`;
