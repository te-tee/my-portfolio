/**
 * Pieces for Myanmar, Singapore and Thailand: palms, stupas and temples, tiered roofs,
 * shophouses, tower blocks, and the small vehicles that keep the streets moving.
 */
import * as THREE from 'three';
import { Kit, type Bucket, type C } from './kit';
import { place } from './parts';
import type { Signs } from './detail';

type V3 = [number, number, number];
const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);
const M = new THREE.Matrix4();

/** orient geometry built along +z so it runs from a to b */
function along(g: THREE.BufferGeometry, a: V3, b: V3) {
  A.set(...a);
  B.set(...b);
  const len = A.distanceTo(B) || 0.001;
  const dir = B.clone().sub(A).divideScalar(len);
  M.lookAt(B, A, Math.abs(dir.y) > 0.999 ? FWD : UP);
  M.setPosition(A.add(B).multiplyScalar(0.5));
  g.applyMatrix4(M);
  return len;
}

/** a flat bar from a to b (w across, h thick) */
export function beam(k: Kit, a: V3, b: V3, w: number, h: number, color: C, bucket: Bucket = 'solid') {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.BoxGeometry(w, h, len);
  along(g, a, b);
  k.add(g, color, {}, bucket);
}

/** a round pole from a to b */
export function rod(k: Kit, a: V3, b: V3, r: number, color: C, seg = 5, r2 = r) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r2, r, len, seg, 1);
  g.rotateX(Math.PI / 2);
  along(g, a, b);
  k.add(g, color);
}

/** a turned shape from a profile of [radius, height] pairs; 4 segments make it square */
export function lathe(k: Kit, prof: [number, number][], x: number, y: number, z: number, s: number, color: C, seg = 14, o: { ry?: number; smooth?: boolean } = {}) {
  const g = new THREE.LatheGeometry(
    prof.map(([r, h]) => new THREE.Vector2(Math.max(0.0001, r), h)),
    seg,
  );
  if (seg === 4) g.rotateY(Math.PI / 4);
  k.add(g, color, { x, y, z, sx: s, sy: s, sz: s, ry: o.ry ?? 0 }, 'solid', o.smooth);
}

/* ================================================================ trees */

/** coconut palm: a leaning, slightly curved trunk and drooping fronds */
export function palm(k: Kit, x: number, z: number, h = 3.2, lean = 0.5, dir = k.r(0, Math.PI * 2)) {
  const dx = Math.sin(dir), dz = Math.cos(dir);
  const pts: V3[] = [];
  for (let i = 0; i <= 3; i++) {
    const t = i / 3;
    pts.push([x + dx * lean * t * t, h * t, z + dz * lean * t * t]);
  }
  for (let i = 0; i < 3; i++) rod(k, pts[i], pts[i + 1], 0.11 - i * 0.015, '#8a7358', 5, 0.11 - (i + 1) * 0.015);
  const top = pts[3];
  const greens = ['#4f8a3c', '#5f9a43', '#447c37'];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + k.r(-0.2, 0.2);
    const ca = Math.cos(a), sa = Math.sin(a);
    const mid: V3 = [top[0] + ca * 0.75, top[1] + 0.22, top[2] + sa * 0.75];
    const tip: V3 = [top[0] + ca * 1.45, top[1] - 0.45, top[2] + sa * 1.45];
    const col = k.pick(greens);
    beam(k, top, mid, 0.42, 0.04, col);
    beam(k, mid, tip, 0.3, 0.04, col);
  }
  for (let i = 0; i < 3; i++) k.sphere(0.1, top[0] + Math.cos(i * 2.1) * 0.14, top[1] - 0.12, top[2] + Math.sin(i * 2.1) * 0.14, '#6b5a2a', 0);
}

/** toddy (sugar) palm: tall and straight, with a round ball of fan leaves — the Bagan skyline */
export function toddy(k: Kit, x: number, z: number, h = 4) {
  rod(k, [x, 0, z], [x, h, z], 0.1, '#4a3f36', 5, 0.09);
  const greens = ['#5c7f3a', '#6b8c40', '#4e7034'];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const up = k.r(-0.35, 0.9);
    const tip: V3 = [x + Math.cos(a) * 0.95 * Math.cos(up * 0.7), h + 0.25 + Math.sin(up) * 0.7, z + Math.sin(a) * 0.95 * Math.cos(up * 0.7)];
    k.add(new THREE.CircleGeometry(0.42, 7, 0, Math.PI * 0.9), k.pick(greens), { x: tip[0], y: tip[1], z: tip[2], ry: -a + Math.PI / 2, rx: -0.4 - up * 0.5 });
    rod(k, [x, h, z], tip, 0.025, '#6b5a3a', 3);
  }
}

