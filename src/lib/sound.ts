'use client';

/**
 * Background piano: Satie, Gymnopédie No. 1 (Robin Alciatore, public domain via Musopen).
 * One shared <audio>, created on first play so nothing downloads until a visitor asks for it.
 * Volume fades in and out; music pauses while the tab is hidden and resumes when it returns.
 * Never autoplays and the choice is not persisted: sound is always an explicit opt-in.
 */
import { useSyncExternalStore } from 'react';
import { asset } from './utils';

const VOLUME = 0.35;
const FADE_MS = 1200;

let audio: HTMLAudioElement | null = null;
let playing = false;
let fadeRaf = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function el() {
  if (!audio) {
    audio = new Audio(asset('/audio/gymnopedie-1.mp3'));
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    document.addEventListener('visibilitychange', () => {
      if (!playing || !audio) return;
      if (document.hidden) fade(0, () => audio?.pause());
      else audio.play().then(() => fade(VOLUME)).catch(() => {});
    });
  }
  return audio;
}

function fade(to: number, done?: () => void) {
  const a = el();
  cancelAnimationFrame(fadeRaf);
  const from = a.volume;
  const start = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / FADE_MS);
    a.volume = from + (to - from) * (1 - (1 - k) ** 3);
    if (k < 1) fadeRaf = requestAnimationFrame(step);
    else done?.();
  };
  fadeRaf = requestAnimationFrame(step);
}

export function playMusic() {
  const a = el();
  playing = true;
  emit();
  a.play()
    .then(() => fade(VOLUME))
    .catch(() => {
      playing = false;
      emit();
    });
}

export function stopMusic() {
  if (!audio) return;
  playing = false;
  emit();
  fade(0, () => {
    if (!playing) audio?.pause();
  });
}

export const toggleMusic = () => (playing ? stopMusic() : playMusic());

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useMusic() {
  return useSyncExternalStore(
    subscribe,
    () => playing,
    () => false,
  );
}
