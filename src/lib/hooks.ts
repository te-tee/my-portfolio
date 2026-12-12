'use client';

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/** Set by a stacked work card once the next card covers it: the demo inside stops animating unseen. */
export const DemoPaused = createContext(false);

/** True while the element is on screen (and not covered by a stacked card). Demos use it to pause their animation loop. */
export function useInView<T extends Element>(rootMargin = '120px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  const paused = useContext(DemoPaused);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView && !paused] as const;
}

/**
 * False during SSR and the hydration render, true right after. Scroll-linked styles wait for it:
 * their first client value depends on the scroll position (e.g. a reload mid-page), which the server
 * cannot know, so rendering them during hydration causes attribute mismatches.
 */
const noop = () => () => {};
export function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

const rmQuery = '(prefers-reduced-motion: reduce)';
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(rmQuery);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(rmQuery).matches,
    () => false,
  );
}

/**
 * requestAnimationFrame loop that only runs while `active`, with dt in seconds (capped).
 * The callback is kept in a ref so it always sees fresh state without restarting the loop.
 */
export function useFrame(cb: (dt: number, t: number) => void, active: boolean) {
  const cbRef = useRef(cb);
  useEffect(() => {
    cbRef.current = cb;
  });
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const start = last;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      cbRef.current(dt, (now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/** Sizes a canvas to its CSS box at device pixel ratio (max 2). Returns CSS width/height. */
export function useCanvasSize(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0, dpr: 1 });
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      setSize({ w: r.width, h: r.height, dpr });
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [canvasRef]);
  return size;
}
