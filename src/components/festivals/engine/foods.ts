/**
 * Food sculptures, modelled in code. Each sits on a pedestal about 2 units across, smooth-shaded
 * (unlike the faceted city) so it reads as something you would want to eat.
 */
import * as THREE from 'three';
import { Kit, type Xf } from './kit';

function capsule(r: number, len: number) {
  return new THREE.CapsuleGeometry(r, len, 6, 14);
}

function bratwurst(k: Kit) {
  // paper tray
  k.add(new THREE.CylinderGeometry(1.0, 0.9, 0.12, 24), '#f4efe2', { y: 0.06, sz: 0.55 }, 'solid', true);
  // roll, split on top
  k.add(capsule(0.36, 1.35), '#d9a25a', { y: 0.42, rz: Math.PI / 2, sy: 1, sx: 0.82, sz: 1 }, 'solid', true);
  k.add(capsule(0.3, 1.3), '#f0d7a6', { y: 0.55, rz: Math.PI / 2, sx: 0.5, sz: 0.62 }, 'solid', true);
  // sausage, longer than the roll (always)
  k.add(capsule(0.2, 2.1), '#8e4a2a', { y: 0.72, rz: Math.PI / 2 }, 'solid', true);
  for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(0.05, 0.02, 0.36), '#4a2616', { x: -0.9 + i * 0.36, y: 0.92, rz: 0.25 }, 'solid');
  // mustard zigzag
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push(new THREE.Vector3(-0.95 + t * 1.9, 0.92, Math.sin(t * Math.PI * 7) * 0.11));
  }
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.045, 6), '#e5b21c', {}, 'solid', true);
}

function stollen(k: Kit) {
  k.add(new THREE.BoxGeometry(2.3, 0.14, 1.4), '#8a5a32', { y: 0.07 }, 'solid', true);
  // the loaf, buried in sugar, with the folded ridge on top
  k.add(capsule(0.48, 1.0), '#f6f2ea', { x: -0.15, y: 0.42, rz: Math.PI / 2, sx: 0.68, sz: 1.15 }, 'solid', true);
  k.add(capsule(0.22, 0.95), '#fbf9f4', { x: -0.15, y: 0.72, z: -0.12, rz: Math.PI / 2, sx: 0.8 }, 'solid', true);
  // two slices fanned out at the cut end
  const sx = 0.92;
  for (const [dx, tilt] of [[0, 0.25], [0.24, 0.55]] as const) {
    k.add(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 24), '#f6f2ea', { x: sx + dx, y: 0.4, rz: Math.PI / 2 - tilt, sz: 1.15 }, 'solid', true);
    k.add(new THREE.CylinderGeometry(0.4, 0.4, 0.16, 24), '#e3b56a', { x: sx + dx, y: 0.4, rz: Math.PI / 2 - tilt, sz: 1.1 }, 'solid', true);
  }
  const bits = ['#5a2d1c', '#5a2d1c', '#c0392b', '#3f8a4a', '#f2e7c2'];
  for (let i = 0; i < 16; i++) {
    const a = k.r(0, Math.PI * 2), r = Math.sqrt(k.rand()) * 0.34;
    const y = 0.4 + Math.sin(a) * r * 0.97, z = Math.cos(a) * r * 1.05;
    const x = sx + 0.32 + (y - 0.4) * 0.6;
    k.add(new THREE.IcosahedronGeometry(0.045, 0), bits[i % bits.length], { x, y, z, sx: 0.6 }, 'solid');
  }
}

