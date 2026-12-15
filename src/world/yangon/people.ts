/**
 * The people of the street, drawn as one crowd: every body part is a single instanced mesh, so
 * eighty people cost about fifteen draw calls. People walk the pavements in longyi, sit at the tea
 * tables on tiny stools, stand behind their stalls, ride bicycles and trishaws, and a few monks walk
 * in single file with their alms bowls. Many wear thanaka on their cheeks; some carry a parasol.
 *
 * Nothing here casts into the shadow map (it is drawn once and kept); each person has a soft blob.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { folk } from './folk';
import { makeFolkCrowd } from './folk-crowd';

export type Pose = 'walk' | 'stand' | 'sit' | 'ride';

export type Person = {
  x: number;
  y: number;
  z: number;
  /** Heading (0 faces -z, as everywhere in this world). */
  yaw: number;
  pose: Pose;
  phase: number;
  /** Walking or pedalling speed, m/s (drives the gait). */
  speed: number;
  female: boolean;
  monk: boolean;
  thanaka: boolean;
  parasol: boolean;
  bag: boolean;
  /** Seated: lifts a cup now and then. */
  drinks: boolean;
  longyi: THREE.Color;
  shirt: THREE.Color;
  skin: THREE.Color;
  sleeves: boolean;
  /** Walkers: the pavement lane and the stretch they pace. */
  lane?: { side: -1 | 1; x: number; z0: number; z1: number; dir: number };
  /** Hidden (a trishaw without a passenger, say). */
  hidden?: boolean;
};

const SKINS = ['#a8754d', '#b98a63', '#8f6243', '#c99a72', '#9c6b48', '#b07c55'];
const MEN_LONGYI = ['#2f4a7a', '#3c5a3a', '#5a3a6a', '#2a3a4a', '#6a4a2a', '#4a5a7a', '#3a2a2a', '#5a6a4a'];
const WOMEN_LONGYI = ['#b3261e', '#d9822b', '#7a2a6a', '#1f6a6a', '#c2185b', '#e0b040', '#5a2a8a', '#2a6a3a'];
const SHIRTS = ['#f4f1ea', '#f4f1ea', '#e9e4d8', '#cfe0ea', '#f2e3c9', '#e8d0d6', '#d9e6cf', '#2a2a2a', '#f4f1ea'];
const BLOUSES = ['#f6f2ea', '#f2d7c9', '#e9d9f0', '#fbe7b0', '#d6ebe8', '#f6f2ea'];
const ROBE = new THREE.Color('#7a1f14');

