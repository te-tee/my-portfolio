'use client';

/**
 * "The curtain is up" flag. BootIntro raises it as its curtain lifts (or at once when the intro is
 * skipped), and the hero holds its entrance until then, so the reveal is not wasted behind the curtain.
 */
import { useSyncExternalStore } from 'react';

let ready = false;
const listeners = new Set<() => void>();

export function markIntroReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

export function useIntroReady() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => ready,
    () => false,
  );
}
