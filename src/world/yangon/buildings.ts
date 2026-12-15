/**
 * Downtown Yangon shophouses: colonial-era fronts with arched windows, louvred shutters, balconies,
 * cornices, date plaques, shop signs and the clutter of a lived-in street (AC units, tanks, laundry).
 * Each building is assembled into a shared Builder, so the whole row merges into a few meshes.
 */
import * as THREE from 'three';
import { Builder, mbox } from '../core/builder';
import { rng } from '../core/noise';
import { signPlane, type SignRect } from './signs';

export const PLASTER_COLORS = ['#e6c27a', '#d98a68', '#9fc4a2', '#8db0c6', '#eadcbc', '#d6a19b', '#c99a4b', '#b9a8c8', '#d7d1c4', '#e0b38c', '#a9c3b9'];
const SHUTTER_COLORS = ['#3f6b4e', '#2f6c70', '#3b5b88', '#6a4a32', '#8b3a2e', '#4e5d3a', '#2d4d5c'];
/**
 * Openings start at the pavement's height, never at y=0: the road plane runs under the whole block
 * at y=0, and a threshold lying on it flickers. The shop floor is flush with the pavement.
 */
const SILL = 0.18;
const FABRIC = ['#b3261e', '#1f5fa8', '#e2a400', '#2e7d32', '#c2185b', '#ef6c00', '#455a64'];

/** Width of Phyo's street door. */
export const HOME_DOOR_W = 1.3;

export type BuildingSpec = {
  w: number;
  d: number;
  floors: number;
  seed: number;
  shop?: SignRect;
  plaque?: SignRect;
  /** Give the left (local x=0) or right (x=w) side a full facade too, for corner buildings. */
  side?: 'left' | 'right';
  /** Phyo's building: a teak street door with a lantern beside a narrower shop, lit rooms upstairs. */
  home?: boolean;
};

/** Arched or square window opening as a hole path (counter-clockwise), bottom-left at (x, y). */
function windowPath(x: number, y: number, w: number, h: number, arch: boolean) {
  const p = new THREE.Path();
  if (arch) {
    const r = w / 2;
    p.moveTo(x, y);
    p.lineTo(x + w, y);
    p.lineTo(x + w, y + h - r);
    p.absarc(x + r, y + h - r, r, 0, Math.PI, false);
    p.lineTo(x, y);
  } else {
    p.moveTo(x, y);
    p.lineTo(x + w, y);
    p.lineTo(x + w, y + h);
    p.lineTo(x, y + h);
    p.lineTo(x, y);
  }
  return p;
}


type Dress = { winW: number; winH: number; arch: boolean; trim: THREE.Color; shutterCol: string; r: () => number };

