'use client';

/**
 * EN/DE language switch without routing (the site is a static export).
 * The source of truth is <html lang>, set before first paint by the boot script (theme-boot.ts),
 * so this mirrors the theme store: useSyncExternalStore renders English on the server and during
 * hydration, then switches to the stored language with no hydration mismatch.
 */
import { useCallback, useSyncExternalStore } from 'react';

export type Lang = 'en' | 'de';
export const LANG_KEY = 'lang';

const listeners = new Set<() => void>();
const read = (): Lang => (document.documentElement.lang === 'de' ? 'de' : 'en');
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function setLang(lang: Lang) {
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
  listeners.forEach((l) => l());
}

/** `t('English', 'Deutsch')`: translations sit next to the markup that uses them. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => 'en' as Lang);
  const t = useCallback((en: string, de: string) => (lang === 'de' ? de : en), [lang]);
  return { lang, t, setLang };
}
