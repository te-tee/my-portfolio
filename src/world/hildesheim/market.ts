/**
 * The Christmas market on the Marktplatz: wooden stalls glowing from inside, a tall tree hung with
 * lights, the market fountain under snow, old street lanterns, strings of bulbs across the square
 * and snow falling through all of it.
 */
import * as THREE from 'three';
import type { Builder } from '../core/builder';
import { mbox } from '../core/builder';
import { rng } from '../core/noise';
import { plane } from './houses';

export const STALL_NAMES = ['Glühwein', 'Bratwurst', 'Lebkuchen', 'Kerzen', 'Holzspielzeug', 'Crêpes', 'Gebrannte Mandeln', 'Christbaumschmuck', 'Waffeln', 'Punsch'];
const SIGN_COLORS: [string, string][] = [
  ['#7a1e1e', '#f2d48a'],
  ['#1f3d2b', '#f4e7c4'],
  ['#3a2414', '#f2c36b'],
  ['#f1e6cf', '#7a1e1e'],
];

/** All the stall signs on one canvas, one row each. */
export function signAtlas() {
  const rows = STALL_NAMES.length;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64 * rows;
  const g = c.getContext('2d')!;
  STALL_NAMES.forEach((t, i) => {
    const [bg, fg] = SIGN_COLORS[i % SIGN_COLORS.length];
    const y = i * 64;
    g.fillStyle = bg;
    g.fillRect(0, y, 512, 64);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(6, y + 6, 500, 52);
    g.fillStyle = fg;
    g.font = `bold ${t.length > 14 ? 28 : 34}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, 256, y + 34);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, rows };
}

function signPlane(w: number, h: number, row: number, rows: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / rows);
  return g;
}

export type Bulbs = { pos: THREE.Vector3[]; col: THREE.Color[] };
const WARM = new THREE.Color('#ffc477');

/**
 * A market stall in its own frame, front to +z, centred on x = 0, z = 0: board walls, a lit back
 * shelf of goods, a counter, a snowy roof overhanging the front, a painted sign and a row of bulbs.
 */
export function stall(b: Builder, bulbs: Bulbs, m: THREE.Matrix4, sign: number, rows: number, seed: number) {
  const r = rng(seed);
  const W = 3;
  const D = 2.2;
  const Hw = 2.3;
  const wood = ['#4a2e1c', '#5a3a22', '#3e2616'][seed % 3];
  const saved = b.parent;
  b.parent = m;
  b.put('timber', mbox(W, 0.15, D), 0, 0.075, 0, 0, '#3a2414');
  b.put('timber', mbox(W, Hw, 0.1), 0, Hw / 2, -D / 2 + 0.05, 0, wood);
  for (const sx of [-1, 1]) b.put('timber', mbox(0.1, Hw, D), sx * (W / 2 - 0.05), Hw / 2, 0, 0, wood);
  b.put('stallLit', plane(W - 0.25, 1.7), 0, 1.05, -D / 2 + 0.11);
  b.put('timber', mbox(W - 0.1, 1.0, 0.35), 0, 0.5, D / 2 - 0.2, 0, wood);
  b.put('timber', mbox(W, 0.06, 0.5), 0, 1.02, D / 2 - 0.2, 0, '#8a6038');
  // goods on the counter, catching the light
  for (let k = 0; k < 6; k++) b.put('goods', mbox(0.22, 0.12 + r() * 0.12, 0.2), -1.1 + k * 0.44, 1.12, D / 2 - 0.2, r(), new THREE.Color().setHSL(r(), 0.5, 0.45));
  // roof: two snowy slopes, ridge along x, long overhang at the front
  const pitch = 0.5;
  const run = D / 2 + 0.5;
  const L = run / Math.cos(pitch);
  for (const sz of [-1, 1]) b.put('roof', mbox(W + 0.4, 0.14, L, 0.5), 0, Hw + (run * Math.tan(pitch)) / 2 + 0.05, (sz * run) / 2, 0, '#ffffff', sz * pitch);
  b.put('timber', prismGable(W, D, run * Math.tan(pitch)), 0, Hw, 0, 0, wood);
  // sign board above the opening
  b.put('sign', signPlane(2.3, 0.46, sign, rows), 0, Hw - 0.05, D / 2 + 0.03);
  // star or garland ornament
  b.put('tree', new THREE.TorusGeometry(0.28, 0.07, 6, 16), -1.25, Hw - 0.35, D / 2 + 0.06, 0, '#ffffff');
  b.put('goldOrn', new THREE.SphereGeometry(0.06, 8, 6), -1.25, Hw - 0.63, D / 2 + 0.1, 0, '#ffffff');
  b.parent = saved;
  // bulbs along the front eave
  const eave = new THREE.Vector3();
  for (let k = 0; k <= 9; k++) {
    eave.set(-W / 2 - 0.1 + (k * (W + 0.2)) / 9, Hw - 0.12 - Math.sin((k / 9) * Math.PI) * 0.12, D / 2 + 0.55).applyMatrix4(m);
    bulbs.pos.push(eave.clone());
    bulbs.col.push(WARM);
  }
}

/** The stall's gable ends under the roof (triangles, ridge along x). */
function prismGable(W: number, D: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-D / 2, 0);
  s.lineTo(D / 2, 0);
  s.lineTo(0, h);
  s.lineTo(-D / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.02, bevelEnabled: false });
  g.translate(0, 0, -(W - 0.02) / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** The Christmas tree: tiers of dark fir with snow on them, a gold star, lights spiralling up. */
export function christmasTree(b: Builder, bulbs: Bulbs, x: number, z: number, H = 15) {
  const r = rng(77);
  b.put('timber', new THREE.CylinderGeometry(0.35, 0.45, 2, 10), x, 1, z, 0, '#3a2616');
  // a fence of planks round the foot
  b.put('timber', new THREE.CylinderGeometry(1.6, 1.6, 0.7, 12, 1, true), x, 0.35, z, 0, '#6e4a2a');
  b.put('snow', new THREE.CylinderGeometry(1.55, 1.55, 0.1, 12), x, 0.66, z, 0, '#ffffff');
  const tiers = 10;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const y = 1.6 + t * (H - 3);
    const rad = (1 - t) * 4.3 + 0.45;
    const h = (H - 3) / tiers + 2.4;
    b.put('tree', ragged(rad, h, r), x, y + h / 2, z, r() * 3, '#ffffff');
    // snow lying on the boughs of every other tier
    if (i % 2 === 0) b.put('snow', ragged(rad * 0.7, h * 0.45, r, 0.6), x, y + h * 0.62, z, r() * 3, '#ffffff');
  }
  b.put('goldOrn', new THREE.OctahedronGeometry(0.55), x, H + 0.4, z, 0, '#ffffff');
  const pal = ['#ffc477', '#ffc477', '#ffc477', '#ff5a4a', '#ffd86a', '#ffffff'].map((c) => new THREE.Color(c));
  const turns = 9;
  const n = 260;
  for (let k = 0; k < n; k++) {
    const t = k / n;
    const y = 2.0 + t * (H - 2.4);
    const rad = (1 - (y - 1.6) / (H - 1.6)) * 4.4 + 0.35;
    const a = t * turns * Math.PI * 2 + r() * 0.3;
    bulbs.pos.push(new THREE.Vector3(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad));
    bulbs.col.push(pal[Math.floor(r() * pal.length)]);
  }
}

/** A cone with uneven, drooping bough tips round its rim. */
function ragged(rad: number, h: number, r: () => number, amp = 1) {
  const g = new THREE.ConeGeometry(rad, h, 18, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const py = p.getY(i);
    if (py > h / 2 - 1e-3) continue;
    const k = 1 + (r() - 0.5) * 0.28 * amp;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
    if (py < -h / 2 + 1e-3) p.setY(i, py - r() * 0.35 * amp);
  }
  g.computeVertexNormals();
  return g;
}

/** The market fountain: an octagonal basin frozen over, a column carrying a small gilded figure. */
export function fountain(b: Builder, x: number, z: number) {
  const trim = '#efe3c6';
  // an octagonal stone rim, the basin inside frozen over
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const side = 2 * 3.3 * Math.tan(Math.PI / 8) + 0.02;
    b.put('stone', mbox(side, 0.8, 0.4), x + Math.sin(a) * 3.3, 0.4, z + Math.cos(a) * 3.3, a, '#ffffff');
    b.put('snow', mbox(side - 0.02, 0.1, 0.42), x + Math.sin(a) * 3.3, 0.83, z + Math.cos(a) * 3.3, a, '#ffffff');
  }
  b.put('ice', new THREE.CylinderGeometry(3.15, 3.15, 0.5, 8), x, 0.3, z, Math.PI / 8, '#ffffff');
  b.put('stone', new THREE.CylinderGeometry(0.8, 1.0, 0.9, 8), x, 1.1, z, 0, trim);
  b.put('stone', new THREE.CylinderGeometry(0.3, 0.34, 3.6, 12), x, 3.3, z, 0, '#ffffff');
  b.put('stone', new THREE.CylinderGeometry(0.62, 0.42, 0.45, 8), x, 5.3, z, 0, trim);
  b.put('snow', new THREE.CylinderGeometry(0.6, 0.62, 0.1, 8), x, 5.56, z, 0, '#ffffff');
  // the figure: a knight with a shield, in gilt
  b.put('gold', new THREE.CylinderGeometry(0.22, 0.3, 1.1, 8), x, 6.15, z, 0, '#ffffff');
  b.put('gold', new THREE.SphereGeometry(0.17, 10, 8), x, 6.88, z, 0, '#ffffff');
  b.put('gold', mbox(0.42, 0.6, 0.06), x + 0.2, 6.2, z + 0.25, 0.4, '#ffffff');
  b.put('gold', mbox(0.05, 1.3, 0.05), x - 0.3, 6.4, z + 0.1, 0, '#ffffff', 0, 0.15);
}

/** An old street lantern: iron post, glass head glowing warm, a little snow on its hat. */
export function lantern(b: Builder, x: number, z: number) {
  b.put('iron', new THREE.CylinderGeometry(0.07, 0.12, 3.6, 8), x, 1.8, z, 0, '#ffffff');
  b.put('iron', new THREE.CylinderGeometry(0.22, 0.22, 0.3, 8), x, 0.15, z, 0, '#ffffff');
  b.put('lamp', new THREE.CylinderGeometry(0.26, 0.17, 0.62, 6), x, 3.95, z, 0, '#ffffff');
  b.put('iron', new THREE.ConeGeometry(0.36, 0.3, 6), x, 4.41, z, 0, '#ffffff');
  b.put('snow', new THREE.ConeGeometry(0.3, 0.14, 6), x, 4.55, z, 0, '#ffffff');
}

/** A string of bulbs hung between two points, sagging in the middle. */
export function garland(bulbs: Bulbs, a: THREE.Vector3, c: THREE.Vector3, sag: number, gap: number, wires: number[]) {
  const n = Math.max(2, Math.round(a.distanceTo(c) / gap));
  const p = new THREE.Vector3();
  let prev: THREE.Vector3 | null = null;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    p.lerpVectors(a, c, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    bulbs.pos.push(p.clone());
    bulbs.col.push(WARM);
    if (prev) wires.push(prev.x, prev.y + 0.06, prev.z, p.x, p.y + 0.06, p.z);
    prev = p.clone();
  }
}

/** Every bulb in one draw: small glowing spheres, bright enough to bloom. */
export function bulbMesh(bulbs: Bulbs) {
  const geo = new THREE.SphereGeometry(0.06, 6, 4);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const mesh = new THREE.InstancedMesh(geo, mat, bulbs.pos.length);
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  bulbs.pos.forEach((p, i) => {
    m.makeTranslation(p.x, p.y, p.z);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.copy(bulbs.col[i]).multiplyScalar(3.5));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.name = 'bulbs';
  return mesh;
}

/**
 * Falling snow: flakes in a box that travels with the camera, drifting on a light wind. The flakes
 * wrap around the box in the shader, so there is no per-frame work on the CPU.
 */
export function snowfall(count: number) {
  const box = new THREE.Vector3(60, 28, 60);
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const r = rng(909);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() - 0.5) * box.x;
    pos[i * 3 + 1] = r() * box.y;
    pos[i * 3 + 2] = (r() - 0.5) * box.z;
    seed[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: box }, uScale: { value: 600 } },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform float uScale; varying float vA;
      void main(){
        vec3 p = position;
        float fall = 0.7 + seed * 0.7;
        p.y -= uTime * fall;
        p.x += uTime * 0.35 + sin(uTime * 0.6 + seed * 40.0) * 0.5;
        p.z += cos(uTime * 0.5 + seed * 30.0) * 0.4;
        vec3 base = uCam - vec3(uBox.x * 0.5, 4.0, uBox.z * 0.5);
        p = base + mod(p - base, uBox);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = (0.035 + seed * 0.045) * uScale / max(0.5, -mv.z);
        gl_PointSize = clamp(s, 1.0, 9.0);
        vA = smoothstep(55.0, 8.0, -mv.z) * (0.55 + seed * 0.45);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.15, length(d)) * vA;
        gl_FragColor = vec4(vec3(1.25, 1.3, 1.4), a);
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  pts.name = 'snowfall';
  return { points: pts, mat };
}
