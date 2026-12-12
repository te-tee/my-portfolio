const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefix a public/ path with the deploy base path. External URLs pass through. */
export function asset(path: string) {
  if (/^https?:\/\//.test(path) || path.startsWith('mailto:')) return path;
  return `${BASE}${path}`;
}

export const isExternal = (href: string) => /^https?:\/\//.test(href);

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic PRNG so demos look the same on every load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
