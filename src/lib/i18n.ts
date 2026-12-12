'use client';

/**
 * EN/DE language switch without routing (the site is a static export).
 * The source of truth is <html lang>, set before first paint by the boot script (theme-boot.ts),
 * so this mirrors the theme store: useSyncExternalStore renders English on the server and during
 * hydration, then switches to the stored language with no hydration mismatch.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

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
 * Switching language is a "focus pull": the old text sinks and blurs away while the new text
 * rises out of the blur (View Transitions API). flushSync makes React commit inside the callback,
 * so the browser snapshots the translated page. The nav is lifted out of the snapshot (.vt-lang)
 * so the toggle's own pill animation stays live. No API or reduced motion: instant swap.
 */
export function setLang(lang: Lang) {
  const root = document.documentElement;
  if (root.lang === lang) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    applyLang(lang);
    return;
  }
  root.classList.add('vt-lang');
  const vt = document.startViewTransition(() => flushSync(() => applyLang(lang)));
  const anims: Animation[] = [];
  vt.ready
    .then(() => {
      const easing = 'cubic-bezier(0.45, 0, 0.2, 1)';
      anims.push(root.animate(
        { opacity: [1, 0], filter: ['blur(0px)', 'blur(7px)'], transform: ['translateY(0)', 'translateY(-10px)'] },
        { duration: 420, easing, fill: 'both', pseudoElement: '::view-transition-old(root)' },
      ));
      anims.push(root.animate(
        { opacity: [0, 1], filter: ['blur(7px)', 'blur(0px)'], transform: ['translateY(12px)', 'translateY(0)'] },
        { duration: 680, delay: 140, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
      ));
    })
    .catch(() => {});
  // Filled animations outlive the transition and would hit the next one's pseudo-elements
  // (the theme switch's old snapshot stayed at opacity 0), so cancel them when it ends.
  vt.finished.finally(() => {
    anims.forEach((a) => a.cancel());
    root.classList.remove('vt-lang');
  });
}

/** `t('English', 'Deutsch')`: translations sit next to the markup that uses them. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => 'en' as Lang);
  const t = useCallback((en: string, de: string) => (lang === 'de' ? de : en), [lang]);
  return { lang, t, setLang };
}