/** pretzel: a tube whose radius swells into the thick “belly” at the top */
function brezel(k: Kit) {
  k.add(new THREE.CylinderGeometry(1.15, 1.05, 0.1, 28), '#efe6d2', { y: 0.05 }, 'solid', true);
  // one rope: an end resting on the belly, up to the twist, round the right loop, along the belly,
  // round the left loop, back through the twist and down onto the belly again
  const P: [number, number, number][] = [
    [-0.42, -0.38, 0.12], [-0.2, 0.0, 0.14], [0.02, 0.36, 0.1], [0.32, 0.66, 0.02], [0.72, 0.74, 0], [0.98, 0.45, 0],
    [0.95, 0.02, 0], [0.7, -0.42, 0], [0.0, -0.7, 0], [-0.7, -0.42, 0], [-0.95, 0.02, 0], [-0.98, 0.45, 0],
    [-0.72, 0.74, 0], [-0.32, 0.66, -0.02], [-0.02, 0.36, -0.1], [0.2, 0.0, -0.02], [0.42, -0.38, 0.12],
  ];
  const curve = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const TS = 140, RS = 12;
  const g = new THREE.TubeGeometry(curve, TS, 0.1, RS, false);
  const pos = g.attributes.position;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) {
    const t = i / TS;
    curve.getPointAt(t, c);
    const belly = Math.exp(-((t - 0.5) ** 2) / 0.018);
    const f = (0.11 + 0.17 * belly) / 0.1;
    for (let j = 0; j <= RS; j++) {
      const idx = i * (RS + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(f).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  k.add(g, '#7b3f1b', { y: 1.0 }, 'solid', true);
  // the burst, paler split along the belly
  const sp: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = 0.4 + (i / 12) * 0.2;
    curve.getPointAt(t, c);
    const rr = 0.11 + 0.17 * Math.exp(-((t - 0.5) ** 2) / 0.018);
    sp.push(new THREE.Vector3(c.x, c.y, c.z + rr * 0.92));
  }
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 30, 0.05, 6), '#d9a866', { y: 1.0 }, 'solid', true);
  // coarse salt
  for (let i = 0; i < 40; i++) {
    const t = k.r(0.06, 0.94);
    curve.getPointAt(t, c);
    const belly = Math.exp(-((t - 0.5) ** 2) / 0.018);
    const rr = 0.11 + 0.17 * belly;
    const a = k.r(-1.2, 1.2);
    for (const side of [1, -1]) k.add(new THREE.BoxGeometry(0.05, 0.05, 0.05), '#fbfbf8', { x: c.x + Math.sin(a) * rr * 0.35, y: 1.0 + c.y + Math.cos(a) * rr * 0.45, z: c.z + side * rr * 0.9, rx: a, ry: a * 2 }, 'solid');
  }
}

function berliner(k: Kit) {
  k.add(new THREE.CylinderGeometry(1.05, 0.95, 0.1, 28), '#f5efe3', { y: 0.05 }, 'solid', true);
  const s = new THREE.SphereGeometry(0.78, 28, 18);
  k.add(s, '#c9853c', { y: 0.55, sy: 0.6 }, 'solid', true);
  // the pale ring round the middle
  k.add(new THREE.TorusGeometry(0.74, 0.08, 8, 32), '#f0d9a6', { y: 0.55, rx: Math.PI / 2, sz: 0.8 }, 'solid', true);
  // sugar on top
  k.add(new THREE.SphereGeometry(0.7, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3.2), '#fbf8f2', { y: 0.6, sy: 0.62 }, 'solid', true);
  // jam peeking out
  k.add(new THREE.SphereGeometry(0.14, 12, 8), '#b3243a', { x: 0.72, y: 0.55, sx: 0.6 }, 'solid', true);
  // a second one behind, smaller
  k.add(s, '#c47f38', { x: -0.62, y: 0.38, z: -0.55, sx: 0.55, sy: 0.34, sz: 0.55 }, 'solid', true);
  k.add(new THREE.SphereGeometry(0.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 3.2), '#fbf8f2', { x: -0.62, y: 0.42, z: -0.55, sy: 0.6 }, 'solid', true);
}


/* ---------------------------------------------------------------- shared tableware */

function plate(k: Kit, r = 1.05, color = '#f7f4ee', rim = '#e6dfd2') {
  k.add(new THREE.CylinderGeometry(r, r * 0.8, 0.1, 32), color, { y: 0.05 }, 'solid', true);
  k.add(new THREE.TorusGeometry(r * 0.96, 0.035, 6, 40), rim, { y: 0.1, rx: Math.PI / 2 }, 'solid', true);
}

/** a bowl from a lathe profile; returns the height of the soup surface */
function bowl(k: Kit, r: number, h: number, color: string, rim?: string, x = 0, z = 0) {
  const prof = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(r * 0.5, 0), new THREE.Vector2(r * 0.55, 0.06), new THREE.Vector2(r * 0.85, h * 0.45), new THREE.Vector2(r, h), new THREE.Vector2(r * 0.93, h)];
  k.add(new THREE.LatheGeometry(prof, 28), color, { x, z }, 'solid', true);
  if (rim) k.add(new THREE.TorusGeometry(r * 0.97, 0.03, 6, 36), rim, { x, z, y: h - 0.02, rx: Math.PI / 2 }, 'solid', true);
  return h * 0.82;
}

