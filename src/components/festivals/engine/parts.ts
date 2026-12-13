/**
 * Reusable pieces of a German town: half-timbered houses, plaster houses, trees, lamps,
 * market huts and the round plinth every city stands on.
 */
import * as THREE from 'three';
import { Kit, type C } from './kit';

export const PL = 1.6; // plinth height above the map
export const R = 21; // plinth radius

/** rotate a local (x, z) offset by ry and add the origin */
export function place(ox: number, oz: number, ry: number, lx: number, lz: number): [number, number] {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [ox + lx * c + lz * s, oz - lx * s + lz * c];
}

export function plinth(k: Kit, ground: C, side: C, rim: C) {
  k.cyl(R, R + 0.5, PL + 0.4, 72, 0, -PL - 0.4, 0, side);
  k.cyl(R + 0.08, R + 0.08, 0.22, 72, 0, -0.24, 0, rim);
  k.cyl(R, R, 0.04, 72, 0, -0.04, 0, ground);
}

type TimberOpts = {
  floors: number;
  fh?: number;
  jetty?: number;
  infill?: C;
  timber?: C;
  band?: C;
  roof?: C;
  roofH?: number;
  lit?: number;
};

/** Half-timbered house, eave side facing local +z, each storey jutting out over the one below. */
export function timberHouse(k: Kit, x: number, z: number, ry: number, w: number, d: number, o: TimberOpts) {
  const fh = o.fh ?? 1.5, jetty = o.jetty ?? 0.16;
  const infill = o.infill ?? '#eadcbc', timber = o.timber ?? '#4a3224', roof = o.roof ?? '#b5543c';
  const lit = o.lit ?? 0.6;
  for (let i = 0; i < o.floors; i++) {
    const di = d + i * jetty, cz = (i * jetty) / 2;
    const y = i * fh;
    let [px, pz] = place(x, z, ry, 0, cz);
    k.box(w, fh, di, px, y, pz, infill, { ry });
    // beam at the top of the storey, and a painted band
    k.box(w + 0.06, 0.14, di + 0.06, px, y + fh - 0.14, pz, timber, { ry });
    if (o.band && i > 0) {
      [px, pz] = place(x, z, ry, 0, cz + di / 2 + 0.03);
      k.box(w, 0.16, 0.04, px, y + 0.02, pz, o.band, { ry });
    }
    // posts and braces on the front
    const bays = Math.max(2, Math.round(w / 0.95));
    const bw = w / bays;
    for (let j = 0; j <= bays; j++) {
      const lx = -w / 2 + j * bw;
      [px, pz] = place(x, z, ry, lx, cz + di / 2 + 0.03);
      k.box(0.12, fh, 0.06, px, y, pz, timber, { ry });
      if (j < bays) {
        const wx = lx + bw / 2;
        if ((j === 0 || j === bays - 1) && i > 0) {
          [px, pz] = place(x, z, ry, wx, cz + di / 2 + 0.03);
          k.box(0.1, fh * 1.05, 0.05, px, y - 0.02, pz, timber, { ry, rz: j === 0 ? 0.6 : -0.6 });
        } else {
          [px, pz] = place(x, z, ry, wx, cz + di / 2 + 0.05);
          k.win(bw * 0.46, fh * 0.42, px, y + fh * 0.3, pz, ry, '#ffcf7a', k.rand() < lit);
        }
      }
    }
    // windows on the back too, so the house reads from every side at night
    [px, pz] = place(x, z, ry, 0, cz - di / 2 - 0.04);
    if (k.rand() < lit) k.win(w * 0.25, fh * 0.4, px, y + fh * 0.3, pz, ry + Math.PI);
  }
  // roof
  const dt = d + (o.floors - 1) * jetty;
  const [rx, rz] = place(x, z, ry, 0, ((o.floors - 1) * jetty) / 2);
  const rh = o.roofH ?? d * 0.9;
  k.gable(w + 0.3, dt + 0.3, rh, rx, o.floors * fh, rz, roof, ry, 0.12);
  // a dormer
  const [dx, dz] = place(x, z, ry, 0, ((o.floors - 1) * jetty) / 2 + dt * 0.18);
  k.box(0.9, 0.7, 0.8, dx, o.floors * fh + rh * 0.25, dz, infill, { ry });
  k.gable(1.0, 0.9, 0.4, dx, o.floors * fh + rh * 0.25 + 0.7, dz, roof, ry + Math.PI / 2, 0.06);
  // door
  const [ex, ez] = place(x, z, ry, 0, d / 2 + 0.04);
  k.box(0.6, 1.0, 0.05, ex, 0, ez, '#3b2a20', { ry });
}

/** Plaster house with the gable facing the street (local +z). */
export function gableHouse(k: Kit, x: number, z: number, ry: number, w: number, d: number, h: number, wall: C, roof: C, o: { roofH?: number; lit?: number; trim?: C } = {}) {
  k.box(w, h, d, x, 0, z, wall, { ry });
  const rh = o.roofH ?? w * 0.75;
  k.gable(d + 0.1, w + 0.1, rh, x, h, z, roof, ry + Math.PI / 2, 0.14);
  const rows = Math.max(1, Math.floor(h / 1.3));
  const cols = Math.max(1, Math.round(w / 0.9));
  const lit = o.lit ?? 0.55;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const lx = -w / 2 + (c + 0.5) * (w / cols);
      const [px, pz] = place(x, z, ry, lx, d / 2 + 0.04);
      if (r === 0 && c === Math.floor(cols / 2)) {
        k.box(0.5, 0.95, 0.05, px, 0, pz, o.trim ?? '#4a3a30', { ry });
        continue;
      }
      k.win(0.36, 0.5, px, 0.35 + r * 1.3, pz, ry, '#ffcf7a', k.rand() < lit);
    }
  // gable window
  const [gx, gz] = place(x, z, ry, 0, d / 2 + 0.06);
  k.win(0.3, 0.4, gx, h + rh * 0.25, gz, ry, '#ffd88f', k.rand() < lit);
}