/** A woven check for men's longyi and a band at the hem for women's, in one tileable greyscale map. */
function longyiTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,0.28)';
  for (let k = 0; k < 128; k += 32) {
    g.fillRect(k, 0, 10, 128);
    g.fillRect(0, k, 128, 10);
  }
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (let k = 16; k < 128; k += 32) {
    g.fillRect(k, 0, 3, 128);
    g.fillRect(0, k, 128, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.5)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function randomPerson(r: () => number, o: Partial<Person> = {}): Person {
  const female = o.female ?? r() < 0.48;
  const monk = o.monk ?? false;
  return {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pose: 'walk',
    phase: r() * 10,
    speed: 1.1 + r() * 0.35,
    female,
    monk,
    thanaka: !monk && r() < (female ? 0.7 : 0.15),
    parasol: !monk && female && r() < 0.3,
    bag: !monk && !female && r() < 0.35,
    drinks: r() < 0.7,
    longyi: monk ? ROBE.clone() : new THREE.Color((female ? WOMEN_LONGYI : MEN_LONGYI)[Math.floor(r() * 8)]),
    shirt: monk ? ROBE.clone().multiplyScalar(1.1) : new THREE.Color((female ? BLOUSES : SHIRTS)[Math.floor(r() * (female ? BLOUSES.length : SHIRTS.length))]),
    skin: new THREE.Color(SKINS[Math.floor(r() * SKINS.length)]),
    sleeves: r() < 0.5,
    ...o,
  };
}

type Part = { mesh: THREE.InstancedMesh; n: number; cap: number };

export function makeCrowd(capacity: number) {
  // the realistic people, when their pack has loaded; the simple figures below otherwise
  const F = folk();
  if (F) return makeFolkCrowd(F, capacity);
  const group = new THREE.Group();
  group.name = 'crowd';
  const std = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const lt = longyiTexture();
  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, pick?: string): Part => {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color());
    if (pick) mesh.userData.pick = pick;
    group.add(mesh);
    return { mesh, n: 0, cap: count };
  };
  const N = capacity;
  const longyiGeo = new THREE.CylinderGeometry(0.155, 0.19, 0.78, 14);
  const P = {
    longyi: part(longyiGeo, std({ map: lt, roughness: 0.9 }), N * 2, 'info:longyi'),
    lap: part(new THREE.BoxGeometry(0.34, 0.15, 0.44), std({ map: lt, roughness: 0.9 }), N, 'info:longyi'),
    foot: part(new THREE.BoxGeometry(0.09, 0.05, 0.22), std({ roughness: 0.7 }), N * 2),
    shin: part(new THREE.CapsuleGeometry(0.048, 0.36, 3, 8), std({ roughness: 0.6 }), N * 2),
    torso: part(new THREE.CapsuleGeometry(0.155, 0.3, 4, 12).scale(1.12, 1, 0.72), std(), N, 'info:longyi'),
    arm: part(new THREE.CapsuleGeometry(0.045, 0.42, 3, 8).translate(0, -0.27, 0), std(), N * 2),
    head: part(new THREE.SphereGeometry(0.105, 14, 12).scale(0.92, 1.05, 1), std({ roughness: 0.6 }), N),
    eye: part(new THREE.SphereGeometry(0.012, 6, 4).scale(1.3, 0.8, 0.6), std({ roughness: 0.3 }), N * 2),
    hair: part(new THREE.SphereGeometry(0.113, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), std({ roughness: 0.5 }), N),
    bun: part(new THREE.SphereGeometry(0.06, 10, 8), std({ roughness: 0.5 }), N),
    thanaka: part(
      mergeGeometries([new THREE.CircleGeometry(0.032, 10).translate(0.052, -0.02, -0.093).rotateY(-0.5), new THREE.CircleGeometry(0.032, 10).translate(-0.052, -0.02, -0.093).rotateY(0.5)])!,
      std({ color: '#f1dca0', roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }),
      N,
      'info:thanaka',
    ),
    drape: part(new THREE.CapsuleGeometry(0.06, 0.5, 3, 8).scale(1.6, 1, 0.5), std({ roughness: 0.9 }), N, 'info:monks'),
    bowl: part(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), std({ color: '#151210', roughness: 0.3, metalness: 0.1 }), N, 'info:monks'),
    parasol: part(
      mergeGeometries([new THREE.ConeGeometry(0.55, 0.28, 12, 1, true).translate(0, 0.95, 0), new THREE.CylinderGeometry(0.01, 0.01, 1.0, 5).translate(0, 0.45, 0)])!,
      std({ roughness: 0.8, side: THREE.DoubleSide }),
      N,
    ),
    bag: part(new THREE.BoxGeometry(0.24, 0.28, 0.06), std({ map: lt, roughness: 0.9 }), N),
    cup: part(new THREE.CylinderGeometry(0.035, 0.028, 0.07, 8), std({ color: '#f5f2ec', roughness: 0.3 }), N, 'info:tea'),
    blob: part(new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: '#ffffff' }), N),
  };
  P.blob.mesh.renderOrder = 1;
  P.blob.mesh.receiveShadow = false;
  // monks' robes and bowls are clickable as monks, not as longyi
  const monkTorso = part(new THREE.CapsuleGeometry(0.155, 0.3, 4, 12).scale(1.12, 1, 0.72), std({ roughness: 0.9 }), N, 'info:monks');
  const monkLongyi = part(longyiGeo, std({ roughness: 0.9 }), N, 'info:monks');

  const people: Person[] = [];
  const UP = new THREE.Vector3(0, 1, 0);
  const M = new THREE.Matrix4();
  const L = new THREE.Matrix4();
  const T = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const black = new THREE.Color('#14110f');
  const slipper = new THREE.Color('#5a3a26');
  const tmp = new THREE.Color();

  const put = (p: Part, color: THREE.Color, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    if (p.n >= p.cap) return;
    e.set(rx, ry, rz, 'YXZ');
    q.setFromEuler(e);
    L.compose(v.set(x, y, z), q, s.set(sx, sy, sz));
    T.multiplyMatrices(M, L);
    p.mesh.setMatrixAt(p.n, T);
    p.mesh.setColorAt(p.n, color);
    p.n++;
  };

  const all = [...Object.values(P), monkTorso, monkLongyi];
  function draw(t: number) {
    for (const p of all) p.n = 0;
    for (const h of people) {
      if (h.hidden) continue;
      q.setFromAxisAngle(UP, h.yaw);
      M.compose(v.set(h.x, h.y, h.z), q, s.set(1, 1, 1));
      const ph = h.phase;
      const walking = h.pose === 'walk';
      const amt = walking ? Math.min(1, h.speed / 1.3) : 0;
      const sw = Math.sin(ph) * amt;
      const bob = walking ? Math.abs(Math.cos(ph)) * 0.025 * amt : 0;
      // how far the upper body sits below standing height
      const low = h.pose === 'sit' ? -0.6 : h.pose === 'ride' ? -0.08 : 0;
      const up = low + bob;
      const robe = h.monk;
      const ly = robe ? monkLongyi : P.longyi;
      if (h.pose === 'walk' || h.pose === 'stand') {
        put(ly, h.longyi, 0, 0.51 + bob * 0.5, 0, Math.sin(ph * 2) * 0.03 * amt, 0, Math.sin(ph) * 0.02 * amt);
        for (const sx of [-1, 1]) {
          const f = sx * sw;
          put(P.foot, slipper, sx * 0.075, 0.025 + Math.max(0, f) * 0.04, -0.05 - f * 0.16);
        }
      } else if (h.pose === 'sit') {
        put(P.lap, robe ? ROBE : h.longyi, 0, 0.36, -0.16);
        put(ly, h.longyi, 0, 0.19, -0.36, 0, 0, 0, 0.95, 0.47, 0.7);
        for (const sx of [-1, 1]) put(P.foot, slipper, sx * 0.08, 0.025, -0.42);
      } else {
        // riding: the longyi tucked up to the knee, shins pedalling
        put(P.lap, h.longyi, 0, 0.86, -0.12, 0.25);
        for (const sx of [-1, 1]) {
          const a = h.phase + (sx > 0 ? 0 : Math.PI);
          const ky = 0.72 + Math.sin(a) * 0.1;
          const kz = -0.34 + Math.cos(a) * 0.05;
          put(P.shin, h.skin, sx * 0.1, ky - 0.2, kz, 0.15 + Math.cos(a) * 0.25);
          put(P.foot, slipper, sx * 0.1, 0.3 + Math.sin(a) * 0.15, kz - 0.06 + Math.cos(a) * 0.12);
        }
      }
      // torso, arms, head
      put(robe ? monkTorso : P.torso, h.shirt, 0, 1.2 + up, 0, h.pose === 'ride' ? -0.25 : 0);
      for (const sx of [-1, 1]) {
        let rx = -sx * sw * 0.4;
        let rz = sx * 0.08;
        if (h.pose === 'sit') {
          // hands resting on the knees; now and then, the right hand brings the cup up
          rx = -0.42;
          rz = sx * 0.12;
          if (sx > 0 && h.drinks) {
            const c = Math.max(0, Math.sin(t * 0.35 + ph));
            rx = -0.42 - Math.pow(c, 6) * 1.5;
          }
        } else if (h.pose === 'ride') rx = -1.15;
        else if (h.monk) rx = -0.75;
        else if (h.pose === 'stand') rx = Math.sin(t * 0.7 + ph + sx) * 0.08;
        if (h.parasol && sx > 0 && walking) {
          rx = -0.9;
          rz = 0.15;
        }
        const armCol = robe ? h.skin : sx < 0 && !h.sleeves ? h.skin : h.sleeves ? h.shirt : h.skin;
        put(P.arm, armCol, sx * 0.21, 1.42 + up, 0, rx, 0, rz);
      }
      if (robe) {
        put(P.drape, ROBE, 0.04, 1.25 + up, -0.02, 0, 0, 0.62);
        put(P.bowl, black, 0, 1.08 + up, -0.27);
      }
      const nod = h.pose === 'sit' ? Math.sin(t * 0.8 + ph) * 0.06 : 0;
      put(P.head, h.skin, 0, 1.62 + up, 0, nod);
      for (const ex of [-0.034, 0.034]) put(P.eye, black, ex, 1.632 + up - nod * 0.1, -0.097, nod);
      if (!h.monk) put(P.hair, black, 0, 1.635 + up, 0.012, nod);
      if (h.female && !h.monk) put(P.bun, black, 0, 1.64 + up, 0.11);
      if (h.thanaka) put(P.thanaka, tmp.set('#ffffff'), 0, 1.62 + up, 0, nod);
      if (h.parasol && walking) put(P.parasol, tmp.copy(h.longyi).lerp(new THREE.Color('#ffffff'), 0.35), 0.18, 1.32 + up, -0.22);
      if (h.bag && walking) put(P.bag, tmp.copy(h.longyi).offsetHSL(0.3, 0, 0.1), -0.2, 0.92 + up, 0.03, 0, 0, 0.05);
      if (h.pose === 'sit' && h.drinks) {
        const c = Math.pow(Math.max(0, Math.sin(t * 0.35 + ph)), 6);
        put(P.cup, tmp.set('#ffffff'), 0.2, 0.56 + c * 0.45, -0.42 - c * 0.08);
      }
      M.compose(v.set(h.x, 0, h.z), q.identity(), s.set(1, 1, 1));
      put(P.blob, tmp.set('#ffffff'), 0, h.y + 0.012, 0);
    }
    for (const p of all) {
      p.mesh.count = p.n;
      p.mesh.instanceMatrix.needsUpdate = true;
      if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
      // the crowd moves, so clicks must test where people are now
      p.mesh.boundingSphere = null;
    }
  }

  return {
    group,
    people,
    draw,
    /** Every mesh someone can click (people in longyi, thanaka, monks, cups). */
    pickables: [P.longyi.mesh, P.torso.mesh, P.lap.mesh, P.thanaka.mesh, P.drape.mesh, P.bowl.mesh, P.cup.mesh, monkTorso.mesh, monkLongyi.mesh],
    dispose() {
      lt.dispose();
    },
  };
}

