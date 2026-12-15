/**
 * One Web Audio context for the world, created only when the visitor turns sound on (the site never
 * autoplays). Places add their own sounds to `out`; the toggle fades the whole mix in and out.
 */
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let on = false;
const listeners = new Set<() => void>();

export function worldSoundOn() {
  return on;
}

export function onWorldSound(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Must be called from a click or key press the first time, so the browser lets audio start. */
export function setWorldSound(v: boolean) {
  on = v;
  if (v && !ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) {
      on = false;
      listeners.forEach((l) => l());
      return;
    }
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
  }
  if (ctx && out) {
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(v ? 1 : 0, now + (v ? 1.2 : 0.4));
    if (v) void ctx.resume();
    else {
      const c = ctx;
      setTimeout(() => {
        if (!on) void c.suspend();
      }, 500);
    }
  }
  listeners.forEach((l) => l());
}

/** The context and the master bus, once sound has been turned on at least once. */
export function worldAudio() {
  return ctx && out ? { ctx, out } : null;
}
