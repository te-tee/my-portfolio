'use client';

/**
 * EN/DE language switch without routing (the site is a static export).
 * The source of truth is <html lang>, set before first paint by the boot script (theme-boot.ts),
 * so this mirrors the theme store: useSyncExternalStore renders English on the server and during
 * hydration, then switches to the stored language with no hydration mismatch.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { shutter } from './shutter';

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

function applyLang(lang: Lang) {
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
  listeners.forEach((l) => l());
}

/**
 * Switching language is a shutter, like moving between pages (lib/shutter.ts): the two bars close over
 * the page, a large word in the middle turns from the old language to the new one, the page is
 * translated behind the bars, and they open again. Reduced motion: instant swap.
 */
let switching = false;
export function setLang(lang: Lang) {
  const root = document.documentElement;
  if (root.lang === lang || switching) return;
  switching = true;
  void shutter({
    from: root.lang === 'de' ? 'Deutsch' : 'English',
    to: lang === 'de' ? 'Deutsch' : 'English',
    meta: 'EN / DE',
    mid: () => flushSync(() => applyLang(lang)),
  }).finally(() => {
    switching = false;
  });
}

/** `t('English', 'Deutsch')`: translations sit next to the markup that uses them. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => 'en' as Lang);
  const t = useCallback((en: string, de: string) => (lang === 'de' ? de : en), [lang]);
  return { lang, t, setLang };
}