/** Sill, hood or keystone, frame, fanlight, glazing, shutters and the odd AC unit or flower pots. */
function dressWindow(b: Builder, w: { x: number; y: number }, d: Dress) {
  const { winW, winH, arch, trim, shutterCol, r } = d;
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const x0 = w.x - winW / 2;
  b.put('plaster', mbox(winW + 0.3, 0.1, 0.22), w.x, w.y - 0.05, 0.08, 0, trim);
  if (arch) {
    b.put('plaster', mbox(0.24, 0.34, 0.16), w.x, w.y + winH + 0.08, 0.05, 0, trim);
  } else {
    b.put('plaster', mbox(winW + 0.4, 0.14, 0.26), w.x, w.y + winH + 0.2, 0.1, 0, trim);
  }
  // frame + mullion (glazed fanlight in arches)
  const fr = '#e8e1d2';
  b.put('wood', mbox(0.06, winH - (arch ? winW / 2 : 0), 0.08), x0 + 0.03, w.y + (winH - (arch ? winW / 2 : 0)) / 2, -0.32, 0, fr);
  b.put('wood', mbox(0.06, winH - (arch ? winW / 2 : 0), 0.08), x0 + winW - 0.03, w.y + (winH - (arch ? winW / 2 : 0)) / 2, -0.32, 0, fr);
  if (arch) {
    b.put('wood', mbox(winW, 0.06, 0.08), w.x, w.y + winH - winW / 2, -0.32, 0, fr);
    const fan = new THREE.CircleGeometry(winW / 2 - 0.02, 16, 0, Math.PI);
    b.put('glass', fan, w.x, w.y + winH - winW / 2, -0.3, 0, '#ffffff');
    for (let k = 1; k < 4; k++) {
      const a = (k / 4) * Math.PI;
      const spoke = mbox(0.035, winW / 2, 0.04);
      spoke.translate(0, winW / 4, 0);
      b.put('wood', spoke, w.x, w.y + winH - winW / 2, -0.29, 0, fr, 0, a - Math.PI / 2);
    }
  }
  const glazed = r() < 0.35;
  const rectH = winH - (arch ? winW / 2 : 0) - 0.05;
  if (glazed) {
    b.put('glass', new THREE.PlaneGeometry(winW - 0.08, rectH), w.x, w.y + rectH / 2 + 0.02, -0.33, 0, '#ffffff');
    b.put('wood', mbox(0.05, rectH, 0.05), w.x, w.y + rectH / 2, -0.31, 0, fr);
  }
  // shutters: two leaves hinged on the outer edges, open by varying amounts
  const open = r();
  const leafW = winW / 2;
  const tint = r() < 0.85 ? shutterCol : pick(SHUTTER_COLORS);
  for (const side of [-1, 1]) {
    const ang = open < 0.25 ? 0.08 + r() * 0.3 : open < 0.5 ? 1.2 + r() * 0.6 : Math.PI * (0.88 + r() * 0.1);
    const leaf = new THREE.BoxGeometry(leafW, rectH, 0.04);
    leaf.translate((-side * leafW) / 2, 0, 0); // hinge at the outer edge
    const hingeX = w.x + side * (winW / 2);
    b.put('shutter', leaf, hingeX, w.y + rectH / 2 + 0.02, -0.02, side * ang, tint);
  }
  // occasional AC unit under the window, or flower pots on the sill
  const extra = r();
  if (extra < 0.18) {
    b.put('plastic', mbox(0.82, 0.55, 0.3), w.x + (r() - 0.5) * 0.4, w.y - 0.55, 0.3, 0, '#e8e6df');
    b.put('iron', mbox(0.04, 0.04, 0.4), w.x - 0.3, w.y - 0.83, 0.25, 0, '#333');
    b.put('iron', mbox(0.04, 0.04, 0.4), w.x + 0.3, w.y - 0.83, 0.25, 0, '#333');
  } else if (extra < 0.36) {
    for (let k = 0; k < 3; k++) {
      b.put('plastic', new THREE.CylinderGeometry(0.11, 0.08, 0.2, 8), w.x - 0.35 + k * 0.35, w.y + 0.1, 0.12, 0, '#9b4a2c');
      b.put('foliage', new THREE.IcosahedronGeometry(0.17 + r() * 0.08, 1), w.x - 0.35 + k * 0.35, w.y + 0.33, 0.12, r() * 6, new THREE.Color('#4f7d3a').multiplyScalar(0.7 + r() * 0.5));
    }
  }
}

/**
 * Build one shophouse with its street face on local z=0, facing +z, from x=0..w, ground at y=0.
 * Caller sets `b.parent` to place it.
 */
