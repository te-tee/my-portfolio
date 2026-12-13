/**
 * The map: Germany as a raised, bevelled slab with rivers, forests and the Alps beyond its
 * southern border. Coordinates: x east, z south, 30 world units per degree of latitude.
 */
import * as THREE from 'three';
import { Kit } from './kit';

export const K = 30;
const LON0 = 10.45, LAT0 = 51.15;
const COS = Math.cos((51.2 * Math.PI) / 180);

export const toXZ = (lon: number, lat: number): [number, number] => [(lon - LON0) * COS * K, -(lat - LAT0) * K];

/** Simplified national border, clockwise from the Dutch coast. */
const BORDER: [number, number][] = [
  [7.2, 53.3], [7.0, 53.62], [7.9, 53.72], [8.55, 53.55], [8.65, 53.9], [9.0, 54.05], [8.85, 54.45], [8.6, 54.9],
  [9.45, 54.83], [9.95, 54.6], [10.25, 54.42], [10.95, 54.38], [10.85, 54.0], [11.25, 53.95], [11.6, 54.12],
  [12.15, 54.18], [12.6, 54.45], [13.15, 54.58], [13.6, 54.55], [13.75, 54.15], [14.25, 53.92], [14.4, 53.3],
  [14.15, 52.85], [14.6, 52.6], [14.75, 52.07], [14.6, 51.8], [15.0, 51.3], [15.0, 51.0], [14.6, 50.9], [14.3, 51.05],
  [14.0, 50.85], [13.5, 50.65], [12.95, 50.4], [12.5, 50.32], [12.1, 50.3], [12.5, 49.95], [12.45, 49.7],
  [12.95, 49.35], [13.4, 49.05], [13.85, 48.77], [13.75, 48.52], [13.45, 48.55], [13.0, 48.25], [12.75, 48.1],
  [13.0, 47.85], [12.95, 47.48], [12.5, 47.68], [12.2, 47.62], [11.65, 47.58], [11.1, 47.4], [10.45, 47.55],
  [10.15, 47.3], [9.95, 47.55], [9.6, 47.53], [9.2, 47.66], [8.6, 47.68], [8.4, 47.6], [7.6, 47.58], [7.55, 47.85],
  [7.6, 48.3], [7.95, 48.75], [8.2, 48.98], [7.6, 49.08], [7.05, 49.12], [6.7, 49.18], [6.4, 49.45], [6.38, 49.8],
  [6.1, 50.15], [6.4, 50.35], [6.05, 50.7], [5.95, 50.95], [6.1, 51.15], [5.98, 51.38], [6.2, 51.52], [6.0, 51.82],
  [6.7, 51.9], [6.85, 52.1], [7.05, 52.25], [6.75, 52.45], [7.05, 52.65], [7.2, 53.0],
];

const RIVERS: { w: number; pts: [number, number][] }[] = [
  // Rhine
  { w: 1.5, pts: [[7.6, 47.6], [7.62, 48.1], [7.9, 48.7], [8.25, 49.05], [8.45, 49.5], [8.35, 49.95], [7.95, 50.0], [7.6, 50.36], [7.2, 50.6], [7.0, 50.92], [6.8, 51.22], [6.65, 51.5], [6.3, 51.78], [6.0, 51.86]] },
  // Elbe
  { w: 1.2, pts: [[14.3, 50.88], [13.95, 50.98], [13.73, 51.06], [13.2, 51.3], [12.8, 51.82], [12.1, 51.92], [11.65, 52.12], [11.7, 52.55], [11.25, 53.05], [10.6, 53.38], [10.0, 53.54], [9.5, 53.6], [9.0, 53.82], [8.7, 53.9]] },
  // Danube
  { w: 1.1, pts: [[8.5, 47.96], [9.2, 48.05], [10.0, 48.4], [10.9, 48.7], [11.42, 48.76], [12.1, 49.02], [12.6, 48.85], [13.0, 48.75], [13.45, 48.57]] },
  // Main
  { w: 0.8, pts: [[11.8, 50.1], [11.0, 50.0], [10.2, 50.05], [9.95, 49.8], [9.6, 49.75], [9.15, 50.05], [8.68, 50.1], [8.27, 50.0]] },
  // Weser
  { w: 0.8, pts: [[9.65, 51.42], [9.45, 51.8], [9.25, 52.1], [8.95, 52.3], [9.05, 52.7], [8.8, 53.08], [8.5, 53.55]] },
];

/** Big cities shown as small glowing tiles (no labels, just presence). */
const DOTS: [number, number][] = [
  [13.4, 52.52], [9.99, 53.55], [8.68, 50.11], [9.73, 52.37], [13.74, 51.05], [12.37, 51.34], [9.18, 48.78], [11.08, 49.45], [7.47, 51.51], [8.8, 53.08], [6.78, 51.23],
];

