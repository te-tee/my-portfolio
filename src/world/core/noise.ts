/** Small deterministic helpers for procedural content: seeded random, value noise, fbm. */

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function hash2(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * (3 - 2 * t);

/** Tileable value noise in [0,1]; `period` makes it wrap so textures repeat without seams. */
export function vnoise(x: number, y: number, period: number, seed = 1, periodY = period) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = fade(x - xi);
  const yf = fade(y - yi);
  const m = (v: number) => ((v % period) + period) % period;
  const n = (v: number) => ((v % periodY) + periodY) % periodY;
  const a = hash2(m(xi), n(yi), seed);
  const b = hash2(m(xi + 1), n(yi), seed);
  const c = hash2(m(xi), n(yi + 1), seed);
  const d = hash2(m(xi + 1), n(yi + 1), seed);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

/** Tileable fractal noise; `freq` cells across the tile. */
export function fbm(u: number, v: number, freq: number, octaves = 5, seed = 1) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = freq;
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise(u * f, v * f, f, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

/** Anisotropic tileable fbm: `fx` cells across, `fy` cells down (streaks, grain). */
export function fbm2(u: number, v: number, fx: number, fy: number, octaves = 4, seed = 1) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let a = Math.max(1, Math.round(fx));
  let b = Math.max(1, Math.round(fy));
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise(u * a, v * b, a, seed + i * 17, b);
    norm += amp;
    amp *= 0.5;
    a *= 2;
    b *= 2;
  }
  return sum / norm;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
