/**
 * Theme constants shared by the server layout (no-flash script) and the
 * client toggle. Kept out of the 'use client' component module so the
 * root layout can inline the script string during SSR.
 */
export const THEME_STORAGE_KEY = 'sfraa-theme';
export type Theme = 'light' | 'dark';

/** Inline <head> script: stored choice wins, else OS color scheme. */
export const THEME_NO_FLASH_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='dark'&&t!=='light'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;
