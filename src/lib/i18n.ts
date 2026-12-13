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
 * Switching language is a shutter, like moving between pages: the two bars close over the page, a
 * large word in the middle turns from the old language to the new one, the page is translated
 * behind the bars, and they open again. Reduced motion: instant swap.
 */
let switching = false;
export function setLang(lang: Lang) {
  const root = document.documentElement;
  if (root.lang === lang || switching) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !document.querySelector('.curtain-bar')) {
    applyLang(lang);
    return;
  }
  switching = true;
  const from = root.lang === 'de' ? 'Deutsch' : 'English';
  const to = lang === 'de' ? 'Deutsch' : 'English';
  const card = document.createElement('div');
  card.className = 'lang-swap';
  card.setAttribute('aria-hidden', 'true');
  card.innerHTML = `<span class="lang-swap-line"><span class="lang-swap-word">${from}</span></span><span class="lang-swap-meta">EN / DE</span>`;
  document.body.appendChild(card);
  root.classList.add('cut');
  requestAnimationFrame(() => card.classList.add('in'));
  const word = card.querySelector('.lang-swap-word') as HTMLElement;
  // the word rolls over to the new language while the bars are shut
  window.setTimeout(() => {
    word.classList.add('out');
    window.setTimeout(() => {
      word.textContent = to;
      word.classList.remove('out');
      word.classList.add('from-below');
      void word.offsetWidth;
      word.classList.remove('from-below');
      flushSync(() => applyLang(lang));
    }, 280);
  }, 560);
  window.setTimeout(() => {
    card.classList.remove('in');
    card.classList.add('leave');
    root.classList.remove('cut');
  }, 1450);
  window.setTimeout(() => {
    card.remove();
    switching = false;
  }, 2100);
}

/** `t('English', 'Deutsch')`: translations sit next to the markup that uses them. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => 'en' as Lang);
  const t = useCallback((en: string, de: string) => (lang === 'de' ? de : en), [lang]);
  return { lang, t, setLang };
}
