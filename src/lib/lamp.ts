'use client';

/**
 * The visitor's lamp. The pointer is a light: it warms whatever it passes over and brings out
 * "ink" (annotations, limitations, sources) that is written dimly into the page.
 * "Lights on" reveals all ink at once, for touch screens, keyboards, and anyone who prefers it.
 */
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const read = () => document.documentElement.dataset.lights === 'on';
export function setLights(on: boolean) {
  document.documentElement.dataset.lights = on ? 'on' : 'off';
  try {
    localStorage.setItem('lights', on ? 'on' : 'off');
  } catch {}
  listeners.forEach((l) => l());
}
export function useLights() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => false,
  );
}
