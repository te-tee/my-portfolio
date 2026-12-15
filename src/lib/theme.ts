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

/** Safari and every browser on iOS (all WebKit): see `flood` below. */
const isWebKit = () => typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium|Edg\//.test(navigator.userAgent);
const INK = { light: '#f3f1ec', dark: '#06090b' } as const;
const TIMING = { duration: 1000, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' };
let switching = false;

export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  const apply = () => {
    root().dataset.theme = next;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', INK[next]));
    try {
      localStorage.setItem('theme-v2', next);
    } catch {}
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || switching) {
    apply();
    return;
  }
  const x = origin?.x ?? window.innerWidth - 48;
  const y = origin?.y ?? 40;
  // the blob's radius wobbles by up to ~16%, so overshoot enough to clear the far corner
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) * 1.2;
  const seed = Math.random() * 10;
  const ring = `<path d="${blobPath(x, y, r, seed)}" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-opacity="0.8" vector-effect="non-scaling-stroke"/>`;
  const rideRing = (overlay: ReturnType<typeof liveOverlay> | null, duration = TIMING.duration) => {
    const svg = overlay?.el.firstElementChild as SVGElement | undefined;
    if (!svg) return;
    svg.style.transformOrigin = `${x}px ${y}px`;
    svg.animate({ transform: ['scale(0)', 'scale(1)'], opacity: [1, 1, 0] }, { ...TIMING, duration });
  };

  if (!document.startViewTransition || isWebKit()) {
    flood();
    return;
  }

  switching = true;
  root().style.setProperty('--vt-x', `${x}px`);
  root().style.setProperty('--vt-y', `${y}px`);
  root().classList.add('vt-theme');
  let overlay: ReturnType<typeof liveOverlay> | null = null;
  const vt = document.startViewTransition(() => {
    apply();
    // a contour ring riding the edge of the flood
    overlay = liveOverlay(ring);
  });
  vt.ready
    .then(() => {
      // the new theme floods out from the toggle as an irregular contour ring, not a circle
      root().animate({ clipPath: [blobClip(x, y, 0, seed), blobClip(x, y, r, seed)] }, { ...TIMING, fill: 'forwards', pseudoElement: '::view-transition-new(root)' });
      rideRing(overlay);
    })
    .catch(() => {});
  vt.finished.finally(() => {
    overlay?.remove();
    root().classList.remove('vt-theme');
    switching = false;
  });

  /**
   * WebKit: no page snapshots at all. A sheet of the new theme's ink floods out from the toggle, the
   * theme changes underneath it while the screen is covered, and the sheet melts away. Safari's
   * snapshot of a theme change (with WebGL canvases and fixed layers in it) flickered; this cannot.
   */
  function flood() {
    switching = true;
    const sheet = document.createElement('div');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.style.cssText = `position:fixed;inset:0;z-index:199;pointer-events:none;background:${INK[next]};will-change:clip-path,opacity;clip-path:${blobClip(x, y, 0, seed)}`;
    document.body.appendChild(sheet);
    const overlay = liveOverlay(ring);
    overlay.el.style.removeProperty('view-transition-name');
    const duration = 760;
    rideRing(overlay, duration);
    const grow = sheet.animate({ clipPath: [blobClip(x, y, 0, seed), blobClip(x, y, r, seed)] }, { ...TIMING, duration, fill: 'forwards' });
    const finish = () => {
      apply();
      overlay.remove();
      // two frames: let the page (and its canvases) paint in the new theme before the sheet goes
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const melt = sheet.animate({ opacity: [1, 0] }, { duration: 420, easing: 'ease-out', fill: 'forwards' });
          melt.finished.finally(() => {
            sheet.remove();
            switching = false;
          });
        }),
      );
    };
    grow.finished.then(finish, finish);
  }
}

export const toggleTheme = (origin?: { x: number; y: number }) => setTheme(current() === 'dark' ? 'light' : 'dark', origin);

/** Palette that re-renders the component when the theme flips (for SVG/canvas colours). */
export function usePalette(): Palette {
  useTheme();
  return palette();
}