/** a broad shade tree (rain tree, tamarind) */
export function shadeTree(k: Kit, x: number, z: number, s = 1, crown: C = '#5e8c45') {
  k.cyl(0.14 * s, 0.2 * s, 1.3 * s, 6, x, 0, z, '#5e4636');
  k.sphere(1.5 * s, x, 1.9 * s, z, crown, 1, { sy: 0.5, ry: k.r(0, 3) });
  k.sphere(0.95 * s, x + 0.7 * s, 2.25 * s, z - 0.3 * s, crown, 0, { sy: 0.6 });
  k.sphere(0.85 * s, x - 0.6 * s, 2.2 * s, z + 0.4 * s, crown, 0, { sy: 0.6 });
}

/* ================================================================ Burmese */

/** bell stupa: square terraces, the bell, rings, the banana bud and the hti umbrella on top */
export function stupa(k: Kit, x: number, z: number, s: number, body: C, o: { terraces?: number; base?: C; hti?: boolean; seg?: number; y?: number } = {}) {
  const t = o.terraces ?? 3;
  let y = o.y ?? 0;
  for (let i = 0; i < t; i++) {
    const w = (1.6 - i * 0.18) * s;
    k.box(w, 0.22 * s, w, x, y, z, o.base ?? body);
    y += 0.22 * s;
  }
  const seg = o.seg ?? 16;
  // octagonal plinth, bell, rings, bud
  lathe(k, [[0.62, 0], [0.62, 0.12], [0.55, 0.14], [0.55, 0.3]], x, y, z, s, body, 8);
  y += 0.3 * s;
  lathe(
    k,
    [[0.6, 0], [0.62, 0.08], [0.6, 0.3], [0.52, 0.55], [0.4, 0.78], [0.26, 0.95], [0.2, 1.02], [0.22, 1.06], [0.18, 1.1], [0.2, 1.14], [0.15, 1.18], [0.17, 1.24], [0.12, 1.3], [0.15, 1.36], [0.13, 1.48], [0.09, 1.62], [0.05, 1.78], [0.0, 1.9]],
    x, y, z, s, body, seg, { smooth: true },
  );
  if (o.hti !== false) {
    k.cyl(0.06 * s, 0.13 * s, 0.14 * s, 8, x, y + 1.66 * s, z, '#f2c84b');
    k.lamp(0.05 * s, x, y + 1.95 * s, z, '#fff3c4', 0.5 * s);
  }
  return y + 1.9 * s;
}

/** Burmese tiered roof (pyathat): stacked, shrinking roofs with a spire */
export function pyathat(k: Kit, x: number, y: number, z: number, w: number, tiers: number, color: C, trim: C = '#f2c84b', ry = 0) {
  let yy = y;
  for (let i = 0; i < tiers; i++) {
    const ww = w * (1 - i * (0.7 / tiers));
    k.pyramid(ww, ww, ww * 0.32, x, yy, z, color, ry);
    k.box(ww * 0.62, 0.05, ww * 0.62, x, yy - 0.04, z, trim, { ry });
    yy += ww * 0.26;
    k.box(ww * 0.45, ww * 0.1, ww * 0.45, x, yy, z, trim, { ry });
    yy += ww * 0.1;
  }
  k.cone(w * 0.08, w * 0.55, 6, x, yy, z, trim);
  return yy + w * 0.55;
}

