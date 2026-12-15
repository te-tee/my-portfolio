/**
 * Procedural PBR textures, generated on the device at load time so the world ships no image files.
 * Each set gives a colour map (sRGB), a normal map derived from a height field and a roughness map.
 */
import * as THREE from 'three';
import { clamp01, fbm, fbm2, rng, smooth, vnoise } from './noise';

export type PBRSet = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };
type Sample = { r: number; g: number; b: number; h: number; rough: number };

function dataTex(data: Uint8Array, size: number, srgb: boolean) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Build a tileable PBR set by sampling `fn` over the unit square. `bump` scales the normal strength. */
export function makePBR(size: number, fn: (u: number, v: number) => Sample, bump = 2): PBRSet {
  const n = size * size;
  const col = new Uint8Array(n * 4);
  const rough = new Uint8Array(n * 4);
  const nrm = new Uint8Array(n * 4);
  const hgt = new Float32Array(n);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const s = fn(x / size, y / size);
      col[i * 4] = clamp01(s.r) * 255;
      col[i * 4 + 1] = clamp01(s.g) * 255;
      col[i * 4 + 2] = clamp01(s.b) * 255;
      col[i * 4 + 3] = 255;
      const r = clamp01(s.rough) * 255;
      rough[i * 4] = r;
      rough[i * 4 + 1] = r; // roughness is read from G
      rough[i * 4 + 2] = r;
      rough[i * 4 + 3] = 255;
      hgt[i] = s.h;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const l = hgt[y * size + ((x - 1 + size) % size)];
      const r = hgt[y * size + ((x + 1) % size)];
      const d = hgt[((y - 1 + size) % size) * size + x];
      const u = hgt[((y + 1) % size) * size + x];
      const dx = (l - r) * bump;
      const dy = (d - u) * bump;
      const len = Math.hypot(dx, dy, 1);
      nrm[i * 4] = (dx / len) * 127.5 + 127.5;
      nrm[i * 4 + 1] = (dy / len) * 127.5 + 127.5;
      nrm[i * 4 + 2] = (1 / len) * 127.5 + 127.5;
      nrm[i * 4 + 3] = 255;
    }
  }
  return { map: dataTex(col, size, true), normalMap: dataTex(nrm, size, false), roughnessMap: dataTex(rough, size, false) };
}

/** Weathered tropical render: mottled, rain streaked, patches where the paint has gone. Neutral, tinted per building. */
export function plaster(size = 512) {
  return makePBR(size, (u, v) => {
    const mottle = fbm(u, v, 4, 5, 3);
    const fine = fbm(u, v, 48, 3, 9);
    // rain streaks: stretched noise, stronger near "tops" of every 1/2 tile
    const streak = fbm2(u, v, 40, 3, 3, 21);
    const streakMask = smooth(0.55, 0.8, streak) * (0.4 + 0.6 * fbm(u, v, 3, 3, 5));
    const patch = smooth(0.66, 0.69, fbm(u, v, 6, 5, 41)) * 0.7;
    const mold = smooth(0.6, 0.85, fbm(u, v, 10, 4, 77)) * 0.35;
    let l = 0.86 + (mottle - 0.5) * 0.22 + (fine - 0.5) * 0.06;
    l *= 1 - streakMask * 0.45;
    l *= 1 - mold * 0.35;
    const exposed = patch;
    const r = l * (1 - exposed * 0.25) + exposed * 0.05;
    const g = l * (1 - exposed * 0.3) - mold * 0.03;
    const b = l * (1 - exposed * 0.38) - mold * 0.05;
    const h = fine * 0.35 + mottle * 0.25 - patch * 0.35 + vnoise(u * 160, v * 160, 160, 4) * 0.08;
    return { r, g, b, h, rough: 0.82 + fine * 0.15 - streakMask * 0.08 };
  }, 3);
}

/** Painted louvred shutter, 1 panel across the unit square (12 slats). Neutral, tinted per window. */
export function louvre(size = 256) {
  return makePBR(size, (u, v) => {
    const slats = 12;
    const s = (v * slats) % 1;
    const shade = 0.55 + 0.45 * Math.sin(s * Math.PI * 0.95);
    const edge = smooth(0.0, 0.06, u) * smooth(0.0, 0.06, 1 - u) * smooth(0, 0.04, v) * smooth(0, 0.04, 1 - v);
    const frame = 1 - smooth(0.06, 0.1, Math.min(u, 1 - u, v, 1 - v));
    const chip = smooth(0.68, 0.72, fbm(u, v, 8, 4, 13));
    const grain = fbm2(u, v, 5, 72, 3, 2);
    let l = (frame > 0.5 ? 0.92 : shade) * (0.85 + grain * 0.2) * (0.6 + 0.4 * edge);
    l *= 1 - fbm2(u, v, 12, 2, 3, 8) * 0.25;
    const wood = [0.32, 0.2, 0.12];
    return {
      r: l * (1 - chip) + wood[0] * chip,
      g: l * (1 - chip) + wood[1] * chip,
      b: l * (1 - chip) + wood[2] * chip,
      h: frame > 0.5 ? 0.9 : s * 0.8,
      rough: 0.6 + chip * 0.3,
    };
  }, 4);
}

/** Corrugated metal sheet: ridges along u, a little rust. */
export function corrugated(size = 256) {
  return makePBR(size, (u, v) => {
    const ridge = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 16);
    const rust = smooth(0.55, 0.75, fbm(u, v, 5, 5, 31));
    const dirt = fbm2(u, v, 14, 3, 3, 6);
    const l = 0.62 + ridge * 0.25 - dirt * 0.15;
    return { r: l * (1 - rust) + 0.42 * rust, g: l * (1 - rust) + 0.22 * rust, b: l * (1 - rust) + 0.12 * rust, h: ridge, rough: 0.45 + rust * 0.45 };
  }, 2.5);
}

