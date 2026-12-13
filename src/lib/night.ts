'use client';

/**
 * The page is one night. Scroll position maps to a clock from dusk (19:00) to dawn (06:30),
 * and to the colour of the horizon glow. One passive scroll listener feeds everything;
 * React only re-renders the few components that subscribe, at most once per frame.
 */
import { useSyncExternalStore } from 'react';

export const night = { p: 0 };
const listeners = new Set<() => void>();
let installed = false;
let raf = 0;

function measure() {
  raf = 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  if (Math.abs(p - night.p) < 0.0005) return;
  night.p = p;
  listeners.forEach((l) => l());
}

function install() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const on = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };
  window.addEventListener('scroll', on, { passive: true });
  window.addEventListener('resize', on);
  on();
}

export function subscribeNight(cb: () => void) {
  install();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Night progress, quantised so subscribers re-render ~200 times over the whole page, not every pixel. */
export function useNight() {
  return useSyncExternalStore(
    subscribeNight,
    () => Math.round(night.p * 200) / 200,
    () => 0,
  );
}

/** 0 → 19:00, 1 → 06:30 the next morning. Returns minutes after midnight. */
export function clockAt(p: number) {
  const start = 19 * 60;
  const span = 11.5 * 60;
  return Math.round(start + p * span) % (24 * 60);
}
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Live time in a time zone, e.g. Hildesheim. Updates every 20 s. */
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

/**
 * Today's sunrise in local time for a place (NOAA approximation, ±2 min). Used on the closing
 * "dawn" section: the page ends at the real sunrise over Hildesheim.
 */
export function sunrise(lat: number, lon: number, date = new Date()) {
  const rad = Math.PI / 180;
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start) / 864e5);
  const g = ((2 * Math.PI) / 365) * (day - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(90.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  if (cosH > 1 || cosH < -1) return null;
  const ha = Math.acos(cosH) / rad;
  const minutesUtc = 720 - 4 * (lon + ha) - eqt;
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) + minutesUtc * 60000);
  return d;
}