function disc(k: Kit, r: number, color: string, o: Xf) {
  k.add(new THREE.CylinderGeometry(r, r, 0.03, 20), color, o, 'solid', true);
}

/** a leaf (banana leaf liner) as a flat ellipse */
function leaf(k: Kit, rx: number, rz: number, y: number, color = '#4f8a3c', ry = 0) {
  k.add(new THREE.CylinderGeometry(1, 1, 0.02, 28), color, { y, sx: rx, sz: rz, ry }, 'solid', true);
}

function scatterBits(k: Kit, n: number, r: number, y: number, colors: string[], size = 0.05, x0 = 0, z0 = 0) {
  for (let i = 0; i < n; i++) {
    const a = k.r(0, Math.PI * 2), rr = Math.sqrt(k.rand()) * r;
    k.add(new THREE.BoxGeometry(size, size * 0.6, size * k.r(0.8, 1.6)), colors[i % colors.length], { x: x0 + Math.cos(a) * rr, y: y + k.r(0, 0.03), z: z0 + Math.sin(a) * rr, ry: k.r(0, 3), rx: k.r(-0.3, 0.3) });
  }
}

/** curly strands: noodles */
function strands(k: Kit, n: number, r: number, y: number, color: string, thick = 0.03) {
  for (let i = 0; i < n; i++) {
    const pts: THREE.Vector3[] = [];
    const a0 = k.r(0, Math.PI * 2);
    for (let j = 0; j < 6; j++) {
      const a = a0 + j * 0.7, rr = r * Math.sqrt(k.rand());
      pts.push(new THREE.Vector3(Math.cos(a) * rr, y + k.r(0, 0.12), Math.sin(a) * rr));
    }
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, thick, 5), color, {}, 'solid', true);
  }
}

/** a cooked prawn: a curled, banded tube with a tail */
function prawn(k: Kit, x: number, y: number, z: number, ry: number, s = 1) {
  k.add(new THREE.TorusGeometry(0.17 * s, 0.075 * s, 8, 16, Math.PI * 1.3), '#f07a4a', { x, y, z, ry, rx: Math.PI / 2 - 0.3 }, 'solid', true);
  k.add(new THREE.ConeGeometry(0.07 * s, 0.16 * s, 4), '#d9502a', { x: x + Math.cos(ry) * 0.2 * s, y: y + 0.02, z: z - Math.sin(ry) * 0.2 * s, rz: Math.PI / 2, ry });
}

/* ---------------------------------------------------------------- Myanmar */

function mohinga(k: Kit) {
  plate(k, 1.0, '#f4f1ea', '#3d6fb0');
  const y = bowl(k, 0.82, 0.62, '#f7f4ee', '#3d6fb0', 0, 0);
  disc(k, 0.74, '#c7843a', { y });
  strands(k, 10, 0.45, y - 0.02, '#f4efe2', 0.028);
  // fish cake slices, a halved egg, crisp split-pea fritters, coriander, a lime wedge
  for (let i = 0; i < 4; i++) disc(k, 0.12, '#ead8ac', { x: -0.4 + i * 0.12, y: y + 0.06, z: 0.3 - i * 0.05, rx: 0.3 });
  k.add(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#fbf8f0', { x: 0.28, y: y + 0.01, z: -0.22, sy: 0.9 }, 'solid', true);
  disc(k, 0.09, '#f2b21b', { x: 0.28, y: y + 0.02, z: -0.22 });
  for (let i = 0; i < 5; i++) k.add(new THREE.DodecahedronGeometry(0.1, 0), '#d99a3a', { x: k.r(-0.2, 0.4), y: y + 0.1, z: k.r(0, 0.4), sy: 0.5, ry: k.r(0, 3) });
  scatterBits(k, 18, 0.55, y + 0.08, ['#3f8a3a', '#5aa04a'], 0.06);
  k.add(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI), '#9cc84a', { x: 0.85, y: 0.16, z: 0.55, rz: Math.PI / 2, ry: 0.6 }, 'solid', true);
  // chilli flakes floating
  scatterBits(k, 10, 0.5, y + 0.03, ['#b8321e'], 0.035);
}