/** Lay out the walkers: two lanes on each pavement, pacing stretches near the start of the street. */
export function pavementWalkers(r: () => number, opts: { hr: number; curb: number; crossZ0: number; crossZ1: number; teaSpots: [number, number][] }) {
  const out: Person[] = [];
  const stretches: [number, number][] = [
    [44, -40],
    [30, -95],
    [-20, -150],
    [10, -230],
  ];
  for (let i = 0; i < 34; i++) {
    const side = (i % 2 ? 1 : -1) as -1 | 1;
    const [z0, z1] = stretches[i % stretches.length];
    const inner = r() < 0.5;
    const p = randomPerson(r);
    p.lane = { side, x: inner ? opts.hr + 1.0 : opts.hr + 2.35, z0, z1, dir: r() < 0.5 ? 1 : -1 };
    p.z = z1 + r() * (z0 - z1);
    out.push(p);
  }
  // three monks in single file
  for (let k = 0; k < 3; k++) {
    const p = randomPerson(r, { monk: true, female: false, speed: 0.95 });
    p.lane = { side: 1, x: opts.hr + 1.0, z0: 40, z1: -120, dir: -1 };
    p.z = 6 - k * 1.3;
    p.phase = k * 1.7;
    out.push(p);
  }
  return out;
}

/**
 * Move walkers along their lanes. The tea shops fill the pavement, so walkers pass them in the gutter,
 * as people do. They also step round the visitor (and wait a moment when there is no room), so nobody
 * walks through you at eye level.
 */
