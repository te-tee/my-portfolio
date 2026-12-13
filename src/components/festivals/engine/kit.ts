/**
 * A tiny modelling kit. Every part is baked into one of three buckets with its colour in the
 * vertices, so a whole city becomes three draw calls:
 *   solid: lit with the toon material, casts and receives shadows
 *   win:   windows, dark glass by day, warm light by night
 *   lamp:  bulbs, lanterns, stained glass; coloured by day, bright by night
 * Halos (soft glow sprites around lamps, only visible at night) are collected separately.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '@/lib/utils';

export type Bucket = 'solid' | 'win' | 'lamp';
export type Xf = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number };
export type C = number | string;

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const COL = new THREE.Color();

/* shared unit primitives (cloned on use) */
const UNIT = {
  box: new THREE.BoxGeometry(1, 1, 1),
};

/** Triangular prism: ridge along x at height h, eaves at z = ±d/2, base at y = 0. */
export function prismGeometry(w: number, d: number, h: number, overhang = 0) {
  const x0 = -w / 2 - overhang, x1 = w / 2 + overhang;
  const z0 = -d / 2 - overhang, z1 = d / 2 + overhang;
  const v = [
    // slope front (z+)
    x0, 0, z1, x1, 0, z1, x1, h, 0,
    x0, 0, z1, x1, h, 0, x0, h, 0,
    // slope back (z-)
    x1, 0, z0, x0, 0, z0, x0, h, 0,
    x1, 0, z0, x0, h, 0, x1, h, 0,
    // gable ends
    x0, 0, z0, x0, 0, z1, x0, h, 0,
    x1, 0, z1, x1, 0, z0, x1, h, 0,
    // bottom
    x0, 0, z0, x1, 0, z0, x1, 0, z1,
    x0, 0, z0, x1, 0, z1, x0, 0, z1,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}

export type Halo = { x: number; y: number; z: number; color: C; size: number };
/** what stands on the ground and blocks a walker: a turned rectangle or a circle */
export type Block = { x: number; z: number; hw: number; hd: number; ry: number } | { x: number; z: number; r: number };

export class Kit {
  parts: Record<Bucket, THREE.BufferGeometry[]> = { solid: [], win: [], lamp: [] };
  halos: Halo[] = [];
  blocks: Block[] = [];
  rand: () => number;
  jitter = 0.035;

  constructor(seed = 1) {
    this.rand = mulberry32(seed);
  }

  r(a = 0, b = 1) {
    return a + (b - a) * this.rand();
  }
  pick<T>(arr: T[]) {
    return arr[Math.floor(this.rand() * arr.length)];
  }

  /** Add any geometry with a transform and a flat colour. `smooth` keeps the source normals. */
  add(g: THREE.BufferGeometry, color: C, o: Xf = {}, bucket: Bucket = 'solid', smooth = false) {
    let geo: THREE.BufferGeometry;
    if (smooth) {
      const src = g.index ? g.clone() : g.clone();
      if (!src.attributes.normal) src.computeVertexNormals();
      geo = src.index ? src.toNonIndexed() : src;
    } else {
      geo = g.index ? g.toNonIndexed() : g.clone();
    }
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    Q.setFromEuler(E);
    M.compose(P.set(o.x ?? 0, o.y ?? 0, o.z ?? 0), Q, S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    geo.applyMatrix4(M);
    if (!smooth || !geo.attributes.normal) geo.computeVertexNormals();
    COL.set(color as THREE.ColorRepresentation);
    if (bucket === 'solid' && this.jitter) COL.offsetHSL(0, 0, (this.rand() - 0.5) * this.jitter);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = COL.r;
      arr[i * 3 + 1] = COL.g;
      arr[i * 3 + 2] = COL.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts[bucket].push(geo);
    return this;
  }

  private grounded(y: number, h: number, o: Xf) {
    return y > -0.05 && y < 0.6 && h >= 0.3 && !o.rx && !o.rz;
  }

  /** Box standing on y. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: C, o: Xf = {}, bucket: Bucket = 'solid') {
    const ry = o.ry ?? 0;
    if (bucket === 'solid' && this.grounded(y, h, o) && Math.max(w, d) >= 0.3) this.blocks.push({ x, z, hw: w / 2, hd: d / 2, ry });
    // the box's own centre is lifted by h/2 along the (possibly rotated) up axis
    return this.add(UNIT.box, color, { ...o, x, y: y + h / 2, z, sx: w, sy: h, sz: d, ry }, bucket);
  }

  cyl(rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, color: C, o: Xf = {}, bucket: Bucket = 'solid') {
    if (bucket === 'solid' && this.grounded(y, h, o) && Math.max(rt, rb) >= 0.05 && !o.sx) this.blocks.push({ x, z, r: Math.max(rt, rb) });
    return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1), color, { ...o, x, y: y + h / 2, z }, bucket);
  }

  cone(r: number, h: number, seg: number, x: number, y: number, z: number, color: C, o: Xf = {}, bucket: Bucket = 'solid') {
    if (bucket === 'solid' && this.grounded(y, h, o) && r >= 0.3) this.blocks.push({ x, z, r: r * 0.6 });
    return this.add(new THREE.ConeGeometry(r, h, seg, 1), color, { ...o, x, y: y + h / 2, z }, bucket);
  }

  /** Square pyramid roof with base w × d. */
  pyramid(w: number, d: number, h: number, x: number, y: number, z: number, color: C, ry = 0) {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
    g.rotateY(Math.PI / 4);
    return this.add(g, color, { x, y: y + h / 2, z, sx: w, sy: h, sz: d, ry });
  }

  sphere(r: number, x: number, y: number, z: number, color: C, detail = 1, o: Xf = {}, bucket: Bucket = 'solid') {
    return this.add(new THREE.IcosahedronGeometry(r, detail), color, { ...o, x, y, z }, bucket);
  }

  /** Gable roof, ridge along local x. */
  gable(w: number, d: number, h: number, x: number, y: number, z: number, color: C, ry = 0, overhang = 0.18) {
    return this.add(prismGeometry(w, d, h, overhang), color, { x, y, z, ry });
  }

  /** A glowing window pane on a wall that faces `ry` (0 = +z). */
  win(w: number, h: number, x: number, y: number, z: number, ry: number, color: C = '#ffcf7a', lit = true) {
    return this.box(w, h, 0.06, x, y, z, lit ? color : '#2a3440', { ry }, 'win');
  }

  lamp(r: number, x: number, y: number, z: number, color: C, halo = 0) {
    this.add(new THREE.IcosahedronGeometry(r, 0), color, { x, y, z }, 'lamp');
    if (halo) this.halos.push({ x, y, z, color, size: halo });
    return this;
  }

  halo(x: number, y: number, z: number, color: C, size: number) {
    this.halos.push({ x, y, z, color, size });
    return this;
  }

  /** A string of bulbs hanging between two points. */
  lights(a: THREE.Vector3Like, b: THREE.Vector3Like, n: number, sag: number, colors: C[], halo = 0.9, r = 0.07) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const y = a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * sag;
      this.lamp(r, x, y, z, colors[i % colors.length], halo);
    }
    return this;
  }

  build(mats: Record<Bucket, THREE.Material>, shadows = true): THREE.Group {
    const g = new THREE.Group();
    (Object.keys(this.parts) as Bucket[]).forEach((b) => {
      const list = this.parts[b];
      if (!list.length) return;
      const merged = mergeGeometries(list, false);
      list.forEach((p) => p.dispose());
      if (!merged) return;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mats[b]);
      mesh.name = b;
      if (b === 'solid' && shadows) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      mesh.matrixAutoUpdate = false;
      g.add(mesh);
    });
    this.parts = { solid: [], win: [], lamp: [] };
    return g;
  }
}

/* ---------- halos: one Points cloud per group, faded in by night ---------- */
export function haloPoints(halos: Halo[], mat: THREE.Material) {
  const n = halos.length;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  halos.forEach((h, i) => {
    pos.set([h.x, h.y, h.z], i * 3);
    COL.set(h.color as THREE.ColorRepresentation);
    col.set([COL.r, COL.g, COL.b], i * 3);
    size[i] = h.size;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  p.renderOrder = 5;
  return p;
}