function lahpet(k: Kit) {
  // the lacquer tray with a lid beside it: fermented tea leaves in the middle, crunchy things round it
  k.add(new THREE.CylinderGeometry(1.05, 0.95, 0.18, 32), '#5a1a12', { y: 0.09 }, 'solid', true);
  k.add(new THREE.TorusGeometry(1.0, 0.05, 6, 40), '#e0b030', { y: 0.18, rx: Math.PI / 2 }, 'solid', true);
  k.add(new THREE.CylinderGeometry(0.34, 0.3, 0.12, 24), '#7a1f1a', { y: 0.24 }, 'solid', true);
  k.add(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#4a5a20', { y: 0.3, sy: 0.55 }, 'solid', true);
  scatterBits(k, 8, 0.2, 0.42, ['#5c6e28', '#3f4f18'], 0.06);
  const fill: [string, string][] = [
    ['#d6b07a', 'peanuts'], ['#c98a3a', 'beans'], ['#f0e0b0', 'garlic'], ['#e88a7a', 'shrimp'], ['#e9dcc0', 'sesame'], ['#c84a2a', 'chilli'],
  ];
  fill.forEach(([c, kind], i) => {
    const a = (i / 6) * Math.PI * 2;
    const cx = Math.cos(a) * 0.66, cz = Math.sin(a) * 0.66;
    k.add(new THREE.CylinderGeometry(0.27, 0.23, 0.1, 18), '#9a2a1e', { x: cx, y: 0.2, z: cz }, 'solid', true);
    for (let j = 0; j < 9; j++) {
      const b = k.r(0, Math.PI * 2), r = Math.sqrt(k.rand()) * 0.17;
      const g = kind === 'peanuts' || kind === 'beans' ? new THREE.SphereGeometry(0.055, 6, 4) : new THREE.BoxGeometry(0.06, 0.03, 0.06);
      k.add(g, c, { x: cx + Math.cos(b) * r, y: 0.31 + k.r(0, 0.04), z: cz + Math.sin(b) * r, sx: kind === 'beans' ? 1.4 : 1, ry: k.r(0, 3) }, 'solid', true);
    }
  });
  // a little cup of green tea
  bowl(k, 0.2, 0.22, '#f4f1ea', undefined, 1.05, -0.75);
  disc(k, 0.17, '#a8a050', { x: 1.05, y: 0.19, z: -0.75 });
}

function montloneyaybaw(k: Kit) {
  plate(k, 1.0, '#f7f4ee', '#c9a227');
  leaf(k, 0.85, 0.7, 0.12, '#4f8a3c', 0.3);
  const pos: [number, number][] = [[0, 0], [0.32, 0.1], [-0.3, 0.12], [0.12, -0.3], [-0.16, -0.28], [0.1, 0.36], [-0.12, 0.38]];
  pos.forEach(([x, z], i) => {
    const y = 0.25 + (i ? 0 : 0.12);
    k.add(new THREE.SphereGeometry(0.17, 18, 12), '#f6f2e8', { x, y, z: z, sy: 0.92 }, 'solid', true);
    // shaved coconut on top
    for (let j = 0; j < 5; j++) k.add(new THREE.BoxGeometry(0.07, 0.012, 0.025), '#ffffff', { x: x + k.r(-0.1, 0.1), y: y + 0.15, z: z + k.r(-0.1, 0.1), ry: k.r(0, 3) });
  });
  // one cut open: the melted palm sugar inside
  k.add(new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI), '#f6f2e8', { x: 0.62, y: 0.22, z: -0.2, ry: -0.6 }, 'solid', true);
  k.add(new THREE.CircleGeometry(0.15, 16), '#f6f2e8', { x: 0.62, y: 0.22, z: -0.2, ry: -0.6 + Math.PI }, 'solid', true);
  k.add(new THREE.SphereGeometry(0.07, 10, 8), '#7a4416', { x: 0.62, y: 0.22, z: -0.2, sz: 0.3, ry: -0.6 }, 'solid', true);
  scatterBits(k, 22, 0.75, 0.14, ['#ffffff', '#f4efe2'], 0.05);
}

/* ---------------------------------------------------------------- Singapore */