/** a Bagan brick temple: a cube with porches, stepped terraces and a corncob tower */
export function brickTemple(k: Kit, x: number, z: number, s: number, ry: number, o: { brick?: C; top?: C; tiers?: number; porches?: number; gold?: boolean } = {}) {
  const brick = o.brick ?? '#b06a46', top = o.top ?? brick;
  const w = 2 * s, h = 1.4 * s;
  k.box(w + 0.3 * s, 0.18 * s, w + 0.3 * s, x, 0, z, '#a8826a', { ry });
  k.box(w, h, w, x, 0.18 * s, z, brick, { ry });
  // cornice and porches
  k.box(w + 0.12 * s, 0.12 * s, w + 0.12 * s, x, 0.18 * s + h, z, '#9a5a3a', { ry });
  const porches = o.porches ?? 1;
  for (let i = 0; i < porches; i++) {
    const a = ry + (i * Math.PI) / 2;
    const [px, pz] = place(x, z, a, 0, w / 2 + 0.25 * s);
    k.box(0.8 * s, h * 0.8, 0.5 * s, px, 0.18 * s, pz, brick, { ry: a });
    k.gable(0.9 * s, 0.6 * s, 0.4 * s, px, 0.18 * s + h * 0.8, pz, brick, a + Math.PI / 2, 0.02);
    const [dx, dz] = place(x, z, a, 0, w / 2 + 0.51 * s);
    k.box(0.32 * s, 0.6 * s, 0.03, dx, 0.18 * s, dz, '#2a1a14', { ry: a });
  }
  let y = 0.3 * s + h;
  const tiers = o.tiers ?? 2;
  for (let i = 0; i < tiers; i++) {
    const tw = w * (0.78 - i * 0.16);
    k.box(tw, 0.32 * s, tw, x, y, z, brick, { ry });
    // little corner stupas
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [px, pz] = place(x, z, ry, (cx * (tw + 0.1 * s)) / 2, (cz * (tw + 0.1 * s)) / 2);
      k.cone(0.09 * s, 0.38 * s, 5, px, y, pz, brick);
    }
    y += 0.32 * s;
  }
  // the sikhara: a square, curved tower (a lathe with four sides)
  lathe(k, [[0.48, 0], [0.47, 0.3], [0.42, 0.6], [0.33, 0.95], [0.22, 1.25], [0.12, 1.45], [0.0, 1.5]], x, y, z, s, top, 4, { ry });
  y += 1.45 * s;
  k.cone(0.05 * s, 0.5 * s, 6, x, y, z, o.gold ? '#e8b730' : top);
  return y + 0.5 * s;
}

/* ================================================================ Thai */

/** stacked Thai roof: overlapping gables, steep, with chofa finials at the ends */
export function thaiRoof(k: Kit, x: number, y: number, z: number, ry: number, w: number, d: number, h: number, o: { tiers?: number; tile?: C; edge?: C; gold?: C } = {}) {
  const tiers = o.tiers ?? 3, tile = o.tile ?? '#d1622a', edge = o.edge ?? '#2f7a4a', gold = o.gold ?? '#e8b730';
  for (let i = 0; i < tiers; i++) {
    const ww = w * (1 - i * 0.16), dd = d * (1 - i * 0.12), hh = h * (1 - i * 0.12);
    const yy = y + i * h * 0.42;
    k.gable(ww + 0.06, dd + 0.06, hh * 0.98, x, yy - 0.04, z, edge, ry, 0.12);
    k.gable(ww, dd, hh, x, yy, z, tile, ry, 0.12);
    // chofa: a slim golden horn at each end of the ridge
    for (const s of [-1, 1]) {
      const [px, pz] = place(x, z, ry, s * (ww / 2 + 0.08), 0);
      k.cone(0.05, 0.42, 4, px, yy + hh - 0.05, pz, gold, { rz: -s * 0.35, ry });
    }
  }
}

