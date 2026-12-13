'use client';

import { useSyncExternalStore } from 'react';
import { blobClip, blobPath, liveOverlay } from './transitions';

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

/* ---------- switching: the new theme floods out from the click point as a contour ring ---------- */
export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  const apply = () => {
    root().dataset.theme = next;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', next === 'light' ? '#f3f1ec' : '#06090b'));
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
  // the blob's radius wobbles by up to ~16%, so overshoot enough to clear the far corner
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) * 1.2;
  const seed = Math.random() * 10;
  let overlay: ReturnType<typeof liveOverlay> | null = null;
  const vt = document.startViewTransition(() => {
    apply();
    // a contour ring riding the edge of the flood
    overlay = liveOverlay(`<path d="${blobPath(x, y, r, seed)}" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-opacity="0.8" vector-effect="non-scaling-stroke"/>`);
  });
  const timing = { duration: 1000, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' };
  vt.ready
    .then(() => {
      // the new theme floods out from the toggle as an irregular contour ring, not a circle
      root().animate({ clipPath: [blobClip(x, y, 0, seed), blobClip(x, y, r, seed)] }, { ...timing, pseudoElement: '::view-transition-new(root)' });
      const svg = overlay?.el.firstElementChild as SVGElement | undefined;
      if (svg) {
        svg.style.transformOrigin = `${x}px ${y}px`;
        svg.animate({ transform: ['scale(0)', 'scale(1)'], opacity: [1, 1, 0] }, timing);
      }
    })
    .catch(() => {});
  vt.finished.finally(() => overlay?.remove());
}

export const toggleTheme = (origin?: { x: number; y: number }) => setTheme(current() === 'dark' ? 'light' : 'dark', origin);

/** Palette that re-renders the component when the theme flips (for SVG/canvas colours). */
export function usePalette(): Palette {
  useTheme();
  return palette();
}
