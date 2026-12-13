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

/**
 * A soft bell when a lantern is released. Only while the music is on, so sound stays opt-in.
 * Pentatonic, tuned to sit inside Gymnopédie's D major.
 */
let actx: AudioContext | null = null;
const NOTES = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];
export function chime() {
  if (!playing) return;
  try {
    actx ??= new AudioContext();
    const t = actx.currentTime;
    const f = NOTES[Math.floor(Math.random() * NOTES.length)];
    for (const [mult, gain] of [
      [1, 0.06],
      [2.01, 0.018],
    ] as const) {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mult;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + 2.5);
    }
  } catch {}
}