/** prang: the Khmer-style corncob tower of Wat Arun, banded with porcelain colours */
export function prang(k: Kit, x: number, z: number, s: number, o: { body?: C; band?: C[] } = {}) {
  const body = o.body ?? '#e9e1cf';
  const bands = o.band ?? ['#c9573a', '#3c7fa8', '#e8b730', '#5a9a62'];
  let y = 0;
  // stepped terraces
  for (let i = 0; i < 4; i++) {
    const w = (2.4 - i * 0.42) * s;
    k.box(w, 0.42 * s, w, x, y, z, i % 2 ? '#d8cdb6' : body);
    y += 0.42 * s;
  }
  // the tower: eight-sided, bulging then tapering, with rings of colour
  const prof: [number, number][] = [[0.55, 0], [0.58, 0.4], [0.56, 0.9], [0.5, 1.4], [0.42, 1.9], [0.33, 2.35], [0.22, 2.75], [0.12, 3.05], [0.05, 3.3], [0.0, 3.4]];
  lathe(k, prof, x, y, z, s, body, 8);
  for (let i = 0; i < 7; i++) {
    const hh = 0.35 + i * 0.42;
    let r = 0.58;
    for (let j = 1; j < prof.length; j++)
      if (prof[j][1] >= hh) {
        const [r0, h0] = prof[j - 1], [r1, h1] = prof[j];
        r = r0 + ((r1 - r0) * (hh - h0)) / (h1 - h0);
        break;
      }
    k.cyl(r * s * 1.04, r * s * 1.04, 0.08 * s, 8, x, y + hh * s, z, bands[i % bands.length]);
  }
  k.cone(0.03 * s, 0.9 * s, 5, x, y + 3.3 * s, z, '#e8b730');
  return y + 4.2 * s;
}

/* ================================================================ towns */

type ShopOpts = { floors?: number; wall?: C; trim?: C; shutter?: C; roof?: C; sign?: string; signBg?: string; signFg?: string; lit?: number; awning?: C };

/** shophouse: shop below, shuttered windows above, a covered walkway in front, tiled roof */
export function shophouse(k: Kit, signs: Signs | null, x: number, z: number, ry: number, w: number, d: number, o: ShopOpts = {}) {
  const floors = o.floors ?? 2, fh = 1.25;
  const wall = o.wall ?? '#f0c9a0', trim = o.trim ?? '#f7f1e6', shutter = o.shutter ?? '#3f7a5a';
  const at = (lx: number, lz: number) => place(x, z, ry, lx, lz);
  // ground floor set back behind the walkway
  let [px, pz] = at(0, -0.35);
  k.box(w, fh, d - 0.7, px, 0, pz, wall, { ry });
  [px, pz] = at(0, d / 2 - 0.68);
  k.win(w * 0.7, fh * 0.62, px, 0.12, pz, ry, '#ffd28a', k.rand() < (o.lit ?? 0.8));
  // upper floors over the walkway
  k.box(w, fh * (floors - 1), d, x, fh, z, wall, { ry });
  for (let f = 1; f < floors; f++) {
    const y = fh * f;
    [px, pz] = at(0, d / 2 + 0.02);
    k.box(w, 0.08, 0.06, px, y, pz, trim, { ry });
    const n = w > 2.2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const lx = -w / 2 + (i + 0.5) * (w / n);
      [px, pz] = at(lx, d / 2 + 0.03);
      k.win(0.32, 0.62, px, y + 0.28, pz, ry, '#ffcf7a', k.rand() < (o.lit ?? 0.55));
      for (const s of [-1, 1]) {
        [px, pz] = at(lx + s * 0.27, d / 2 + 0.04);
        k.box(0.16, 0.66, 0.04, px, y + 0.26, pz, shutter, { ry });
      }
    }
  }
  // pillars of the walkway
  for (const s of [-1, 1]) {
    [px, pz] = at(s * (w / 2 - 0.08), d / 2 - 0.1);
    k.box(0.16, fh, 0.16, px, 0, pz, trim, { ry });
  }
  // cornice and roof
  [px, pz] = at(0, d / 2 + 0.05);
  k.box(w + 0.04, 0.18, 0.1, px, fh * floors - 0.02, pz, trim, { ry });
  k.gable(w, d + 0.1, 0.7, x, fh * floors, z, o.roof ?? '#b6553a', ry, 0.06);
  if (o.sign && signs) {
    [px, pz] = at(0, d / 2 + 0.07);
    signs.add(o.sign, w * 0.8, 0.3, px, fh - 0.18, pz, ry, o.signBg ?? '#1f2a2e', o.signFg ?? '#f6ead0');
  }
  if (o.awning) {
    [px, pz] = at(0, d / 2 + 0.25);
    k.box(w * 0.92, 0.05, 0.55, px, fh * 0.98, pz, o.awning, { ry, rx: 0.3 });
  }
}

