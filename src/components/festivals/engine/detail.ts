/**
 * Life and detail: people (instanced, some strolling on paths), painted shop signs (one canvas
 * atlas per city, one draw call), food stalls with a counter the food is served on, and small
 * props that make a place read as itself.
 */
import * as THREE from 'three';
import { Kit, type C } from './kit';
import { place } from './parts';

/* ================================================================ people */

export type Person = {
  x: number;
  z: number;
  /** standing on something (a stage, a terrace) */
  y?: number;
  ry?: number;
  cloth: C;
  skin?: C;
  hat?: C | null;
  /** walk along this loop instead of standing */
  path?: THREE.Curve<THREE.Vector3>;
  speed?: number;
  u?: number;
  s?: number;
  /** sitting on a bench: shorter */
  sit?: boolean;
  /** walking beside the path rather than on it */
  off?: number;
  /** grow in at the start of an open path and shrink out at its end */
  fade?: boolean;
};

const SKIN = ['#f1d3b5', '#e0b48f', '#c98e66', '#9a6646', '#f5dcc4', '#d6a47c'];

function personGeos(mats: THREE.Material) {
  const g = (k: Kit) => (k.build({ solid: mats, win: mats, lamp: mats }).children[0] as THREE.Mesh).geometry;
  const body = new Kit(1);
  body.jitter = 0;
  body.cyl(0.15, 0.17, 0.42, 7, 0, 0.3, 0, '#ffffff'); // coat
  body.cyl(0.11, 0.13, 0.06, 7, 0, 0.27, 0, '#ffffff'); // hips
  const head = new Kit(2);
  head.jitter = 0;
  head.sphere(0.115, 0, 0.86, 0, '#ffffff', 1);
  const hat = new Kit(3);
  hat.jitter = 0;
  hat.add(new THREE.SphereGeometry(0.122, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', { y: 0.88 });
  hat.sphere(0.045, 0, 1.02, 0, '#ffffff', 0);
  // limbs hang from their joint at y = 0, so they can swing
  const leg = new Kit(4);
  leg.jitter = 0;
  leg.cyl(0.075, 0.085, 0.32, 6, 0, -0.32, 0, '#ffffff');
  const arm = new Kit(5);
  arm.jitter = 0;
  arm.cyl(0.045, 0.05, 0.34, 5, 0, -0.34, 0, '#ffffff');
  return { body: g(body), head: g(head), hat: g(hat), leg: g(leg), arm: g(arm) };
}

let GEOS: ReturnType<typeof personGeos> | null = null;
const TROUSERS = ['#2c3038', '#3a3f4a', '#4a4036', '#23272e', '#5a5048'];

/** a crowd in one go: torsos, heads, hats and swinging arms and legs, each an InstancedMesh */
export class People {
  /** every crowd that exists, so the quality setting can thin them all */
  static all = new Set<People>();
  group = new THREE.Group();
  private list: Person[];
  private parts: THREE.InstancedMesh[];
  private hat: THREE.InstancedMesh;
  private hatIdx: number[] = [];
  private base = new THREE.Matrix4();
  private limb = new THREE.Matrix4();
  private off = new THREE.Matrix4();
  private rot = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private tan = new THREE.Vector3();
  private phase: number[];
  private visible: number;

  constructor(list: Person[], mat: THREE.Material, rand: () => number) {
    GEOS ??= personGeos(mat);
    People.all.add(this);
    this.list = list;
    const n = list.length;
    this.visible = n;
    const mk = (g: THREE.BufferGeometry, count = n) => new THREE.InstancedMesh(g, mat, Math.max(1, count));
    // body, head, leg L, leg R, arm L, arm R
    this.parts = [mk(GEOS.body), mk(GEOS.head), mk(GEOS.leg), mk(GEOS.leg), mk(GEOS.arm), mk(GEOS.arm)];
    const hats = list.filter((p) => p.hat).length;
    this.hat = mk(GEOS.hat, hats);
    this.hat.count = hats;
    const c = new THREE.Color();
    this.phase = list.map(() => rand() * Math.PI * 2);
    list.forEach((p, i) => {
      p.skin ??= SKIN[Math.floor(rand() * SKIN.length)];
      p.s ??= 0.9 + rand() * 0.2;
      p.u ??= rand();
      const trousers = TROUSERS[Math.floor(rand() * TROUSERS.length)];
      c.set(p.cloth as THREE.ColorRepresentation);
      this.parts[0].setColorAt(i, c);
      this.parts[4].setColorAt(i, c);
      this.parts[5].setColorAt(i, c);
      this.parts[1].setColorAt(i, c.set(p.skin as THREE.ColorRepresentation));
      c.set(trousers);
      this.parts[2].setColorAt(i, c);
      this.parts[3].setColorAt(i, c);
      if (p.hat) {
        this.hat.setColorAt(this.hatIdx.length, c.set(p.hat as THREE.ColorRepresentation));
        this.hatIdx.push(i);
      }
    });
    for (const m of [...this.parts, this.hat]) {
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(m);
    }
    this.update(0);
  }

  /** show only the first n people (quality setting) */
  setVisible(frac: number) {
    this.visible = Math.max(0, Math.min(this.list.length, Math.round(this.list.length * frac)));
    for (const m of this.parts) m.count = this.visible;
    let h = 0;
    while (h < this.hatIdx.length && this.hatIdx[h] < this.visible) h++;
    this.hat.count = h;
  }

  update(t: number) {
    const { base, limb, off, q, e, p, s, tan } = this;
    let h = 0;
    const [body, head, legL, legR, armL, armR] = this.parts;
    for (let i = 0; i < this.visible; i++) {
      const it = this.list[i];
      let x = it.x, z = it.z, ry = it.ry ?? 0, y = 0, fade = 1, swing = 0;
      const ph = this.phase[i];
      if (it.path) {
        const sp = it.speed ?? 0.012;
        const u = (((it.u! + t * sp) % 1) + 1) % 1;
        it.path.getPointAt(u, p);
        it.path.getTangentAt(u, tan);
        x = p.x + (it.off ? tan.z * it.off : 0);
        z = p.z - (it.off ? tan.x * it.off : 0);
        ry = Math.atan2(tan.x, tan.z) + (sp < 0 ? Math.PI : 0);
        const stride = Math.sin(t * 7.5 + ph);
        y = Math.abs(stride) * 0.03;
        swing = stride * 0.55;
        if (it.fade) fade = Math.max(0.001, Math.min(1, u / 0.05, (1 - u) / 0.05));
      } else {
        y = Math.max(0, Math.sin(t * 1.3 + ph)) * 0.012;
        ry += Math.sin(t * 0.4 + ph) * 0.25;
        swing = Math.sin(t * 1.1 + ph) * 0.06;
      }
      const sc = it.s! * fade;
      e.set(0, ry, 0);
      q.setFromEuler(e);
      s.set(sc, sc, sc);
      base.compose(p.set(x, y + (it.y ?? 0) - (it.sit ? 0.12 * sc : 0), z), q, s);
      body.setMatrixAt(i, base);
      head.setMatrixAt(i, base);
      if (this.hatIdx[h] === i) this.hat.setMatrixAt(h++, base);
      // legs from the hips, arms from the shoulders
      const legA = it.sit ? -1.45 : swing, legB = it.sit ? -1.45 : -swing;
      off.makeRotationX(legA).setPosition(-0.065, 0.32, 0);
      legL.setMatrixAt(i, limb.multiplyMatrices(base, off));
      off.makeRotationX(legB).setPosition(0.065, 0.32, 0);
      legR.setMatrixAt(i, limb.multiplyMatrices(base, off));
      off.makeRotationZ(-0.12).premultiply(this.rot.makeRotationX(-swing * 0.8)).setPosition(-0.19, 0.69, 0);
      armL.setMatrixAt(i, limb.multiplyMatrices(base, off));
      off.makeRotationZ(0.12).premultiply(this.rot.makeRotationX(swing * 0.8)).setPosition(0.19, 0.69, 0);
      armR.setMatrixAt(i, limb.multiplyMatrices(base, off));
    }
    for (const m of [...this.parts, this.hat]) m.instanceMatrix.needsUpdate = true;
  }
}

/** a loop through points, for strollers */
export const loop = (pts: [number, number][]) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');

/* ================================================================ signs */

type SignItem = { w: number; h: number; x: number; y: number; z: number; ry: number; text: string; bg: string; fg: string };

let FONT = 'sans-serif';
export function setSignFont(f: string) {
  FONT = f;
}

/** Shop signs with real lettering: drawn into one canvas atlas, merged into one mesh. */
export class Signs {
  items: SignItem[] = [];

  add(text: string, w: number, h: number, x: number, y: number, z: number, ry: number, bg = '#2b2320', fg = '#f6ead0') {
    this.items.push({ w, h, x, y, z, ry, text, bg, fg });
  }

  build(mat: (tex: THREE.Texture) => THREE.Material): THREE.Mesh | null {
    if (!this.items.length) return null;
    const W = 1024, rowH = 88;
    // shelf packing
    const cells: { x: number; y: number; w: number }[] = [];
    let cx = 0, cy = 0;
    for (const it of this.items) {
      const cw = Math.min(W, Math.round(rowH * (it.w / it.h)));
      if (cx + cw > W) {
        cx = 0;
        cy += rowH;
      }
      cells.push({ x: cx, y: cy, w: cw });
      cx += cw;
    }
    const H = THREE.MathUtils.ceilPowerOfTwo(cy + rowH);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d')!;
    this.items.forEach((it, i) => {
      const c = cells[i];
      g.fillStyle = it.bg;
      g.fillRect(c.x, c.y, c.w, rowH);
      g.strokeStyle = it.fg;
      g.globalAlpha = 0.5;
      g.lineWidth = 3;
      g.strokeRect(c.x + 6, c.y + 6, c.w - 12, rowH - 12);
      g.globalAlpha = 1;
      g.fillStyle = it.fg;
      let size = 50;
      g.font = `700 ${size}px ${FONT}`;
      const tw = g.measureText(it.text).width;
      if (tw > c.w - 30) {
        size = Math.floor(size * ((c.w - 30) / tw));
        g.font = `700 ${size}px ${FONT}`;
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(it.text, c.x + c.w / 2, c.y + rowH / 2 + 2);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const geos: THREE.BufferGeometry[] = [];
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    this.items.forEach((it, i) => {
      const c = cells[i];
      const pg = new THREE.PlaneGeometry(it.w, it.h);
      const uv = pg.attributes.uv;
      const u0 = c.x / W, u1 = (c.x + c.w) / W, v0 = 1 - (c.y + rowH) / H, v1 = 1 - c.y / H;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) ? u1 : u0, uv.getY(j) ? v1 : v0);
      E.set(0, it.ry, 0);
      Q.setFromEuler(E);
      M.compose(P.set(it.x, it.y, it.z), Q, S);
      pg.applyMatrix4(M);
      geos.push(pg);
    });
    const merged = mergeGeos(geos);
    const mesh = new THREE.Mesh(merged, mat(tex));
    mesh.matrixAutoUpdate = false;
    return mesh;
  }
}

function mergeGeos(geos: THREE.BufferGeometry[]) {
  // planes are indexed; flatten to plain arrays
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [];
  for (const g of geos) {
    const ng = g.toNonIndexed();
    pos.push(...(ng.attributes.position.array as Float32Array));
    nrm.push(...(ng.attributes.normal.array as Float32Array));
    uv.push(...(ng.attributes.uv.array as Float32Array));
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}

/* ================================================================ stalls and shopfronts */

type StallOpts = {
  sign: string;
  w?: number;
  d?: number;
  wood?: C;
  roof?: C;
  awning?: [C, C];
  signBg?: string;
  signFg?: string;
  goods?: C[];
  snow?: boolean;
};

/**
 * An open-fronted stall: walls, a roof, a striped awning, a counter at the front and goods on
 * shelves behind. Returns where food on the counter sits (world) and which way the stall faces.
 */
export function stall(k: Kit, signs: Signs, x: number, z: number, ry: number, o: StallOpts) {
  const w = o.w ?? 2.8, d = o.d ?? 1.7, h = 2.1;
  const wood = o.wood ?? '#7b5234';
  const at = (lx: number, lz: number) => place(x, z, ry, lx, lz);
  let [px, pz] = at(0, -d / 2 + 0.06);
  k.box(w, h, 0.12, px, 0, pz, wood, { ry });
  for (const s of [-1, 1]) {
    [px, pz] = at(s * (w / 2 - 0.06), 0);
    k.box(0.12, h, d, px, 0, pz, wood, { ry });
  }
  k.box(w, 0.1, d, x, 0, z, '#5e3f28', { ry });
  // warm light inside
  [px, pz] = at(0, -d / 2 + 0.14);
  k.win(w - 0.5, 1.0, px, 1.0, pz, ry, '#ffcf86', true);
  // shelves with goods
  const goods = o.goods ?? ['#c46a35', '#e0b33a', '#9b2f2b', '#f2eee6'];
  for (let r = 0; r < 2; r++) {
    [px, pz] = at(0, -d / 2 + 0.3);
    k.box(w - 0.4, 0.05, 0.3, px, 1.05 + r * 0.45, pz, '#a87a50', { ry });
    for (let i = 0; i < 6; i++) {
      [px, pz] = at(-w / 2 + 0.45 + i * ((w - 0.9) / 5), -d / 2 + 0.3);
      k.box(0.2, k.r(0.14, 0.26), 0.18, px, 1.1 + r * 0.45, pz, k.pick(goods), { ry: ry + k.r(-0.3, 0.3) });
    }
  }
  // counter
  [px, pz] = at(0, d / 2 - 0.22);
  k.box(w - 0.1, 0.95, 0.44, px, 0, pz, wood, { ry });
  k.box(w + 0.04, 0.07, 0.56, px, 0.95, pz, '#c9a27a', { ry });
  // roof and awning
  k.gable(w + 0.3, d + 0.4, 0.75, x, h, z, o.roof ?? '#8a5a32', ry, 0.08);
  if (o.snow) k.gable(w + 0.34, d + 0.44, 0.78, x, h + 0.04, z, '#f1f5f7', ry, 0.08);
  const aw = o.awning ?? ['#c8402f', '#f4f1ea'];
  const n = Math.round(w / 0.35);
  for (let i = 0; i < n; i++) {
    [px, pz] = at(-w / 2 + (i + 0.5) * (w / n), d / 2 + 0.28);
    k.box(w / n + 0.005, 0.05, 0.75, px, 1.95, pz, aw[i % 2], { ry, rx: 0.42 });
  }
  // the sign on the roof edge
  [px, pz] = at(0, d / 2 + 0.24);
  k.box(w * 0.78, 0.48, 0.06, px, 2.15, pz, '#2b2320', { ry });
  [px, pz] = at(0, d / 2 + 0.28);
  signs.add(o.sign, w * 0.74, 0.42, px, 2.39, pz, ry, o.signBg ?? '#2b2320', o.signFg ?? '#f6ead0');
  // bulbs under the awning
  const a = at(-w / 2, d / 2 + 0.6), b = at(w / 2, d / 2 + 0.6);
  k.lights({ x: a[0], y: 1.78, z: a[1] }, { x: b[0], y: 1.78, z: b[1] }, Math.round(w * 2.4), 0.06, ['#ffd27a', '#ffe9b8'], 0.55, 0.045);
  // where things go: food on the counter, the vendor behind it, customers in front
  const [fx, fz] = at(0, d / 2 - 0.2);
  const [vx, vz] = at(k.r(-0.5, 0.5), -0.1);
  return {
    food: new THREE.Vector3(fx, 1.02, fz),
    ry,
    vendor: { x: vx, z: vz, ry },
    front: (lx: number, lz: number) => at(lx, d / 2 + lz),
    /** a customer spot that leaves the middle of the counter in view */
    customer: (i: number) => {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      return at(side * (w / 2 - 0.15 + row * 0.15), d / 2 + 0.55 + row * 0.55);
    },
  };
}

/** Ground-floor shop on a house wall facing ry: lit window, awning and a sign. */
export function shopfront(k: Kit, signs: Signs, x: number, z: number, ry: number, w: number, text: string, awning: C, bg = '#1f2a2e', fg = '#f6ead0') {
  const at = (lx: number, lz: number) => place(x, z, ry, lx, lz);
  let [px, pz] = at(0, 0.05);
  k.win(w * 0.75, 0.75, px, 0.2, pz, ry, '#ffd58e', true);
  [px, pz] = at(0, 0.35);
  k.box(w * 0.9, 0.05, 0.7, px, 1.1, pz, awning, { ry, rx: 0.35 });
  [px, pz] = at(0, 0.07);
  signs.add(text, w * 0.8, 0.26, px, 1.38, pz, ry, bg, fg);
}

/** High table with a couple of mugs. */
export function standTable(k: Kit, x: number, z: number, cloth: C = '#9b2f2b') {
  k.cyl(0.04, 0.05, 1.0, 5, x, 0, z, '#3a3a3a');
  k.cyl(0.34, 0.34, 0.06, 10, x, 1.0, z, cloth);
  for (let i = 0; i < 2; i++) k.cyl(0.05, 0.05, 0.1, 6, x + (i ? 0.12 : -0.1), 1.06, z + (i ? -0.05 : 0.08), '#e9e3d6');
}

/** Beer-garden set: long table and two benches along local x. */
export function beerTable(k: Kit, x: number, z: number, ry: number, len = 2.4) {
  k.box(len, 0.06, 0.5, x, 0.68, z, '#a87a50', { ry });
  for (const s of [-1, 1]) {
    const [px, pz] = place(x, z, ry, 0, s * 0.5);
    k.box(len, 0.05, 0.22, px, 0.4, pz, '#a87a50', { ry });
  }
  for (const s of [-1, 1]) {
    const [px, pz] = place(x, z, ry, s * (len / 2 - 0.2), 0);
    k.box(0.06, 0.68, 0.4, px, 0, pz, '#6b4a30', { ry });
  }
  for (let i = 0; i < 4; i++) {
    const [px, pz] = place(x, z, ry, -len / 2 + 0.35 + i * ((len - 0.7) / 3), (i % 2 ? 0.1 : -0.1));
    k.cyl(0.06, 0.06, 0.2, 6, px, 0.74, pz, '#f2e2a0'); // Maß
  }
  // seats for people: offsets on both benches
  const seats: { x: number; z: number; ry: number }[] = [];
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const [px, pz] = place(x, z, ry, -len / 2 + 0.35 + i * ((len - 0.7) / 3), s * 0.5);
      seats.push({ x: px, z: pz, ry: ry + (s > 0 ? Math.PI : 0) });
    }
  return seats;
}

export function bench(k: Kit, x: number, z: number, ry: number) {
  k.box(1.2, 0.06, 0.35, x, 0.38, z, '#7b5234', { ry });
  const [bx, bz] = place(x, z, ry, 0, -0.17);
  k.box(1.2, 0.3, 0.05, bx, 0.44, bz, '#7b5234', { ry });
  for (const s of [-1, 1]) {
    const [px, pz] = place(x, z, ry, s * 0.5, 0);
    k.box(0.06, 0.38, 0.3, px, 0, pz, '#2c3135', { ry });
  }
}

export function snowman(k: Kit, x: number, z: number) {
  k.sphere(0.42, x, 0.36, z, '#f6f8fa', 1);
  k.sphere(0.3, x, 0.92, z, '#f6f8fa', 1);
  k.sphere(0.21, x, 1.32, z, '#f6f8fa', 1);
  k.cone(0.05, 0.22, 5, x, 1.3, z + 0.18, '#e07b2a', { rx: Math.PI / 2 });
  k.cyl(0.16, 0.16, 0.24, 8, x, 1.48, z, '#2b2f36');
  k.cyl(0.24, 0.24, 0.03, 10, x, 1.46, z, '#2b2f36');
  k.add(new THREE.TorusGeometry(0.24, 0.05, 5, 12), '#c0392b', { x, y: 1.13, z, rx: Math.PI / 2 });
}

/** Erzgebirge Christmas pyramid: tiers of figures turned by a propeller on top. */
export function pyramid(k: Kit, x: number, z: number) {
  const fixed = new Kit(77);
  fixed.cyl(0.08, 0.08, 4.2, 6, x, 0, z, '#5e3f28');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    fixed.cyl(0.04, 0.04, 3.2, 4, x + Math.cos(a) * 1.1, 0, z + Math.sin(a) * 1.1, '#7b5234');
    fixed.lamp(0.07, x + Math.cos(a) * 1.1, 3.3, z + Math.sin(a) * 1.1, '#ffd27a', 1.1);
  }
  fixed.cyl(1.25, 1.3, 0.25, 6, x, 0, z, '#7b5234');
  k.parts.solid.push(...fixed.parts.solid);
  k.parts.lamp.push(...fixed.parts.lamp);
  k.halos.push(...fixed.halos);
  // the turning part, around (0, 0, 0)
  const r = new Kit(78);
  const cols = ['#c0392b', '#f0b429', '#2f6b4f', '#3d78c4', '#f4f1ea'];
  for (let t = 0; t < 3; t++) {
    const y = 0.5 + t * 0.95, rad = 1.0 - t * 0.22;
    r.cyl(rad, rad, 0.08, 12, 0, y, 0, '#a87a50');
    for (let i = 0; i < 6 - t; i++) {
      const a = (i / (6 - t)) * Math.PI * 2;
      const fx = Math.cos(a) * rad * 0.75, fz = Math.sin(a) * rad * 0.75;
      r.cyl(0.07, 0.1, 0.32, 6, fx, y + 0.08, fz, r.pick(cols));
      r.sphere(0.07, fx, y + 0.47, fz, '#f1d3b5', 0);
    }
  }
  r.cyl(0.18, 0.18, 0.08, 8, 0, 3.75, 0, '#a87a50');
  const blade = new THREE.BoxGeometry(0.9, 0.03, 0.22);
  blade.rotateX(0.35);
  blade.translate(0.55, 0, 0);
  for (let i = 0; i < 6; i++) r.add(blade, '#e0b33a', { y: 3.95, ry: (i / 6) * Math.PI * 2 });
  return r;
}
