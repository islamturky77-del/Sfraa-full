'use client';

/**
 * Petrol dark-mode toggle (brand wave A).
 * The initial theme is applied before first paint by THEME_NO_FLASH_SCRIPT
 * (rendered in <head> by src/app/layout.tsx): stored choice wins, else the
 * OS prefers-color-scheme. This button flips <html data-theme>, persists
 * the choice in localStorage ('sfraa-theme'), keeps other tabs in sync,
 * and updates the browser chrome color to match.
 */
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { THEME_STORAGE_KEY, type Theme } from '@/lib/theme';

const THEME_COLORS: Record<Theme, string> = { light: '#073b3a', dark: '#041f1e' };

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute('content', THEME_COLORS[theme]));
}

export function ThemeToggle() {
  const t = useT();
  // null until mounted: the no-flash script already painted the right
  // theme, so we only sync React state to it (avoids hydration mismatch).
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === 'dark' ? 'dark' : 'light');

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        applyTheme(e.newValue);
        setTheme(e.newValue);
      }
    };
    // Follow the OS only while the user has not made an explicit choice.
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMedia = (e: MediaQueryListEvent) => {
      try {
        if (window.localStorage.getItem(THEME_STORAGE_KEY)) return;
      } catch {
        /* storage unavailable: still follow the OS */
      }
      const next: Theme = e.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    window.addEventListener('storage', onStorage);
    media.addEventListener?.('change', onMedia);
    return () => {
      window.removeEventListener('storage', onStorage);
      media.removeEventListener?.('change', onMedia);
    };
  }, []);

  const isDark = theme === 'dark';
  const label = isDark ? t('theme.toLight') : t('theme.toDark');

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      onClick={() => {
        const next: Theme = isDark ? 'light' : 'dark';
        applyTheme(next);
        setTheme(next);
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          /* private mode: theme still applies for this session */
        }
      }}
    >
      {isDark ? (
        /* sun: switch back to the warm paper theme */
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        /* crescent: switch to petrol night */
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z" />
          <circle cx="18.5" cy="5.5" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      )}
    </button>
  );
}
