/**
 * Food sculptures, modelled in code. Each sits on a pedestal about 2 units across, smooth-shaded
 * (unlike the faceted city) so it reads as something you would want to eat.
 */
import * as THREE from 'three';
import { Kit } from './kit';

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

const MODELS: Record<string, (k: Kit) => void> = { bratwurst, stollen, brezel, berliner };

export function foodKit(id: string) {
  const k = new Kit(id.length * 13);
  k.jitter = 0;
  (MODELS[id] ?? berliner)(k);
  return k;
}
