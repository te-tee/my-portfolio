'use client';

import { useSyncExternalStore } from 'react';

/** Live time in a time zone (e.g. Hildesheim), refreshed every 20 s. Empty during SSR. */
export function useZoneTime(tz: string, lang: string) {
  return useSyncExternalStore(
    (cb) => {
      const id = window.setInterval(cb, 20000);
      return () => window.clearInterval(id);
    },
    () => new Date().toLocaleTimeString(lang === 'de' ? 'de-DE' : 'en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }),
    () => '',
  );
}

/** Scroll progress of the whole page, 0–1, rounded so subscribers re-render sparingly. */
const listeners = new Set<() => void>();
let p = 0, installed = false, raf = 0;
function measure() {
  raf = 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const v = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  if (Math.abs(v - p) < 0.0004) return;
  p = v;
  listeners.forEach((l) => l());
}
export function usePageProgress() {
  return useSyncExternalStore(
    (cb) => {
      if (!installed) {
        installed = true;
        const on = () => {
          if (!raf) raf = requestAnimationFrame(measure);
        };
        window.addEventListener('scroll', on, { passive: true });
        window.addEventListener('resize', on);
        on();
      }
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => Math.round(p * 2000) / 2000,
    () => 0,
  );
}

/** Runtime timecode HH:MM:SS:FF at 24 fps for a page progress, over a runtime in minutes. */
export function timecode(progress: number, runtimeMin = 102) {
  const frames = Math.floor(progress * runtimeMin * 60 * 24);
  const ff = frames % 24, s = Math.floor(frames / 24);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(ff)}`;
}