function inside(x: number, z: number, poly: [number, number][]) {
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

export type MapBuild = {
  land: THREE.BufferGeometry;
  rivers: THREE.BufferGeometry[];
  kit: Kit;
  outline: [number, number][];
};

export function buildGermany(avoid: { x: number; z: number; r: number }[]): MapBuild {
  const outline = BORDER.map(([lon, lat]) => toXZ(lon, lat));
  // land slab: shape in (x, -z), extruded up, then laid flat with its top at y = 0
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const depth = 4;
  const land = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.6, bevelSegments: 2, curveSegments: 1 });
  land.rotateX(-Math.PI / 2);
  land.translate(0, -(depth + 1.4), 0);
  land.deleteAttribute('uv');
  // vertex colours: sage on top, darker earth on the sides
  const p = land.attributes.position;
  const nrm = land.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const top = new THREE.Color('#a9bc8c'), side = new THREE.Color('#6f7f5e'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const up = nrm.getY(i);
    c.copy(side).lerp(top, THREE.MathUtils.smoothstep(up, 0.4, 0.95));
    col.set([c.r, c.g, c.b], i * 3);
  }
  land.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const rivers = RIVERS.map((r) => ribbon(r.pts.map(([lo, la]) => new THREE.Vector2(...toXZ(lo, la))), r.w * 0.5, 0.06));

  const kit = new Kit(7);
  const free = (x: number, z: number, pad = 0) => inside(x, z, outline) && avoid.every((a) => Math.hypot(x - a.x, z - a.z) > a.r + pad);

  // forests: clusters of little firs and round trees, denser in the south and the hills
  const greens = ['#3f6b4d', '#4b7a52', '#355f47', '#5a8653'];
  const hills: [number, number, number][] = [
    [10.6, 51.78, 26], // Harz
    [8.2, 48.3, 34], // Black Forest
    [13.0, 49.0, 30], // Bavarian Forest
    [10.8, 50.65, 26], // Thuringian Forest
    [8.0, 50.5, 22], // Taunus / Westerwald
    [7.5, 49.4, 20], // Palatinate
  ];
  for (let i = 0; i < 560; i++) {
    let x: number, z: number;
    if (i < 340) {
      const h = hills[i % hills.length];
      const [hx, hz] = toXZ(h[0], h[1]);
      const a = kit.r(0, Math.PI * 2), r = Math.sqrt(kit.rand()) * h[2] * 0.55;
      x = hx + Math.cos(a) * r;
      z = hz + Math.sin(a) * r * 0.8;
    } else {
      x = kit.r(-85, 85);
      z = kit.r(-110, 110);
    }
    if (!free(x, z, 3)) continue;
    const s = kit.r(0.8, 1.5);
    if (kit.rand() < 0.65) {
      kit.cone(0.9 * s, 2.6 * s, 5, x, 0, z, kit.pick(greens));
    } else {
      kit.cyl(0.12 * s, 0.14 * s, 0.6 * s, 4, x, 0, z, '#6b5443');
      kit.sphere(0.9 * s, x, 1.2 * s, z, kit.pick(['#6f9150', '#87a35a', '#5f8a4f']), 0);
    }
  }
  // low hills where the forests are
  for (const [lo, la, r] of hills) {
    const [hx, hz] = toXZ(lo, la);
    kit.add(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#98ad7f', { x: hx, y: -0.2, z: hz, sx: r * 0.42, sy: 2.4, sz: r * 0.34 });
  }
  // the Alps, just beyond the southern border
  const peaks = 46;
  for (let i = 0; i < peaks; i++) {
    const lon = 9.4 + (i / peaks) * 4.0 + kit.r(-0.08, 0.08);
    const lat = 47.32 - kit.r(0.05, 0.55);
    const [x, z] = toXZ(lon, lat);
    const h = kit.r(6, 15) * (1 - Math.abs(i / peaks - 0.55) * 0.6);
    const r = h * kit.r(0.7, 0.95);
    kit.cone(r, h, 6, x, -1.5, z, '#8c9690', { ry: kit.r(0, 3) });
    kit.cone(r * 0.38, h * 0.38, 6, x, -1.5 + h * 0.62, z, '#f4f6f6', { ry: kit.r(0, 3) });
  }
  // big cities: small tiles with a light
  for (const [lo, la] of DOTS) {
    const [x, z] = toXZ(lo, la);
    if (!free(x, z, 2)) continue;
    kit.cyl(1.3, 1.5, 0.4, 12, x, 0, z, '#d9d2c2');
    for (let j = 0; j < 5; j++) kit.box(kit.r(0.4, 0.8), kit.r(0.6, 1.8), kit.r(0.4, 0.8), x + kit.r(-0.8, 0.8), 0.4, z + kit.r(-0.8, 0.8), '#e9e3d6');
    kit.lamp(0.18, x, 2.6, z, '#ffd27a', 3.5);
  }
  return { land, rivers, kit, outline };
}