function chickenrice(k: Kit) {
  k.add(new THREE.CylinderGeometry(1.15, 0.95, 0.1, 36), '#f7f4ee', { y: 0.05, sz: 0.8 }, 'solid', true);
  // rice cooked in chicken stock: a dome, a touch golden
  k.add(new THREE.SphereGeometry(0.48, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#f3e6c2', { x: -0.42, y: 0.1, z: 0.05, sy: 0.8 }, 'solid', true);
  scatterBits(k, 14, 0.4, 0.36, ['#fbf4de'], 0.04, -0.42, 0.05);
  // sliced poached chicken, fanned, with the smooth pale skin on top
  for (let i = 0; i < 6; i++) {
    const x = 0.12 + i * 0.13, z = -0.05 + Math.sin(i * 0.5) * 0.05;
    k.add(new THREE.BoxGeometry(0.12, 0.16, 0.52), '#fbf7ee', { x, y: 0.22, z, rz: -0.35 }, 'solid', true);
    k.add(new THREE.BoxGeometry(0.13, 0.035, 0.53), '#f0d9a2', { x: x - 0.03, y: 0.3, z, rz: -0.35 }, 'solid', true);
  }
  scatterBits(k, 6, 0.3, 0.38, ['#3f8a3a'], 0.06, 0.45, -0.05);
  // cucumber
  for (let i = 0; i < 4; i++) {
    const x = 0.1 + i * 0.18;
    k.add(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), '#cfe3a8', { x, y: 0.13, z: 0.5, rx: 0.2 }, 'solid', true);
    k.add(new THREE.TorusGeometry(0.11, 0.015, 4, 16), '#3f7a2a', { x, y: 0.13, z: 0.5, rx: Math.PI / 2 + 0.2 }, 'solid', true);
  }
  // the three sauces: chilli, ginger, dark soy
  const dips: [number, string][] = [[0, '#d8452a'], [1, '#e8d07a'], [2, '#3a2016']];
  for (const [i, c] of dips) {
    const x = -0.75 + i * 0.36, z = -0.98;
    bowl(k, 0.16, 0.12, '#f7f4ee', undefined, x, z);
    disc(k, 0.13, c, { x, y: 0.1, z });
  }
}

function chillicrab(k: Kit) {
  k.add(new THREE.CylinderGeometry(1.15, 1.0, 0.1, 36), '#f7f4ee', { y: 0.05 }, 'solid', true);
  // a pool of sweet, eggy chilli sauce
  k.add(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 30), '#d9542a', { y: 0.12, sz: 0.9 }, 'solid', true);
  for (let i = 0; i < 12; i++) k.add(new THREE.TorusGeometry(0.06, 0.02, 4, 8, Math.PI * 1.4), '#f2b23a', { x: k.r(-0.7, 0.7), y: 0.17, z: k.r(-0.6, 0.6), rx: Math.PI / 2, rz: k.r(0, 3) });
  // the shell
  k.add(new THREE.SphereGeometry(0.42, 22, 12), '#d0461c', { x: 0.05, y: 0.26, z: -0.05, sx: 1.25, sy: 0.45, sz: 0.95 }, 'solid', true);
  // claws
  for (const s of [-1, 1]) {
    const bx = 0.2 * s, bz = 0.45;
    k.add(new THREE.CapsuleGeometry(0.1, 0.32, 4, 10), '#c9401a', { x: bx + s * 0.1, y: 0.25, z: bz, rx: Math.PI / 2, ry: s * 0.5 }, 'solid', true);
    k.add(new THREE.SphereGeometry(0.17, 16, 10), '#d0461c', { x: bx + s * 0.25, y: 0.28, z: bz + 0.35, sx: 0.8, sz: 1.3, ry: s * 0.4 }, 'solid', true);
    k.add(new THREE.ConeGeometry(0.06, 0.28, 8), '#2a1a14', { x: bx + s * 0.32, y: 0.3, z: bz + 0.6, rx: Math.PI / 2, ry: s * 0.3 }, 'solid', true);
    k.add(new THREE.ConeGeometry(0.05, 0.22, 8), '#2a1a14', { x: bx + s * 0.2, y: 0.3, z: bz + 0.58, rx: Math.PI / 2, ry: s * 0.6 }, 'solid', true);
  }
  // legs
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) k.add(new THREE.CapsuleGeometry(0.045, 0.42, 3, 6), '#c9401a', { x: s * 0.62, y: 0.2, z: -0.35 + i * 0.2, rz: Math.PI / 2 + s * 0.25, ry: s * (0.25 - i * 0.2) }, 'solid', true);
  // fried mantou to mop it all up
  for (let i = 0; i < 3; i++) {
    const x = -0.75 + i * 0.12, z = -0.6 + i * 0.25;
    k.add(new THREE.CapsuleGeometry(0.13, 0.18, 4, 10), '#e8b860', { x, y: 0.26, z, rz: Math.PI / 2, ry: 0.6 }, 'solid', true);
  }
  scatterBits(k, 8, 0.4, 0.34, ['#3f8a3a'], 0.05);
}