export function shophouse(b: Builder, s: BuildingSpec) {
  const r = rng(s.seed * 7919 + 13);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const base = new THREE.Color(pick(PLASTER_COLORS));
  if (s.home) base.set('#e3b866'); // warm mustard, so the building reads from down the street
  const trim = base.clone().lerp(new THREE.Color('#f4eee2'), 0.55);
  const shutterCol = pick(SHUTTER_COLORS);
  const gH = 4.3;
  const fh = 3.55;
  const top = gH + s.floors * fh;
  const parapet = 1.1 + r() * 0.6;
  const H = top + parapet;
  const W = s.w;
  const T = 0.4; // facade thickness
  const bays = Math.max(2, Math.floor(W / 2.5));
  const bayW = W / bays;
  const arch = r() < 0.6;
  const winW = Math.min(1.25, bayW * 0.5);
  const winH = arch ? 2.35 : 2.0;
  const hasBalcony = r() < 0.55;
  const balconyFloor = 1;

  // --- facade slab with openings
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(W, 0);
  shape.lineTo(W, H);
  shape.lineTo(0, H);
  shape.lineTo(0, 0);
  const shopX0 = 0.55;
  // the home keeps a bay on the right for its own street door
  const doorW = HOME_DOOR_W;
  const doorX = W - 0.55 - 0.35 - doorW / 2;
  const shopX1 = s.home ? doorX - doorW / 2 - 0.45 : W - 0.55;
  const shopH = 3.35;
  shape.holes.push(windowPath(shopX0, SILL, shopX1 - shopX0, shopH - SILL, false));
  if (s.home) shape.holes.push(windowPath(doorX - doorW / 2, SILL, doorW, 3.05 - SILL, true));
  const windows: { x: number; y: number; floor: number }[] = [];
  for (let f = 0; f < s.floors; f++) {
    for (let i = 0; i < bays; i++) {
      const cx = bayW * (i + 0.5);
      const y = gH + f * fh + 0.75;
      shape.holes.push(windowPath(cx - winW / 2, y, winW, winH, arch));
      windows.push({ x: cx, y, floor: f });
    }
  }
  const slab = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 10 });
  slab.translate(0, 0, -T);
  b.put('plaster', slab, 0, 0, 0, 0, base);

  // --- body behind the facade, and fillers so the gap behind the openings never shows from the side
  const D = s.d;
  const gap = 1.0;
  // upper body starts right behind the window rooms; the ground floor body sits behind the deeper shop
  const upH = H - 0.05 - gH;
  // with a side facade the body steps in so the side rooms have space behind their openings
  const inset = s.side ? T + gap : 0;
  const bx0 = s.side === 'left' ? inset : 0;
  const bx1 = s.side === 'right' ? W - inset : W;
  const bw = bx1 - bx0;
  const body = mbox(bw, upH, D - T - gap, 1, r() * 3);
  b.put('plaster', body, (bx0 + bx1) / 2, gH + upH / 2, -T - gap - (D - T - gap) / 2, 0, base.clone().multiplyScalar(0.92));
  const shopD = 3.2;
  const lowD = D - T - shopD;
  b.put('plaster', mbox(bw, gH, lowD), (bx0 + bx1) / 2, gH / 2, -T - shopD - lowD / 2, 0, base.clone().multiplyScalar(0.92));
  for (const x of [0.15, W - 0.15]) b.put('plaster', mbox(0.3, gH, shopD), x, gH / 2, -T - shopD / 2, 0, base);
  b.put('plaster', mbox(W, 0.95, shopD), W / 2, gH - 0.47, -T - shopD / 2, 0, base);
  for (const x of [0.15, W - 0.15]) b.put('plaster', mbox(0.3, upH, gap), x, gH + upH / 2, -T - gap / 2, 0, base);
  b.put('plaster', mbox(W, 0.6, gap), W / 2, H - 0.35, -T - gap / 2, 0, base);
  // roof slab
  b.put('concrete', mbox(W - 0.1, 0.25, D - 0.2), W / 2, H - 0.2, -D / 2, 0, '#8a8580');

  if (s.side) sideFacade(b, s, { W, D, H, gH, fh, T, gap, arch, winW, winH, base, trim, shutterCol, r });

  // --- interiors: back-faced boxes so openings show depth (rooms) instead of a flat dark plane
  windows.forEach((w) => {
    const lit = r() < 0.18 || (!!s.home && w.floor === s.floors - 1);
    // the room's back wall stays a few cm in front of the body behind it, so the two never fight for depth
    const ib = mbox(winW + 0.6, winH + 0.4, gap - 0.04);
    b.put(lit ? 'interiorLit' : 'interior', ib, w.x, w.y + winH / 2, -T + 0.01 - (gap - 0.04) / 2, 0, lit ? '#ffffff' : new THREE.Color('#5a4a3c').multiplyScalar(0.6 + r() * 0.6));
  });
  const shopLit = r() < 0.3;
  b.put(shopLit ? 'interiorLit' : 'interior', mbox(shopX1 - shopX0 + 0.2, shopH + 0.2, shopD - 0.08), W / 2, shopH / 2 - 0.05, -T + 0.01 - (shopD - 0.08) / 2, 0, shopLit ? '#ffffff' : '#6b5a48');
  // shop floor, a counter and shelves for silhouettes inside
  b.put('concrete', mbox(shopX1 - shopX0 + 0.1, SILL, shopD - 0.1), W / 2, SILL / 2, -T - (shopD - 0.1) / 2, 0, '#7a6e62');
  b.put('wood', mbox((shopX1 - shopX0) * 0.5, 1.0, 0.6), W * 0.4, SILL + 0.5, -T - 2.2, 0, '#4a3426');
  b.put('wood', mbox((shopX1 - shopX0) * 0.8, 2.2, 0.35), W / 2, SILL + 1.1, -T - shopD + 0.3, 0, '#3a2a1e');

  if (s.home) homeDoor(b, doorX, doorW, T, gap);

  // --- floor cornices, main cornice and pilasters
  for (let f = 0; f <= s.floors; f++) {
    const y = gH + f * fh;
    const main = f === s.floors;
    b.put('plaster', mbox(W + 0.12, main ? 0.32 : 0.18, main ? 0.55 : 0.28), W / 2, y + (main ? 0.16 : 0.09), (main ? 0.275 : 0.14) - 0.02, 0, trim);
    b.put('plaster', mbox(W + 0.04, 0.12, main ? 0.32 : 0.18), W / 2, y - 0.06, (main ? 0.16 : 0.09) - 0.02, 0, trim);
    if (main) b.put('plaster', mbox(W + 0.2, 0.14, 0.66), W / 2, y + 0.38, 0.31, 0, trim);
  }
  for (let i = 0; i <= bays; i++) {
    const x = Math.min(W - 0.2, Math.max(0.2, i * bayW));
    b.put('plaster', mbox(0.38, s.floors * fh - 0.2, 0.14), x, gH + (s.floors * fh) / 2, 0.06, 0, trim);
  }
  // shop pillars at the edges
  for (const x of [0.28, W - 0.28]) b.put('plaster', mbox(0.56, gH, 0.2), x, gH / 2, 0.08, 0, trim);

  // --- parapet: balustrade or solid with a pediment and a date plaque
  const solid = r() < 0.55;
  if (solid) {
    if (s.plaque) {
      const ped = new THREE.Shape();
      const pw = Math.min(W * 0.5, 4.5);
      ped.moveTo(-pw / 2, 0);
      ped.lineTo(pw / 2, 0);
      ped.lineTo(0, 1.25);
      ped.lineTo(-pw / 2, 0);
      const pg = new THREE.ExtrudeGeometry(ped, { depth: 0.3, bevelEnabled: false });
      b.put('plaster', pg, W / 2, H, -0.2, 0, trim);
      b.put('sign', signPlane(1.1, 0.55, s.plaque), W / 2, H - 0.55, 0.012, 0, '#ffffff');
    }
    b.put('plaster', mbox(W, 0.12, 0.42), W / 2, H + 0.06, -0.05, 0, trim);
  } else {
    // open balustrade on top of the main cornice: posts and a rail
    b.put('plaster', mbox(W, 0.14, 0.4), W / 2, H + 0.07, -0.05, 0, trim);
    const n = Math.floor(W / 0.32);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (W / n);
      const bal = new THREE.CylinderGeometry(0.06, 0.08, 0.6, 6);
      b.put('plaster', bal, x, H - 0.3, 0.05, 0, trim);
    }
  }

  const dress: Dress = { winW, winH, arch, trim, shutterCol, r };
  windows.forEach((w) => dressWindow(b, w, dress));

  // --- balcony on the first floor: slab, brackets, iron railing, sometimes laundry
  if (hasBalcony) {
    const y = gH + (balconyFloor - 1) * fh + 0.02;
    const bd = 1.05;
    const bw = W - 0.5;
    b.put('plaster', mbox(bw, 0.16, bd), W / 2, y, bd / 2, 0, trim);
    for (let i = 0; i <= bays; i++) {
      const x = Math.min(W - 0.45, Math.max(0.45, i * bayW));
      const br = new THREE.Shape();
      br.moveTo(0, 0);
      br.lineTo(0.9, 0);
      br.quadraticCurveTo(0.2, -0.2, 0, -0.75);
      br.lineTo(0, 0);
      const bg = new THREE.ExtrudeGeometry(br, { depth: 0.14, bevelEnabled: false, curveSegments: 6 });
      bg.translate(0, 0, -0.07);
      bg.rotateY(-Math.PI / 2);
      b.put('plaster', bg, x, y - 0.08, 0, 0, trim);
    }
    const rail = 1.0;
    b.put('iron', mbox(bw, 0.05, 0.05), W / 2, y + rail, bd - 0.03, 0, '#26231f');
    b.put('iron', mbox(0.05, 0.05, bd), 0.27, y + rail, bd / 2, 0, '#26231f');
    b.put('iron', mbox(0.05, 0.05, bd), W - 0.27, y + rail, bd / 2, 0, '#26231f');
    b.put('iron', mbox(bw, 0.04, 0.04), W / 2, y + 0.2, bd - 0.03, 0, '#26231f');
    const nb = Math.floor(bw / 0.13);
    for (let i = 0; i <= nb; i++) {
      const x = 0.25 + i * (bw / nb);
      b.put('iron', mbox(0.022, rail, 0.022), x, y + rail / 2, bd - 0.03, 0, '#26231f');
    }
    if (r() < 0.6) {
      // a washing line with clothes
      const n = 3 + Math.floor(r() * 5);
      b.put('iron', mbox(bw - 0.2, 0.012, 0.012), W / 2, y + 2.2, bd - 0.25, 0, '#444');
      for (let k = 0; k < n; k++) {
        const cw = 0.35 + r() * 0.35;
        const chh = 0.5 + r() * 0.5;
        const cloth = new THREE.PlaneGeometry(cw, chh, 1, 3);
        b.put('cloth', cloth, 0.5 + (k + 0.5) * ((bw - 0.6) / n), y + 2.2 - chh / 2, bd - 0.25, (r() - 0.5) * 0.2, pick(FABRIC));
      }
    }
  }

  // --- shop front: awning, sign, roller shutter, stools
  if (r() < 0.75) {
    const aw = new THREE.PlaneGeometry(shopX1 - shopX0 + 0.4, 1.6, 1, 1);
    aw.rotateX(-Math.PI / 2 + 0.38);
    b.put(r() < 0.5 ? 'fabric' : 'metalSheet', aw, W / 2, shopH + 0.2, 0.72, 0, pick(FABRIC));
    for (const x of [shopX0, shopX1]) b.put('iron', mbox(0.03, 0.03, 1.5), x, shopH - 0.1, 0.72, 0, '#333', 0.38);
  }
  if (s.shop) {
    const sw = Math.min(W - 1.4, 5.5);
    const sh = sw / s.shop.aspect;
    b.put('sign', signPlane(sw, sh, s.shop), W / 2, gH - 0.42 + (sh > 0.9 ? 0 : 0.05), 0.22, 0, '#ffffff');
    b.put('iron', mbox(sw + 0.1, sh + 0.1, 0.06), W / 2, gH - 0.42, 0.18, 0, '#2a2622');
  }
  const shutterDown = 0.4 + r() * 1.4;
  const rs = new THREE.PlaneGeometry(shopX1 - shopX0, shutterDown);
  b.put('metalSheet', rs, W / 2, shopH - shutterDown / 2, -0.15, 0, '#b8b4ad');
  b.put('metalSheet', mbox(shopX1 - shopX0 + 0.1, 0.32, 0.32), W / 2, shopH + 0.16, -0.18, 0, '#7d7a74');

  // --- rooftop: water tanks and antennas
  const tanks = Math.floor(r() * 3);
  for (let k = 0; k < tanks; k++) {
    const tg = new THREE.CylinderGeometry(0.55, 0.55, 1.15, 14);
    b.put('plastic', tg, 1 + r() * (W - 2), top + 0.65 + 0.2, -2 - r() * (D - 4), 0, r() < 0.6 ? '#1b1b1b' : '#2c5aa0');
  }
  if (r() < 0.5) b.put('iron', mbox(0.04, 3.5, 0.04), 0.8 + r() * (W - 1.6), top + 1.8, -1.5 - r() * 3, 0, '#555');
  if (r() < 0.4) {
    const dish = new THREE.SphereGeometry(0.4, 12, 6, 0, Math.PI * 2, 0, 0.9);
    b.put('plastic', dish, W * r(), H + 0.4, -0.5, Math.PI, '#d9d9d9', -0.9);
  }
  return { H, top, W, doorX, gH, fh };
}

