/**
 * Houses around Hildesheim's Marktplatz, built in a local frame: the facade stands at z = 0 facing +z,
 * x runs from 0 to the house's width, and the body reaches back to z = -depth.
 *
 * Timber-framed houses get jettied storeys (each one overhanging the one below), joist ends under
 * every jetty, cross braces in the blind bays, carved and painted sill beams on the grander ones,
 * small-paned windows, snow on every sill and a steep snowy roof, either gable-on or eaves-on.
 */
import * as THREE from 'three';
import type { Builder } from '../core/builder';
import { mbox } from '../core/builder';
import { rng } from '../core/noise';

/** A plane whose UVs repeat `rx` × `ry` times. */
export function plane(w: number, h: number, rx = 1, ry = 1) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry);
  return g;
}

/** Triangle (base on y = 0 from x0 to x1, apex at (xa, h)) extruded by `depth` along +z from z = 0. */
function prism(x0: number, x1: number, xa: number, h: number, depth: number) {
  const s = new THREE.Shape();
  s.moveTo(x0, 0);
  s.lineTo(x1, 0);
  s.lineTo(xa, h);
  s.lineTo(x0, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
}

const deg = THREE.MathUtils.degToRad;

export type TimberSpec = {
  w: number;
  d: number;
  floors: number;
  plaster: string;
  timber: string;
  roof: 'gable' | 'eaves';
  seed: number;
  fh?: number;
  groundH?: number;
  jetty?: number;
  ground?: 'stone' | 'timber';
  pitch?: number;
  ornate?: boolean;
  /** Share of windows lit from inside. */
  lit?: number;
  /** Rows of dormers on an eaves-on roof. */
  dormers?: number;
  /** Bays without windows, braced instead (as a share). */
  blind?: number;
};

/** One jettied storey's front: posts, rails, windows or braces, a carved sill on grand houses. */
function storeyFront(b: Builder, s: TimberSpec, y: number, h: number, zf: number, ground: boolean, r: () => number) {
  const { w, timber } = s;
  const lit = s.lit ?? 0.55;
  const stone = ground && s.ground === 'stone';
  const nb = Math.max(2, Math.round(w / 1.45));
  const bay = w / nb;
  const doorBay = ground ? Math.floor(r() * nb) : -1;
  if (!stone) {
    b.put('timber', mbox(w + 0.04, 0.26, 0.14), w / 2, y + 0.13, zf + 0.07, 0, timber);
    if (s.ornate && !ground) b.put('frieze', plane(w, 0.24, Math.max(1, Math.round(w / 0.75)), 1), w / 2, y + 0.13, zf + 0.142);
    b.put('timber', mbox(w + 0.04, 0.18, 0.12), w / 2, y + h - 0.09, zf + 0.06, 0, timber);
    for (let k = 0; k <= nb; k++) b.put('timber', mbox(0.18, h - 0.44, 0.12), Math.min(w - 0.09, Math.max(0.09, k * bay)), y + 0.26 + (h - 0.44) / 2, zf + 0.06, 0, timber);
  }
  for (let k = 0; k < nb; k++) {
    const cx = (k + 0.5) * bay;
    if (k === doorBay) {
      // street door, a step and a lamp
      const dh = Math.min(2.35, h - 0.5);
      b.put('door', plane(Math.min(1.15, bay - 0.3), dh), cx, dh / 2 + 0.02, zf + 0.13);
      b.put(stone ? 'stone' : 'timber', mbox(Math.min(1.15, bay - 0.3) + 0.3, 0.16, 0.14), cx, dh + 0.1, zf + 0.12, 0, stone ? '#d8cbb0' : timber);
      b.put('snow', mbox(1.5, 0.12, 0.5), cx, 0.06, zf + 0.3, 0, '#ffffff');
      b.put('lamp', mbox(0.16, 0.24, 0.16), cx + 0.85, dh - 0.1, zf + 0.25, Math.PI / 4, '#ffffff');
      continue;
    }
    const blind = !ground && r() < (s.blind ?? 0.15);
    if (blind && !stone) {
      const bw = bay - 0.18;
      const bh = h - 0.44;
      const L = Math.hypot(bw, bh);
      const a = Math.atan2(bh, bw);
      for (const sg of [-1, 1]) b.put('timber', mbox(L, 0.14, 0.08), cx, y + 0.26 + bh / 2, zf + 0.07, 0, timber, 0, sg * a);
      continue;
    }
    const shop = ground;
    const wW = shop ? bay - 0.4 : Math.min(0.95, bay - 0.45);
    const wH = shop ? Math.min(1.9, h - 1.0) : Math.min(1.35, h - 1.05);
    const wy = y + (shop ? 0.7 : 0.95) + wH / 2;
    const on = shop ? r() < 0.85 : r() < lit;
    b.put(on ? 'winLit' : 'winDark', plane(wW, wH), cx, wy, zf + 0.125);
    // window rails, a sill with snow on it
    if (!stone) {
      b.put('timber', mbox(bay, 0.12, 0.1), cx, wy - wH / 2 - 0.06, zf + 0.06, 0, timber);
      b.put('timber', mbox(bay, 0.12, 0.1), cx, wy + wH / 2 + 0.06, zf + 0.06, 0, timber);
    } else {
      b.put('stone', mbox(wW + 0.24, 0.14, 0.16), cx, wy - wH / 2 - 0.07, zf + 0.08, 0, '#e2d6bc');
      b.put('stone', mbox(wW + 0.24, 0.18, 0.14), cx, wy + wH / 2 + 0.09, zf + 0.07, 0, '#e2d6bc');
    }
    b.put('snow', mbox(wW + 0.12, 0.05, 0.16), cx, wy - wH / 2 + 0.005, zf + 0.15, 0, '#ffffff');
    // carved panel under the window on grand houses
    if (s.ornate && !ground) b.put('frieze', plane(bay - 0.26, 0.55, 1, 1), cx, wy - wH / 2 - 0.42, zf + 0.122);
  }
}

export function timberHouse(b: Builder, s: TimberSpec) {
  const r = rng(s.seed);
  const fh = s.fh ?? 2.7;
  const gH = s.groundH ?? 3.2;
  const j = s.jetty ?? 0.35;
  const { w, d } = s;
  let y = 0;
  for (let i = 0; i < s.floors; i++) {
    const h = i === 0 ? gH : fh;
    const zf = i * j;
    const depth = d + zf;
    const stone = i === 0 && s.ground === 'stone';
    b.put(stone ? 'stone' : 'plaster', mbox(w, h, depth), w / 2, y + h / 2, zf - depth / 2, 0, stone ? '#ffffff' : s.plaster);
    storeyFront(b, s, y, h, zf, i === 0, r);
    // joist ends carrying the jetty above
    if (i < s.floors - 1 && j > 0) for (let x = 0.3; x < w - 0.1; x += 0.6) b.put('timber', mbox(0.16, 0.18, j + 0.04), x, y + h - 0.09, zf + j / 2 + 0.02, 0, s.timber);
    y += h;
  }
  const H = y;
  const topZ = (s.floors - 1) * j;
  const pitch = deg(s.pitch ?? 56);
  const tp = Math.tan(pitch);
  const ov = 0.4;
  let top = H;
  if (s.roof === 'gable') {
    // the gable: two jettied tiers in the triangle, then the roof slopes running back
    const zg = topZ + j * 0.6;
    const hg = (w / 2) * tp;
    const tri = prism(0, w, w / 2, hg, d + zg);
    b.put('plaster', tri, 0, H, -d, 0, s.plaster);
    b.put('timber', mbox(w + 0.04, 0.24, 0.14), w / 2, H + 0.12, zg + 0.07, 0, s.timber);
    if (s.ornate) b.put('frieze', plane(w, 0.22, Math.max(1, Math.round(w / 0.75)), 1), w / 2, H + 0.12, zg + 0.142);
    const tiers = [0, 0.4, 0.72];
    for (let t = 0; t < tiers.length; t++) {
      const y0 = H + hg * tiers[t];
      const y1 = H + hg * (tiers[t + 1] ?? 0.98);
      const half = (w / 2) * (1 - tiers[t]);
      const halfTop = (w / 2) * (1 - (tiers[t + 1] ?? 0.98));
      if (t > 0) b.put('timber', mbox(half * 2, 0.16, 0.12), w / 2, y0, zg + 0.06, 0, s.timber);
      // windows sized to the tier, posts between them
      const n = t === 0 ? Math.max(2, Math.round(w / 2.4)) : t === 1 ? (w > 8 ? 2 : 1) : 1;
      const span = halfTop * 2 * 0.9;
      const wH = Math.min(1.1, (y1 - y0) * 0.55);
      for (let k = 0; k < n; k++) {
        const cx = w / 2 - span / 2 + ((k + 0.5) * span) / n;
        const ww = Math.min(0.8, (span / n) * 0.6);
        b.put(r() < (s.lit ?? 0.55) * 0.8 ? 'winLit' : 'winDark', plane(ww, wH), cx, y0 + 0.25 + wH / 2, zg + 0.125);
        b.put('snow', mbox(ww + 0.1, 0.05, 0.14), cx, y0 + 0.25, zg + 0.14, 0, '#ffffff');
        b.put('timber', mbox(0.14, y1 - y0 - 0.1, 0.1), cx - (span / n) / 2, (y0 + y1) / 2, zg + 0.05, 0, s.timber);
      }
    }
    // roof slopes with snow, bargeboards along the gable
    const zf = zg + 0.5;
    const zb = -d - 0.3;
    const L = Math.hypot(w / 2 + ov, (w / 2 + ov) * tp);
    for (const sx of [-1, 1]) {
      const cx = w / 2 + (sx * (w / 2 + ov)) / 2;
      const cy = H + hg - ((w / 2 + ov) * tp) / 2;
      b.put('roof', mbox(L, 0.24, zf - zb, 0.5), cx + sx * 0.06, cy + 0.1, (zf + zb) / 2, 0, '#ffffff', 0, -sx * pitch);
      b.put('timber', mbox(L, 0.3, 0.1), cx, cy - 0.06, zf - 0.02, 0, s.timber, 0, -sx * pitch);
    }
    top = H + hg;
  } else {
    // eaves to the square: front and back slopes, side gables, rows of dormers
    const zFront = topZ + ov;
    const zBack = -d - ov;
    const run = (zFront - zBack) / 2;
    const hr = run * tp;
    const zMid = (zFront + zBack) / 2;
    const yE = H - ov * tp;
    for (const sz of [-1, 1]) {
      const L = Math.hypot(run, run * tp);
      b.put('roof', mbox(w + ov * 2, 0.24, L, 0.5), w / 2, yE + hr / 2 + 0.1, zMid + (sz * run) / 2, 0, '#ffffff', sz * pitch);
    }
    // eaves board under the front edge
    b.put('timber', mbox(w + ov * 2, 0.28, 0.12), w / 2, yE - 0.05, zFront - 0.02, 0, s.timber);
    for (const x of [0.25, w]) {
      const g = prism(zBack + ov, zFront - ov, zMid, hr - ov * tp + 0.05, 0.25);
      g.rotateY(-Math.PI / 2);
      b.put('plaster', g, x, H, 0, 0, s.plaster);
    }
    const rows = s.dormers ?? 0;
    for (let row = 0; row < rows; row++) {
      const f = 0.22 + row * 0.3;
      const dz = zFront - (zFront - zMid) * f;
      const dy = yE + hr * f;
      const n = Math.max(1, Math.floor(w / 3.4) - row);
      for (let k = 0; k < n; k++) {
        const cx = (w * (k + 0.5)) / n;
        const dw = 1.3 - row * 0.2;
        const dh = 1.4 - row * 0.2;
        b.put('plaster', mbox(dw, dh, 1.4), cx, dy + dh / 2, dz - 0.7, 0, s.plaster);
        b.put(r() < 0.5 ? 'winLit' : 'winDark', plane(dw * 0.6, dh * 0.6), cx, dy + dh * 0.48, dz + 0.01);
        b.put('timber', mbox(dw + 0.04, 0.12, 0.1), cx, dy + 0.06, dz + 0.02, 0, s.timber);
        const rl = Math.hypot(dw / 2 + 0.15, (dw / 2 + 0.15) * 0.9);
        for (const sx of [-1, 1]) b.put('roof', mbox(rl, 0.12, 1.7, 0.5), cx + (sx * (dw / 2 + 0.15)) / 2, dy + dh + 0.25, dz - 0.65, 0, '#ffffff', 0, -sx * 0.73);
      }
    }
    top = H + hr - ov * tp;
  }
  return { H, top };
}

export type StoneSpec = { w: number; d: number; H: number; floors: number; seed: number; gable?: boolean; turrets?: boolean; arcade?: number; clock?: boolean; lit?: number; ridgeTurret?: boolean };

/** Dressed sandstone: the town hall (arcade, clock, ridge turret) or the Tempelhaus (gable and two round turrets). */
export function stoneHouse(b: Builder, s: StoneSpec) {
  const r = rng(s.seed);
  const { w, d, H } = s;
  const trim = '#efe3c6';
  const fh = H / s.floors;
  if (s.arcade) {
    // the ground floor stands back a metre behind the arcade
    b.put('stone', mbox(w, H - fh, d), w / 2, fh + (H - fh) / 2, -d / 2, 0, '#ffffff');
    b.put('stone', mbox(w, fh, d - 1), w / 2, fh / 2, -1 - (d - 1) / 2, 0, '#ffffff');
  } else b.put('stone', mbox(w, H, d), w / 2, H / 2, -d / 2, 0, '#ffffff');
  // string courses between the floors
  for (let i = 1; i < s.floors; i++) b.put('stone', mbox(w + 0.1, 0.2, 0.16), w / 2, i * fh, 0.06, 0, trim);
  b.put('stone', mbox(w + 0.3, 0.35, 0.4), w / 2, H - 0.1, 0.1, 0, trim);
  for (let i = 0; i < s.floors; i++) {
    const y = i * fh;
    if (i === 0 && s.arcade) {
      // a Gothic arcade: piers, pointed openings onto a warmly lit hall
      const n = s.arcade;
      const aw = w / n;
      b.put('hall', plane(w - 0.4, fh - 0.4), w / 2, (fh - 0.4) / 2 + 0.05, -0.9);
      for (let k = 0; k <= n; k++) b.put('stone', mbox(0.7, fh, 1.0), Math.min(w - 0.35, Math.max(0.35, k * aw)), fh / 2, -0.5, 0, trim);
      for (let k = 0; k < n; k++) {
        const cx = (k + 0.5) * aw;
        // the pointed arch head: two leaning blocks
        for (const sx of [-1, 1]) b.put('stone', mbox(aw * 0.62, 0.5, 1.0), cx + sx * aw * 0.25, fh - 0.55, -0.5, 0, trim, 0, sx * 0.55);
        b.put('stone', mbox(aw, 0.7, 1.0), cx, fh - 0.35, -0.5, 0, '#ffffff');
        b.put('lamp', mbox(0.2, 0.3, 0.2), cx, fh - 1.2, -0.6, Math.PI / 4, '#ffffff');
      }
      continue;
    }
    const n = Math.max(2, Math.round(w / 2.2));
    for (let k = 0; k < n; k++) {
      const cx = ((k + 0.5) * w) / n;
      const wW = Math.min(1.1, (w / n) * 0.5);
      const wH = Math.min(2.0, fh * 0.6);
      const wy = y + fh * 0.48;
      if (i === 0 && k === Math.floor(n / 2)) {
        b.put('door', plane(1.4, 2.6), cx, 1.32, 0.012);
        b.put('stone', mbox(1.9, 0.3, 0.2), cx, 2.75, 0.1, 0, trim);
        b.put('snow', mbox(2, 0.12, 0.6), cx, 0.06, 0.35, 0, '#ffffff');
        continue;
      }
      b.put(r() < (s.lit ?? 0.6) ? 'winLit' : 'winDark', plane(wW, wH), cx, wy, 0.012);
      // stone frame, a pointed head, a sill carrying snow
      for (const sx of [-1, 1]) b.put('stone', mbox(0.16, wH + 0.1, 0.14), cx + sx * (wW / 2 + 0.08), wy, 0.07, 0, trim);
      b.put('stone', mbox(wW + 0.4, 0.16, 0.2), cx, wy - wH / 2 - 0.08, 0.1, 0, trim);
      for (const sx of [-1, 1]) b.put('stone', mbox(wW * 0.62, 0.14, 0.14), cx + sx * wW * 0.24, wy + wH / 2 + 0.16, 0.07, 0, trim, 0, -sx * 0.5);
      b.put('snow', mbox(wW + 0.36, 0.06, 0.2), cx, wy - wH / 2 + 0.02, 0.12, 0, '#ffffff');
    }
  }
  const pitch = deg(56);
  const tp = Math.tan(pitch);
  const ov = 0.35;
  let top = H;
  if (s.gable) {
    const hg = (w / 2) * tp;
    b.put('stone', prism(0, w, w / 2, hg, d), 0, H, -d, 0, '#ffffff');
    // a stepped stone coping along the gable edge
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      for (const sx of [-1, 1]) b.put('stone', mbox(w / 2 / steps + 0.1, 0.35, 0.5), w / 2 + sx * (w / 2) * (1 - t - 0.5 / steps), H + hg * (t + 0.5 / steps) + 0.15, 0.1, 0, trim);
    }
    b.put(r() < 0.7 ? 'winLit' : 'winDark', plane(0.9, 1.4), w / 2, H + hg * 0.3, 0.012);
    const L = Math.hypot(w / 2 + ov, (w / 2 + ov) * tp);
    for (const sx of [-1, 1]) b.put('roof', mbox(L, 0.24, d - 0.2, 0.5), w / 2 + (sx * (w / 2 + ov)) / 2, H + hg - ((w / 2 + ov) * tp) / 2 + 0.05, -d / 2 - 0.1, 0, '#ffffff', 0, -sx * pitch);
    top = H + hg;
  } else {
    const run = d / 2 + ov;
    const hr = (d / 2) * tp;
    for (const sz of [-1, 1]) b.put('roof', mbox(w + ov * 2, 0.24, Math.hypot(run, run * tp), 0.5), w / 2, H + hr / 2 - (ov * tp) / 2 + 0.08, -d / 2 + (sz * run) / 2, 0, '#ffffff', sz * pitch);
    for (const x of [0.25, w]) {
      const g = prism(-d, 0, -d / 2, hr, 0.25);
      g.rotateY(-Math.PI / 2);
      b.put('stone', g, x, H, 0, 0, '#ffffff');
    }
    top = H + hr;
    if (s.ridgeTurret) {
      // a slim octagonal lantern on the ridge with a needle spire
      b.put('timber', new THREE.CylinderGeometry(0.9, 0.9, 2.4, 8), w / 2, top + 0.6, -d / 2, 0, '#3a2a20');
      b.put('winLit', plane(0.5, 1.0), w / 2, top + 0.8, -d / 2 + 0.88);
      b.put('copper', new THREE.ConeGeometry(1.1, 5.5, 8), w / 2, top + 4.5, -d / 2, 0, '#ffffff');
      top += 7.2;
    }
  }
  if (s.clock) b.put('clock', plane(1.6, 1.6), w / 2, H - 1.4, 0.03);
  if (s.turrets) {
    // round corner turrets on corbels, conical snowy roofs
    for (const x of [0.6, w - 0.6]) {
      b.put('stone', new THREE.CylinderGeometry(1.5, 1.5, H + 1.2, 20), x, (H + 1.2) / 2 + 0.6, 0.1, 0, '#ffffff');
      b.put('stone', new THREE.CylinderGeometry(1.6, 1.6, 0.3, 20), x, H + 1.9, 0.1, 0, trim);
      b.put('roof', new THREE.ConeGeometry(1.75, 4.2, 20), x, H + 4.1, 0.1, 0, '#ffffff');
      for (let i = 1; i < s.floors; i++) b.put(r() < 0.7 ? 'winLit' : 'winDark', plane(0.6, 1.2), x, i * fh + fh * 0.5, 1.62);
    }
  }
  return { H, top };
}