/** a plain concrete block (flats or offices) with rows of windows */
export function block(k: Kit, x: number, z: number, ry: number, w: number, d: number, h: number, o: { wall?: C; band?: C; lit?: number; floor?: number; roof?: C; glass?: boolean } = {}) {
  const wall = o.wall ?? '#e8e2d6', fl = o.floor ?? 0.9;
  k.box(w, h, d, x, 0, z, wall, { ry });
  const floors = Math.floor((h - 0.4) / fl);
  const lit = o.lit ?? 0.5;
  for (const side of [0, 1, 2, 3]) {
    const a = ry + (side * Math.PI) / 2;
    const span = side % 2 ? d : w, depth = side % 2 ? w : d;
    const cols = Math.max(1, Math.floor(span / 0.75));
    for (let f = 0; f < floors; f++) {
      if (o.glass) {
        const [px, pz] = place(x, z, a, 0, depth / 2 + 0.02);
        k.win(span * 0.9, fl * 0.55, px, 0.35 + f * fl, pz, a, '#cfe6ff', k.rand() < lit);
        continue;
      }
      if (o.band && side % 2 === 0) {
        const [bx, bz] = place(x, z, a, 0, depth / 2 + 0.03);
        k.box(span, 0.08, 0.05, bx, 0.25 + f * fl, bz, o.band, { ry: a });
      }
      for (let c = 0; c < cols; c++) {
        const [px, pz] = place(x, z, a, -span / 2 + (c + 0.5) * (span / cols), depth / 2 + 0.03);
        k.win(0.34, 0.4, px, 0.4 + f * fl, pz, a, '#ffd9a0', k.rand() < lit);
      }
    }
  }
  if (o.roof) k.box(w * 0.5, 0.5, d * 0.5, x, h, z, o.roof, { ry });
}

/** a string of round paper lanterns between two points */
export function lanterns(k: Kit, a: V3, b: V3, n: number, sag: number, colors: C[] = ['#e3342f'], r = 0.14) {
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
    const y = a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag;
    const c = colors[i % colors.length];
    k.add(new THREE.SphereGeometry(r, 8, 6), c, { x, y, z, sy: 1.15 }, 'lamp');
    k.halo(x, y, z, c, r * 9);
    k.cyl(r * 0.5, r * 0.5, 0.04, 6, x, y + r * 1.1, z, '#e8b730');
  }
  rod(k, a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], 0.012, '#2c2420', 3);
  rod(k, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b, 0.012, '#2c2420', 3);
}

/** paved road along a polyline (flat strips) */
export function road(k: Kit, pts: [number, number][], w: number, color: C = '#6d6a66', y = 0.015) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const l = Math.hypot(x1 - x0, z1 - z0);
    k.box(w, 0.03, l + w * 0.5, (x0 + x1) / 2, y, (z0 + z1) / 2, color, { ry: Math.atan2(x1 - x0, z1 - z0) });
  }
}

/* ================================================================ things that move */