/**
 * The street door to Phyo's room: a teak double door, one leaf ajar onto a warm stair hall, a brass
 * name plate, a hanging lantern and two potted plants on the pavement.
 */
function homeDoor(b: Builder, cx: number, dw: number, T: number, gap: number) {
  const teak = '#6e3f1d';
  const dh = 3.05 - SILL;
  // stair hall behind the door: lit, so the open leaf shows a glow
  b.put('interiorLit', mbox(dw + 0.5, dh + 0.3, gap - 0.04), cx, SILL + dh / 2, -T + 0.01 - (gap - 0.04) / 2, 0, '#ffffff');
  b.put('concrete', mbox(dw + 0.1, SILL, gap - 0.1), cx, SILL / 2, -T - (gap - 0.1) / 2, 0, '#6d5a48');
  // frame in the reveal
  b.put('wood', mbox(0.1, dh - dw / 2, T + 0.04), cx - dw / 2 + 0.05, SILL + (dh - dw / 2) / 2, -T / 2, 0, teak);
  b.put('wood', mbox(0.1, dh - dw / 2, T + 0.04), cx + dw / 2 - 0.05, SILL + (dh - dw / 2) / 2, -T / 2, 0, teak);
  b.put('wood', mbox(dw, 0.08, 0.08), cx, SILL + dh - dw / 2, -T + 0.1, 0, teak);
  // fanlight glass above the transom
  b.put('glass', new THREE.CircleGeometry(dw / 2 - 0.06, 16, 0, Math.PI), cx, SILL + dh - dw / 2 + 0.04, -T + 0.12, 0, '#ffffff');
  // leaves: panelled teak, hinged at the frame; the right one stands ajar
  const leafW = dw / 2 - 0.1;
  const leafH = dh - dw / 2 - 0.02;
  for (const side of [-1, 1]) {
    const ang = side > 0 ? -0.75 : 0;
    const leaf = mbox(leafW, leafH, 0.06);
    leaf.translate((-side * leafW) / 2, 0, 0);
    const hx = cx + side * (dw / 2 - 0.1);
    b.put('wood', leaf, hx, SILL + leafH / 2, -T + 0.12, ang, '#7a4622');
    // raised panels
    for (const py of [0.55, 1.55]) {
      const pnl = mbox(leafW - 0.16, 0.75, 0.03);
      pnl.translate((-side * leafW) / 2, 0, 0.04);
      b.put('wood', pnl, hx, SILL + py, -T + 0.12, ang, '#8a5530');
    }
    const knob = new THREE.SphereGeometry(0.035, 8, 6);
    knob.translate(-side * (leafW - 0.09), 0, 0.06);
    b.put('iron', knob, hx, SILL + 1.05, -T + 0.12, ang, '#d6a84b');
  }
  // brass plate beside the door, on the strip of wall between door and shop (the number is added in street.ts)
  b.put('iron', mbox(0.34, 0.22, 0.02), cx - dw / 2 - 0.225, 1.55, 0.01, 0, '#d4a64a');
  // hanging lantern on an iron bracket
  b.put('iron', mbox(0.04, 0.04, 0.5), cx - dw / 2 - 0.32, 2.95, 0.25, 0, '#2a2622');
  b.put('iron', mbox(0.02, 0.18, 0.02), cx - dw / 2 - 0.32, 2.85, 0.48, 0, '#2a2622');
  b.put('lantern', mbox(0.2, 0.3, 0.2), cx - dw / 2 - 0.32, 2.6, 0.48, Math.PI / 4, '#ffffff');
  b.put('iron', new THREE.ConeGeometry(0.17, 0.12, 4), cx - dw / 2 - 0.32, 2.81, 0.48, 0, '#2a2622');
  // potted plants either side, standing on the pavement
  for (const side of [-1, 1]) {
    const px = cx + side * (dw / 2 + 0.38);
    b.put('plastic', new THREE.CylinderGeometry(0.2, 0.15, 0.38, 12), px, 0.17 + 0.19, 0.32, 0, '#a2502c');
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      b.put('foliage', new THREE.IcosahedronGeometry(0.2, 1), px + Math.cos(a) * 0.12, 0.17 + 0.55 + (k % 2) * 0.18, 0.32 + Math.sin(a) * 0.12, a, new THREE.Color('#4c7a38').multiplyScalar(0.8 + (k % 3) * 0.15));
    }
  }
}

