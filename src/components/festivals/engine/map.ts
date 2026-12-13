/**
 * What every country map is made of: a bevelled land slab cut from a border outline, rivers as
 * flat ribbons, and a projection from lon/lat to world units (x east, z south).
 */
import * as THREE from 'three';
import type { Kit } from './kit';
import type { CityBuild, Ctx } from './cities';
import type { CityId } from '@/content/festivals';

export type LonLat = [number, number];

export function projection(lon0: number, lat0: number, k: number) {
  const cos = Math.cos((lat0 * Math.PI) / 180);
  return (lon: number, lat: number): [number, number] => [(lon - lon0) * cos * k, -(lat - lat0) * k];
}

export function inside(x: number, z: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** A flat ribbon along a polyline, a hair above the land. */
export function ribbon(pts: THREE.Vector2[], w: number, y: number) {
  const curve = new THREE.SplineCurve(pts);
  const n = Math.max(8, pts.length * 8);
  const P = curve.getSpacedPoints(n);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)];
    const dx = b.x - a.x, dz = b.y - a.y;
    const l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    const ww = w * (0.55 + 0.45 * Math.min(1, i / (n * 0.5)));
    pos.push(P[i].x + nx * ww, y, P[i].y + nz * ww, P[i].x - nx * ww, y, P[i].y - nz * ww);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The land: the outline extruded down, its top at y = 0, coloured top and sides. */
export function slab(outline: [number, number][], top: string, side: string, depth = 4) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const land = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.6, bevelSegments: 2, curveSegments: 1 });
  land.rotateX(-Math.PI / 2);
  land.translate(0, -(depth + 1.4), 0);
  land.deleteAttribute('uv');
  const p = land.attributes.position;
  const nrm = land.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const t = new THREE.Color(top), s = new THREE.Color(side), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(s).lerp(t, THREE.MathUtils.smoothstep(nrm.getY(i), 0.4, 0.95));
    col.set([c.r, c.g, c.b], i * 3);
  }
  land.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return land;
}

export type MapBuild = {
  land: THREE.BufferGeometry;
  rivers: THREE.BufferGeometry[];
  kit: Kit;
  /** the border in local units */
  outline: [number, number][];
};

export type Avoid = { x: number; z: number; r: number }[];

/** Everything the world needs to stage one country. */
export type CountryDef = {
  toXZ: (lon: number, lat: number) => [number, number];
  /** where the local map is centred, and its scale (units per degree of latitude) */
  origin: { lon: number; lat: number; cos: number; k: number };
  /** 'sphere': the tile follows the globe; 'flat': a magnified tile floating at its spot (Singapore) */
  mode: 'sphere' | 'flat';
  /** move a city off its true spot where the dioramas would overlap */
  nudge?: Partial<Record<CityId, [number, number]>>;
  /** or put it exactly here (Singapore's districts are a few hundred metres apart) */
  at?: Partial<Record<CityId, [number, number]>>;
  map: (avoid: Avoid) => MapBuild;
  cities: Partial<Record<CityId, (ctx: Ctx) => CityBuild>>;
  /** overview framing */
  view: { x: number; z: number; dist: number };
};