/** Old asphalt with patches, cracks and rain puddles (low roughness so they mirror the street). */
export function asphalt(size = 1024) {
  return makePBR(size, (u, v) => {
    const big = fbm(u, v, 3, 5, 11);
    const grit = vnoise(u * 300, v * 300, 300, 2);
    const patch = smooth(0.6, 0.62, fbm(u, v, 5, 4, 51));
    const crack = 1 - smooth(0.0, 0.012, Math.abs(fbm(u, v, 7, 5, 61) - 0.5));
    const puddle = smooth(0.64, 0.72, fbm(u, v, 4, 5, 91));
    const damp = smooth(0.5, 0.7, fbm(u, v, 4, 5, 91));
    let l = 0.2 + (big - 0.5) * 0.08 + (grit - 0.5) * 0.08 * (1 - puddle) + patch * 0.04 - crack * 0.08;
    l *= 1 - damp * 0.3;
    return {
      r: l * 1.02,
      g: l,
      b: l * 0.98,
      // water fills the grit, so puddles are flat (no sparkle) and nearly mirror-smooth
      h: (grit * 0.5 - crack * 0.8) * (1 - puddle) - 0.15 * puddle,
      rough: Math.max(0.12, 0.9 - damp * 0.35 - puddle * 0.55 + grit * 0.06 * (1 - puddle) - patch * 0.05),
    };
  }, 2);
}

/** Square paving tiles, 4×4 per tile repeat. */
export function paving(size = 512) {
  const r = rng(7);
  const tones = Array.from({ length: 16 }, () => 0.62 + r() * 0.16);
  return makePBR(size, (u, v) => {
    const n = 4;
    const tx = Math.floor(u * n);
    const ty = Math.floor(v * n);
    const fx = (u * n) % 1;
    const fy = (v * n) % 1;
    const grout = 1 - smooth(0.0, 0.03, Math.min(fx, 1 - fx, fy, 1 - fy));
    const tone = tones[(ty * n + tx) % 16];
    const stain = fbm(u, v, 6, 4, 19);
    const wet = smooth(0.64, 0.7, fbm(u, v, 3, 4, 93));
    let l = tone * (0.8 + stain * 0.3) * (1 - grout * 0.6);
    l *= 1 - wet * 0.3;
    return { r: l * 1.03, g: l, b: l * 0.95, h: (1 - grout) * 0.6 + stain * 0.1, rough: 0.78 - wet * 0.55 + grout * 0.15 };
  }, 3);
}

/** Plain weathered concrete. */
export function concrete(size = 256) {
  return makePBR(size, (u, v) => {
    const a = fbm(u, v, 6, 5, 71);
    const b = vnoise(u * 120, v * 120, 120, 5);
    const l = 0.55 + (a - 0.5) * 0.25 + (b - 0.5) * 0.06;
    return { r: l, g: l * 0.98, b: l * 0.95, h: a * 0.4 + b * 0.2, rough: 0.9 };
  }, 2);
}

/** Bark: vertical furrows. */
export function bark(size = 256) {
  return makePBR(size, (u, v) => {
    const f = fbm2(u, v, 18, 3, 4, 3);
    const l = 0.22 + f * 0.18;
    return { r: l * 1.05, g: l * 0.92, b: l * 0.8, h: f, rough: 0.95 };
  }, 5);
}

/** A clump of leaves with alpha, drawn on a canvas. Colour is neutral-green and tinted by vertex colour. */
export function leafCard(size = 256, seed = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const r = rng(seed);
  g.clearRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * size * 0.42;
    const x = size / 2 + Math.cos(a) * d;
    const y = size / 2 + Math.sin(a) * d;
    const len = size * (0.05 + r() * 0.05);
    const rot = r() * Math.PI * 2;
    const l = 0.45 + r() * 0.55;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = `rgb(${Math.round(105 * l)},${Math.round(160 * l)},${Math.round(70 * l)})`;
    g.beginPath();
    g.ellipse(0, 0, len, len * 0.42, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Fake room interior seen through openings: back wall, shelves with goods, a floor, darker corners. */
export function interior(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const r = rng(17);
  const wall = g.createLinearGradient(0, 0, 0, size);
  wall.addColorStop(0, '#5a4a3a');
  wall.addColorStop(0.75, '#8a7258');
  wall.addColorStop(1, '#3a2e24');
  g.fillStyle = wall;
  g.fillRect(0, 0, size, size);
  // shelves with goods
  for (let row = 0; row < 4; row++) {
    const y = size * (0.18 + row * 0.17);
    g.fillStyle = '#3b2a1d';
    g.fillRect(0, y, size, size * 0.012);
    for (let x = 0; x < size; ) {
      const w = 6 + r() * 22;
      const h = 10 + r() * 40;
      const hue = Math.floor(r() * 360);
      g.fillStyle = `hsl(${hue},${30 + r() * 40}%,${25 + r() * 35}%)`;
      g.fillRect(x, y - h, w, h);
      x += w + r() * 6;
    }
  }
  // posters / calendars
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `hsl(${Math.floor(r() * 360)},50%,${50 + r() * 20}%)`;
    g.fillRect(r() * size, size * 0.05 + r() * size * 0.1, 40 + r() * 40, 50 + r() * 30);
  }
  // vignette: darker corners
  const v = g.createRadialGradient(size / 2, size * 0.55, size * 0.1, size / 2, size / 2, size * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = v;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