export function stepWalkers(
  list: Person[],
  dt: number,
  opts: { hr: number; curb: number; crossZ0: number; crossZ1: number; teaSpots: [number, number][]; front?: number },
  visitor?: { x: number; z: number },
) {
  const outer = (opts.front ?? opts.hr + 3.6) - 0.45;
  for (const p of list) {
    const l = p.lane;
    if (!l) continue;
    // is the visitor in the way, on this pavement, just ahead?
    let dodge: number | null = null;
    let wait = false;
    if (visitor && dt > 0) {
      const ahead = (visitor.z - p.z) * l.dir;
      if (ahead > -0.8 && ahead < 3 && Math.abs(visitor.x - p.x) < 1.3) {
        const lo = opts.hr + 0.35;
        const vx = visitor.x * l.side;
        const left = vx - 1.05;
        const right = vx + 1.05;
        // pass on whichever side has room, the nearer one first
        const fits = (x: number) => x >= lo && x <= outer;
        const near = Math.abs(left - p.x * l.side) < Math.abs(right - p.x * l.side) ? [left, right] : [right, left];
        const pick = near.find(fits);
        if (pick !== undefined) dodge = pick * l.side;
        else wait = ahead > 0.6;
      }
    }
    if (!wait) p.z += l.dir * p.speed * dt;
    if (dt > 0) p.pose = wait ? 'stand' : 'walk';
    if (p.z < l.z1) l.dir = 1;
    if (p.z > l.z0) l.dir = -1;
    let lx = l.x;
    let road = false;
    for (const [tx, tz] of opts.teaSpots) {
      if (Math.sign(tx) === l.side && p.z < tz + 4 && p.z > tz - 7.8) {
        lx = opts.hr - 0.3;
        road = true;
      }
    }
    const want = dodge ?? l.side * lx;
    p.x += (want - p.x) * (1 - Math.exp(-dt * (dodge !== null ? 5 : 3)));
    if (Math.abs(p.x - want) > 3 || dt === 0) p.x = want;
    const onCross = p.z < opts.crossZ0 && p.z > opts.crossZ1;
    const gy = onCross || road ? 0 : opts.curb;
    p.y += (gy - p.y) * (1 - Math.exp(-dt * 8));
    if (dt === 0) p.y = gy;
    p.yaw = l.dir < 0 ? 0 : Math.PI;
    p.phase += dt * (2.2 + p.speed * 1.9);
  }
}