type SideCtx = { W: number; D: number; H: number; gH: number; fh: number; T: number; gap: number; arch: boolean; winW: number; winH: number; base: THREE.Color; trim: THREE.Color; shutterCol: string; r: () => number };

/** A second street face along the building's side: openings, rooms, cornices and dressed windows. */
function sideFacade(b: Builder, s: BuildingSpec, c: SideCtx) {
  const { W, D, H, gH, fh, T, gap, arch, winW, winH, base, trim, shutterCol, r } = c;
  const saved = b.parent.clone();
  const local = new THREE.Matrix4();
  if (s.side === 'left') local.compose(new THREE.Vector3(0, 0, -D), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), new THREE.Vector3(1, 1, 1));
  else local.compose(new THREE.Vector3(W, 0, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(1, 1, 1));
  b.parent = saved.clone().multiply(local);
  // in this frame the side runs x=0..D (x=D is the street corner for 'left', x=0 for 'right'), facing +z
  const L = D;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(L, 0);
  shape.lineTo(L, H);
  shape.lineTo(0, H);
  shape.lineTo(0, 0);
  const bays = Math.max(2, Math.floor((L - 1.5) / 2.6));
  const bayW = (L - 1.5) / bays;
  const off = s.side === 'left' ? 0.4 : 1.1;
  const windows: { x: number; y: number }[] = [];
  const doors: { x: number }[] = [];
  for (let i = 0; i < bays; i++) {
    const cx = off + bayW * (i + 0.5);
    if (i % 2 === 0) {
      shape.holes.push(windowPath(cx - 0.75, SILL, 1.5, 2.8 - SILL, false));
      doors.push({ x: cx });
    }
    for (let f = 0; f < s.floors; f++) {
      const y = gH + f * fh + 0.75;
      shape.holes.push(windowPath(cx - winW / 2, y, winW, winH, arch));
      windows.push({ x: cx, y });
    }
  }
  const slab = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 10 });
  slab.translate(0, 0, -T);
  b.put('plaster', slab, 0, 0, 0, 0, base);
  windows.forEach((w) => {
    const lit = r() < 0.18;
    b.put(lit ? 'interiorLit' : 'interior', mbox(winW + 0.6, winH + 0.4, gap - 0.04), w.x, w.y + winH / 2, -T + 0.01 - (gap - 0.04) / 2, 0, lit ? '#ffffff' : '#8a7a68');
  });
  doors.forEach((d) => {
    b.put('interior', mbox(1.7, 3.0, gap - 0.04), d.x, 1.4, -T + 0.01 - (gap - 0.04) / 2, 0, '#7a6a58');
    b.put('shutter', new THREE.BoxGeometry(0.72, 2.7, 0.04).translate(0.36, 0, 0), d.x - 0.75, 1.35, -0.05, -0.35, shutterCol);
    b.put('shutter', new THREE.BoxGeometry(0.72, 2.7, 0.04).translate(-0.36, 0, 0), d.x + 0.75, 1.35, -0.05, 0.35, shutterCol);
  });
  for (let f = 0; f <= s.floors; f++) {
    const y = gH + f * fh;
    const main = f === s.floors;
    b.put('plaster', mbox(L, main ? 0.32 : 0.18, main ? 0.55 : 0.28), L / 2, y + (main ? 0.16 : 0.09), (main ? 0.275 : 0.14) - 0.02, 0, trim);
  }
  b.put('plaster', mbox(L, 0.12, 0.42), L / 2, H + 0.06, -0.05, 0, trim);
  const dress: Dress = { winW, winH, arch, trim, shutterCol, r };
  windows.forEach((w) => dressWindow(b, w, dress));
  b.parent = saved;
}