/* ---------------------------------------------------------------- Thailand */

function padthai(k: Kit) {
  plate(k, 1.05, '#f7f4ee', '#3d6fb0');
  leaf(k, 0.9, 0.75, 0.12, '#4f8a3c', 0.4);
  strands(k, 22, 0.55, 0.2, '#d9a066', 0.035);
  strands(k, 8, 0.5, 0.26, '#e0b07a', 0.035);
  // egg ribbons, tofu, prawns on top
  for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(0.2, 0.04, 0.07), '#f2c94a', { x: k.r(-0.35, 0.35), y: 0.38, z: k.r(-0.3, 0.3), ry: k.r(0, 3) });
  for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(0.11, 0.09, 0.11), '#e8b05a', { x: k.r(-0.35, 0.35), y: 0.36, z: k.r(-0.3, 0.3), ry: k.r(0, 3) });
  prawn(k, -0.18, 0.42, -0.12, 0.4);
  prawn(k, 0.2, 0.42, 0.02, 2.1);
  prawn(k, -0.02, 0.44, 0.26, 4.0);
  // crushed peanuts and chives
  scatterBits(k, 24, 0.4, 0.42, ['#d6b07a', '#c89a60'], 0.045);
  for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 4), '#3f8a3a', { x: 0.55 + k.r(0, 0.1), y: 0.18, z: -0.1 + i * 0.05, rz: Math.PI / 2, ry: 0.8 });
  // bean sprouts, a lime wedge, chilli flakes on the side
  for (let i = 0; i < 8; i++) k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 4), '#f4f1e4', { x: -0.62 + k.r(-0.08, 0.08), y: 0.18, z: 0.35 + k.r(-0.1, 0.1), rz: Math.PI / 2, ry: k.r(-0.6, 0.6) });
  k.add(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI), '#9cc84a', { x: 0.62, y: 0.2, z: 0.42, rz: Math.PI / 2, ry: -0.6 }, 'solid', true);
}

function tomyum(k: Kit) {
  plate(k, 1.0, '#f4f1ea', '#c9a227');
  const y = bowl(k, 0.85, 0.66, '#f7f4ee', '#c9a227');
  disc(k, 0.77, '#d9622e', { y });
  // chilli oil shimmer
  for (let i = 0; i < 8; i++) disc(k, k.r(0.05, 0.1), '#e8823a', { x: k.r(-0.5, 0.5), y: y + 0.01, z: k.r(-0.5, 0.5) });
  prawn(k, -0.22, y + 0.06, -0.1, 0.3, 1.2);
  prawn(k, 0.25, y + 0.06, 0.12, 2.4, 1.2);
  prawn(k, 0.05, y + 0.06, -0.38, 4.2, 1.1);
  // straw mushrooms, lemongrass, kaffir lime leaves, bird's eye chillies, coriander
  for (let i = 0; i < 5; i++) k.add(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI), '#d8d0c0', { x: k.r(-0.45, 0.45), y: y + 0.02, z: k.r(-0.45, 0.45), rx: -Math.PI / 2, sy: 1.3 }, 'solid', true);
  for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(0.06, 0.04, 0.3), '#d8dca0', { x: k.r(-0.4, 0.4), y: y + 0.03, z: k.r(-0.4, 0.4), ry: k.r(0, 3) });
  for (let i = 0; i < 4; i++) k.add(new THREE.SphereGeometry(0.1, 10, 4), '#3f7a2a', { x: k.r(-0.5, 0.5), y: y + 0.02, z: k.r(-0.5, 0.5), sx: 0.55, sy: 0.12, ry: k.r(0, 3) }, 'solid', true);
  for (let i = 0; i < 3; i++) k.add(new THREE.CapsuleGeometry(0.03, 0.14, 3, 6), '#d8241e', { x: k.r(-0.4, 0.4), y: y + 0.04, z: k.r(-0.4, 0.4), rz: Math.PI / 2, ry: k.r(0, 3) }, 'solid', true);
  scatterBits(k, 10, 0.5, y + 0.05, ['#4f9a3a'], 0.06);
}

const MODELS: Record<string, (k: Kit) => void> = { bratwurst, stollen, brezel, berliner, mohinga, lahpet, montloneyaybaw, chickenrice, chillicrab, padthai, tomyum };


export function foodKit(id: string) {
  const k = new Kit(id.length * 13);
  k.jitter = 0;
  (MODELS[id] ?? berliner)(k);
  return k;
}