/** Plaster house with a hipped roof (Bavarian town house). */
export function hipHouse(k: Kit, x: number, z: number, ry: number, w: number, d: number, h: number, wall: C, roof: C, lit = 0.55) {
  k.box(w, h, d, x, 0, z, wall, { ry });
  k.pyramid(w + 0.3, d + 0.3, Math.min(w, d) * 0.55, x, h, z, roof, ry);
  const rows = Math.max(1, Math.floor(h / 1.25));
  const cols = Math.max(1, Math.round(w / 0.85));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const lx = -w / 2 + (c + 0.5) * (w / cols);
      let [px, pz] = place(x, z, ry, lx, d / 2 + 0.04);
      k.win(0.34, 0.48, px, 0.35 + r * 1.25, pz, ry, '#ffcf7a', k.rand() < lit);
      [px, pz] = place(x, z, ry, lx, -d / 2 - 0.04);
      if (k.rand() < 0.5) k.win(0.34, 0.48, px, 0.35 + r * 1.25, pz, ry + Math.PI, '#ffcf7a', k.rand() < lit);
    }
}

export function fir(k: Kit, x: number, z: number, s: number, snow = false, color: C = '#2f5a45') {
  k.cyl(0.1 * s, 0.13 * s, 0.5 * s, 5, x, 0, z, '#5a4334');
  const tiers: [number, number, number][] = [
    [0.95, 1.4, 0.35],
    [0.72, 1.2, 1.0],
    [0.48, 1.0, 1.65],
  ];
  for (const [r, h, y] of tiers) {
    k.cone(r * s, h * s, 7, x, y * s, z, color, { ry: k.r(0, 2) });
    if (snow) k.cone(r * s * 0.55, h * s * 0.42, 7, x, (y + h * 0.6) * s, z, '#f3f6f8', { ry: k.r(0, 2) });
  }
}

export function leafTree(k: Kit, x: number, z: number, s: number, crown: C) {
  k.cyl(0.09 * s, 0.13 * s, 1.0 * s, 5, x, 0, z, '#5e4636');
  k.sphere(0.85 * s, x, 1.55 * s, z, crown, 0, { sy: 0.9, ry: k.r(0, 3) });
  k.sphere(0.55 * s, x + 0.45 * s, 1.25 * s, z + 0.2 * s, crown, 0, { ry: k.r(0, 3) });
}

export function lampPost(k: Kit, x: number, z: number, h = 1.7, light: C = '#ffd28a') {
  k.cyl(0.05, 0.07, h, 6, x, 0, z, '#2c3135');
  k.cyl(0.16, 0.1, 0.12, 6, x, h, z, '#2c3135');
  k.lamp(0.13, x, h - 0.05, z, light, 2.2);
}

/** Wooden market hut, counter facing local +z. */
type SignSink = { add: (text: string, w: number, h: number, x: number, y: number, z: number, ry: number, bg?: string, fg?: string) => void };

export function hut(k: Kit, x: number, z: number, ry: number, o: { roof?: C; wood?: C; sign?: C; w?: number; text?: string; signs?: SignSink } = {}) {
  const w = o.w ?? 2.0, d = 1.4, h = 1.45;
  k.box(w, h, d, x, 0, z, o.wood ?? '#7b5234', { ry });
  let [px, pz] = place(x, z, ry, 0, d / 2 + 0.02);
  k.win(w * 0.8, 0.62, px, 0.62, pz, ry, '#ffc66b', true);
  [px, pz] = place(x, z, ry, 0, d / 2 + 0.2);
  k.box(w, 0.08, 0.35, px, 0.6, pz, '#a87a50', { ry });
  // sign board
  [px, pz] = place(x, z, ry, 0, d / 2 + 0.1);
  k.box(w * 0.86, 0.3, 0.04, px, h - 0.1, pz, o.sign ?? '#9b2f2b', { ry });
  if (o.text && o.signs) {
    [px, pz] = place(x, z, ry, 0, d / 2 + 0.13);
    o.signs.add(o.text, w * 0.82, 0.26, px, h + 0.05, pz, ry, (o.sign as string) ?? '#9b2f2b', '#fbf3df');
  }
  k.gable(w + 0.35, d + 0.5, 0.75, x, h, z, o.roof ?? '#f1f5f7', ry, 0.05);
  return { top: new THREE.Vector3(x, h + 0.75, z) };
}

/** Round pedestal for a food sculpture. */
export function pedestal(k: Kit, x: number, z: number, accent: C) {
  k.cyl(1.35, 1.5, 0.35, 28, x, 0, z, '#e2ddd2');
  k.cyl(1.2, 1.3, 0.35, 28, x, 0.35, z, '#f2eee6');
  k.cyl(1.22, 1.22, 0.06, 28, x, 0.68, z, accent);
}
