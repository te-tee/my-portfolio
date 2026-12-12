'use client';

import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

const root = () => document.documentElement;
const current = (): Theme => (root().dataset.theme === 'light' ? 'light' : 'dark');

/* ---------- subscribe to theme changes (data-theme on <html>) ---------- */
const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!observer && typeof window !== 'undefined') {
    observer = new MutationObserver(() => {
      cache = null;
      listeners.forEach((l) => l());
    });
    observer.observe(root(), { attributes: true, attributeFilter: ['data-theme'] });
  }
  return () => listeners.delete(cb);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, current, () => 'light');
}

/* ---------- palette for canvas drawing, read from the CSS variables ---------- */
export type Palette = {
  theme: Theme;
  ink: string;
  ink2: string;
  panel: string;
  paper: string;
  muted: string;
  faint: string;
  accent: string;
  proof: string;
  care: string;
  block: string;
  violet: string;
  mono: string;
};
let cache: Palette | null = null;

export function palette(): Palette {
  if (cache) return cache;
  const s = getComputedStyle(root());
  const g = (n: string) => s.getPropertyValue(n).trim();
  cache = {
    theme: current(),
    ink: g('--ink'),
    ink2: g('--ink-2'),
    panel: g('--panel'),
    paper: g('--paper'),
    muted: g('--muted'),
    faint: g('--faint'),
    accent: g('--accent'),
    proof: g('--proof'),
    care: g('--care'),
    block: g('--block'),
    violet: g('--violet'),
    mono: `${g('--font-geist-mono') || ''}, ui-monospace, Menlo, monospace`.replace(/^, /, ''),
  };
  return cache;
}

/** '#rrggbb' + alpha → rgba() string for canvas. */
export function alpha(hex: string, a: number) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* ---------- switching, with a circular reveal from the click point ---------- */
export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  const apply = () => {
    root().dataset.theme = next;
    try {
      localStorage.setItem('theme-v2', next);
    } catch {}
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    apply();
    return;
  }
  const x = origin?.x ?? window.innerWidth - 48;
  const y = origin?.y ?? 40;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const vt = document.startViewTransition(apply);
  vt.ready
    .then(() => {
      root().animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 850, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {});
}

export const toggleTheme = (origin?: { x: number; y: number }) => setTheme(current() === 'dark' ? 'light' : 'dark', origin);

/** Palette that re-renders the component when the theme flips (for SVG/canvas colours). */
export function usePalette(): Palette {
  useTheme();
  return palette();
}