export function vehicle(kind: 'pickup' | 'tuktuk' | 'bus' | 'car' | 'longtail' | 'taxi', color: C, seed = 1) {
  const k = new Kit(seed);
  k.jitter = 0;
  const dark = '#22262b';
  if (kind === 'pickup') {
    k.box(0.9, 0.36, 2.0, 0, 0.16, 0, color);
    k.box(0.86, 0.38, 0.75, 0, 0.52, 0.45, color);
    k.win(0.7, 0.22, 0, 0.62, 0.83, 0, '#9fc3d6', false);
    k.box(0.92, 0.22, 1.05, 0, 0.52, -0.45, color, {});
    k.box(0.8, 0.05, 0.95, 0, 0.5, -0.45, '#555');
  } else if (kind === 'tuktuk') {
    k.box(0.62, 0.32, 1.3, 0, 0.14, 0, color);
    k.box(0.66, 0.05, 1.1, 0, 0.95, -0.1, '#1f5f8b');
    for (const s of [-1, 1]) k.box(0.04, 0.5, 0.04, s * 0.3, 0.45, -0.6, dark);
    k.box(0.04, 0.5, 0.04, 0, 0.45, 0.5, dark);
    k.box(0.5, 0.1, 0.4, 0, 0.42, -0.35, '#3a2a22');
    k.lamp(0.06, 0, 0.35, 0.67, '#fff1c4', 0.8);
  } else if (kind === 'bus') {
    k.box(0.95, 0.9, 3.2, 0, 0.15, 0, color);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.win(0.04, 0.3, s * 0.48, 0.65, -1.2 + i * 0.6, s * Math.PI / 2, '#ffe2a6', true);
    k.win(0.8, 0.35, 0, 0.6, 1.61, 0, '#9fc3d6', false);
    k.box(0.97, 0.06, 3.22, 0, 0.4, 0, '#f4f1ea');
  } else if (kind === 'car' || kind === 'taxi') {
    k.box(0.78, 0.3, 1.5, 0, 0.14, 0, color);
    k.box(0.68, 0.26, 0.8, 0, 0.44, -0.05, color);
    k.win(0.6, 0.18, 0, 0.5, 0.36, 0, '#9fc3d6', false);
    if (kind === 'taxi') k.box(0.24, 0.08, 0.12, 0, 0.7, -0.05, '#f0b429');
    k.lamp(0.05, -0.25, 0.3, 0.76, '#fff1c4', 0.6).lamp(0.05, 0.25, 0.3, 0.76, '#fff1c4', 0.6);
  } else {
    // long-tail boat: a slim hull, a high prow and the engine on its long shaft
    k.add(new THREE.CylinderGeometry(0.32, 0.06, 2.6, 8, 1, false, 0, Math.PI), color, { y: 0.22, rx: Math.PI / 2, rz: Math.PI, sx: 1, sz: 0.6 });
    k.box(0.5, 0.05, 2.2, 0, 0.2, -0.05, '#7b5234');
    rod(k, [0, 0.2, 1.1], [0, 0.55, 1.55], 0.05, color);
    k.box(0.5, 0.04, 0.5, 0, 0.62, -0.2, '#d1622a', {});
    for (const s of [-1, 1]) rod(k, [s * 0.22, 0.2, -0.4], [s * 0.22, 0.62, -0.4], 0.02, '#333');
    k.box(0.22, 0.2, 0.3, 0, 0.25, -1.25, '#444');
    rod(k, [0, 0.3, -1.3], [0, -0.02, -2.4], 0.025, '#555');
    for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.05, 0.02, 4, 8), ['#e3342f', '#f0b429', '#ffffff', '#3a7bd5'][i], { y: 0.55 + i * 0.02, z: 1.5 });
  }
  if (kind !== 'longtail') {
    const wheels: [number, number][] = kind === 'tuktuk' ? [[0, 0.5], [-0.28, -0.45], [0.28, -0.45]] : kind === 'bus' ? [[-0.45, 1.1], [0.45, 1.1], [-0.45, -1.1], [0.45, -1.1]] : [[-0.42, 0.55], [0.42, 0.55], [-0.42, -0.55], [0.42, -0.55]];
    for (const [wx, wz] of wheels) k.cyl(0.15, 0.15, 0.1, 8, wx, 0.1, wz, dark, { rz: Math.PI / 2 });
  }
  return k;
}

/** objects that travel along curves; open paths fade them in and out at the ends */
export class Traffic {
  items: { obj: THREE.Object3D; path: THREE.Curve<THREE.Vector3>; u: number; speed: number; open: boolean; bob?: number; turn?: number }[] = [];
  private p = new THREE.Vector3();
  private t = new THREE.Vector3();

  add(obj: THREE.Object3D, path: THREE.Curve<THREE.Vector3>, u: number, speed: number, open = false, bob = 0, turn = 0) {
    this.items.push({ obj, path, u, speed, open, bob, turn });
    return obj;
  }

  update(time: number) {
    for (const it of this.items) {
      const u = (((it.u + time * it.speed) % 1) + 1) % 1;
      it.path.getPointAt(u, this.p);
      it.path.getTangentAt(u, this.t);
      it.obj.position.set(this.p.x, this.p.y + (it.bob ? Math.sin(time * 2.2 + it.u * 20) * it.bob : 0), this.p.z);
      it.obj.rotation.y = Math.atan2(this.t.x, this.t.z) + (it.turn ?? 0);
      if (it.open) it.obj.scale.setScalar(Math.max(0.001, Math.min(1, u / 0.05, (1 - u) / 0.05)));
    }
  }
}

export const path = (pts: [number, number][], closed = true, y = 0) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), closed, 'centripetal');
