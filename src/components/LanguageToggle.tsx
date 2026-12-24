'use client';

/**
 * Worker F (round 4, wave 2) — language UI for sfraa.
 *
 * Lives in one file because src/app/page.tsx is a Server Component and
 * this is the only owned client-component file: besides the toggle it
 * exports the tiny `T` / `Localized` primitives the home page uses to
 * render translated strings, plus the `LangNotice` banner shown on
 * not-yet-translated pages while English is active.
 *
 * Placement note: the topbar/nav lives in src/components/ui.tsx (Shell),
 * which this worker does not own, so the toggle cannot be mounted inside
 * the header yet. It is mounted site-wide from the root layout as a
 * fixed pill (bottom corner, always reachable, mobile-first, brand petrol + saffron) until the Shell owner drops this same
 * <LanguageToggle /> into the topbar — the component is written for
 * that move: pass `fixed={false}` and it renders as an inline pill.
 */

import { usePathname } from 'next/navigation';
import { useLanguage, type DictKey } from '@/lib/i18n';


/**
 * The toggle button. It always shows the TARGET language
 * ('EN' while Arabic, 'عربي' while English). Brand wave D: semantic
 * tokens only (petrol/saffron via --btn-* / --accent-saffron), so it
 * flips correctly in the petrol dark theme; 44px touch target.
 */
export function LanguageToggle({ fixed = true }: { fixed?: boolean }) {
  const { lang, toggleLang, t } = useLanguage();
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={t('lang.toggleAria')}
      title={t('lang.toggleAria')}
      style={{
        ...(fixed
          ? {
              position: 'fixed',
              bottom: '1rem',
              insetInlineEnd: '1rem',
              zIndex: 90,
              boxShadow: 'var(--shadow-raised)',
            }
          : {}),
        background: 'var(--btn-bg)',
        color: 'var(--btn-fg)',
        border: '2px solid var(--accent-saffron)',
        borderRadius: '999px',
        minWidth: 44,
        minHeight: 44,
        padding: '0.5rem 0.95rem',
        fontWeight: 800,
        fontSize: '0.95rem',
        cursor: 'pointer',
        lineHeight: 1.4,
      }}
    >
      {lang === 'ar' ? 'EN' : 'عربي'}
    </button>
  );
}

/**
 * Plain note shown on pages whose content is not translated yet, only
 * while English is active. The home page (/) is translated, so it is
 * excluded; every other route shows it until its own worker translates it.
 * Deliberately honest — it never pretends the page below is translated.
 */
export function LangNotice() {
  const { lang, t } = useLanguage();
  const pathname = usePathname();
  if (lang !== 'en' || pathname === '/') return null;
  return (
    <div
      role="note"
      style={{
        background: 'var(--notice-bg)',
        borderBottom: '1px solid var(--border-line)',
        color: 'var(--notice-fg)',
        textAlign: 'center',
        padding: '0.5rem 1rem',
        fontSize: '0.9rem',
        fontWeight: 600,
      }}
    >
      {t('lang.note')}
    </div>
  );
}

/** Renders one dictionary string for the current language. */
export function T({ k }: { k: DictKey }) {
  const { t } = useLanguage();
  return <>{t(k)}</>;
}

/**
 * Renders the English version of a piece of DATA (e.g. a country name)
 * when English is active, falling back to Arabic when no English text
 * exists. For chrome strings use <T> instead.
 */
export function Localized({ ar, en }: { ar: string; en: string | null | undefined }) {
  const { lang } = useLanguage();
  return <>{lang === 'en' ? (en ?? ar) : ar}</>;
}
