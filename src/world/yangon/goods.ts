/**
 * What is for sale on the pavement: a mohinga cart with its steaming pot, snack trays of samosas and
 * fritters, fruit baskets, a rack of longyi, laphet, a betel-quid stand, jasmine and flowers for the
 * pagoda; and on the tea-shop tables, cups of tea, green tea in the thermos, plates of snacks.
 *
 * Every kind of thing is its own group with `userData.pick = 'info:<topic>'`, so a click on it opens
 * the card that explains it.
 */
import * as THREE from 'three';
import { Builder, mbox } from '../core/builder';
import { rng } from '../core/noise';
import { randomPerson, type Person } from './people';

export type Shopfront = { side: -1 | 1; z0: number; z1: number; home: boolean; shop: boolean };
export type TeaTable = { x: number; z: number; ry: number; stools: [number, number][] };

type Kind = 'mohinga' | 'snacks' | 'fruit' | 'longyi' | 'laphet' | 'betel' | 'flowers';

export function makeGoods(opts: {
  front: number;
  curb: number;
  shopfronts: Shopfront[];
  teaSpots: [number, number][];
  teaTables: TeaTable[];
  avoid: { x: number; z: number; r: number }[];
}) {
  const r = rng(733);
  const root = new THREE.Group();
  root.name = 'goods';
  const { front, curb } = opts;

  const mats = {
    food: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    glossy: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9, envMapIntensity: 1.3 }),
    wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    plastic: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }),
    cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
    china: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, envMapIntensity: 1.1 }),
    glass: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.35, envMapIntensity: 1.4, depthWrite: false }),
  };
  const builders = new Map<string, Builder>();
  const B = (topic: string) => {
    let b = builders.get(topic);
    if (!b) {
      b = new Builder();
      for (const [k, m] of Object.entries(mats)) b.material(k, m);
      builders.set(topic, b);
    }
    return b;
  };

  // --- small shapes
  const bowl = (rad: number, h: number) => new THREE.CylinderGeometry(rad, rad * 0.6, h, 14, 1, true);
  const disc = (rad: number, h: number, seg = 14) => new THREE.CylinderGeometry(rad, rad, h, seg);
  const tri = (s: number) => {
    // a samosa: a squat triangle with thickness
    const g = new THREE.CylinderGeometry(s, s, s * 0.45, 3);
    g.rotateX(Math.PI / 2);
    g.scale(1, 1, 1);
    return g;
  };
  const blobGeo = (rad: number) => new THREE.SphereGeometry(rad, 9, 7);

  /** Put geometry into topic `t` at a point in the display's local frame. */
  let frame = new THREE.Matrix4();
  const put = (t: string, key: keyof typeof mats, geo: THREE.BufferGeometry, x: number, y: number, z: number, color: THREE.ColorRepresentation, ry = 0, rx = 0, rz = 0) => {
    const b = B(t);
    b.parent = frame;
    b.put(key, geo, x, y, z, ry, color, rx, rz);
  };
  const jitter = (c: string, amt = 0.12) => new THREE.Color(c).offsetHSL((r() - 0.5) * amt * 0.2, 0, (r() - 0.5) * amt);

  const stool = (t: string, x: number, z: number) => {
    const col = ['#d32f2f', '#1976d2', '#388e3c', '#f9a825'][Math.floor(r() * 4)];
    put(t, 'plastic', disc(0.15, 0.035, 10), x, 0.25, z, col);
    put(t, 'plastic', new THREE.CylinderGeometry(0.13, 0.17, 0.23, 10, 1, true), x, 0.12, z, col);
  };
  const lowTable = (t: string, w: number, d: number, h: number, col = '#8a6a4a') => {
    put(t, 'wood', mbox(w, 0.04, d), 0, h, 0, col);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(t, 'wood', mbox(0.04, h, 0.04), sx * (w / 2 - 0.05), h / 2, sz * (d / 2 - 0.05), col);
  };

  const steamSpots: THREE.Vector3[] = [];

  // --- the displays, in the frame of one shopfront: local +z points at the road, x along the kerb
  const display: Record<Kind, () => void> = {
    mohinga: () => {
      const t = 'info:mohinga';
      // a wooden cart on two wheels, a big aluminium pot, a stack of bowls, the garnish
      put(t, 'wood', mbox(1.3, 0.5, 0.62), 0, 0.55, 0, '#6a4a30');
      put(t, 'wood', mbox(1.36, 0.05, 0.68), 0, 0.82, 0, '#8a6a48');
      for (const sx of [-1, 1]) {
        const w = new THREE.TorusGeometry(0.26, 0.03, 6, 16).rotateY(Math.PI / 2);
        put(t, 'metal', w, sx * 0.7, 0.27, 0, '#333333');
      }
      put(t, 'metal', disc(0.27, 0.42, 18), -0.28, 1.06, 0, '#c9ccd0');
      put(t, 'metal', disc(0.29, 0.03, 18), -0.28, 1.27, 0, '#d8dbe0');
      put(t, 'food', disc(0.26, 0.01, 18), -0.28, 1.25, 0, '#c9782a');
      steamSpots.push(new THREE.Vector3(-0.28, 1.3, 0).applyMatrix4(frame));
      // charcoal under the pot
      put(t, 'metal', disc(0.2, 0.12, 12), -0.28, 0.9, 0, '#2a2522');
      for (let k = 0; k < 6; k++) put(t, 'china', bowl(0.08, 0.06), 0.25, 0.88 + k * 0.035, -0.1, '#f2efe6');
      // bowls served: noodles and broth, a boiled egg, fish cake, crisp fritters
      for (const [x, z] of [
        [0.48, 0.12],
        [0.22, 0.16],
      ]) {
        put(t, 'china', bowl(0.08, 0.06), x, 0.88, z, '#f2efe6');
        put(t, 'food', disc(0.075, 0.01, 12), x, 0.905, z, '#c77a33');
        put(t, 'food', blobGeo(0.025), x + 0.02, 0.915, z, '#f4e9c0');
        put(t, 'food', mbox(0.05, 0.012, 0.03), x - 0.03, 0.915, z + 0.02, '#b8862e');
      }
      put(t, 'plastic', mbox(0.3, 0.05, 0.2), 0.55, 0.87, -0.15, '#2e7d32');
      for (let k = 0; k < 8; k++) put(t, 'food', blobGeo(0.018), 0.45 + r() * 0.2, 0.9, -0.2 + r() * 0.1, '#7cb342');
    },
    snacks: () => {
      lowTable('info:samosa', 1.4, 0.65, 0.72, '#7a5a3c');
      // samosas piled on a tray
      put('info:samosa', 'metal', disc(0.28, 0.03, 18), -0.33, 0.755, 0, '#c9ccd0');
      for (let k = 0; k < 16; k++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 0.2;
        put('info:samosa', 'food', tri(0.06), -0.33 + Math.cos(a) * d, 0.8 + (0.2 - d) * 0.25, Math.sin(a) * d, jitter('#c98a35'), r() * 6, (r() - 0.5) * 0.5, r() * 6);
      }
      // a-kyaw: split-pea fritters, gourd fritters, a wok of hot oil on the stove
      put('info:akyaw', 'metal', disc(0.28, 0.03, 18), 0.33, 0.755, 0, '#c9ccd0');
      for (let k = 0; k < 14; k++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 0.2;
        const col = r() < 0.5 ? '#b56a24' : '#d79a3a';
        put('info:akyaw', 'food', disc(0.05 + r() * 0.02, 0.02, 9), 0.33 + Math.cos(a) * d, 0.78 + (0.2 - d) * 0.15, Math.sin(a) * d, jitter(col), r() * 6, (r() - 0.5) * 0.6);
      }
      put('info:akyaw', 'metal', disc(0.18, 0.3, 10), 0.98, 0.15 + 0.15, 0.05, '#3a3532');
      put('info:akyaw', 'metal', new THREE.SphereGeometry(0.26, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0.98, 0.58, 0.05, '#2a2624');
      put('info:akyaw', 'glossy', disc(0.24, 0.01, 16), 0.98, 0.5, 0.05, '#c9922a');
    },
    fruit: () => {
      const t = 'info:fruit';
      put(t, 'wood', mbox(1.5, 0.3, 0.7), 0, 0.15, 0, '#7a6048');
      const basket = (x: number, z: number, col: string, n: number, size: number, sx = 1, sy = 1) => {
        put(t, 'wood', new THREE.CylinderGeometry(0.28, 0.22, 0.18, 14, 1, true), x, 0.39, z, '#a07a48');
        put(t, 'wood', disc(0.22, 0.02, 14), x, 0.31, z, '#a07a48');
        for (let k = 0; k < n; k++) {
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r()) * 0.2;
          const g = blobGeo(size).scale(sx, sy, 1);
          put(t, 'glossy', g, x + Math.cos(a) * d, 0.48 + (0.2 - d) * 0.35, z + Math.sin(a) * d, jitter(col, 0.18), r() * 6);
        }
      };
      basket(-0.45, 0, '#f2b51f', 14, 0.055, 1.35, 1); // mangoes
      basket(0.05, 0.05, '#e9832a', 16, 0.045); // oranges
      basket(0.5, -0.02, '#86a83a', 18, 0.035); // limes
      // bananas: hands of curved fingers hanging on a hook
      put(t, 'wood', mbox(0.04, 1.4, 0.04), 0.72, 0.7, -0.3, '#5a4030');
      for (let k = 0; k < 9; k++) {
        const g = new THREE.CapsuleGeometry(0.022, 0.15, 3, 6).rotateZ(0.5);
        put(t, 'glossy', g, 0.66 + (k % 3) * 0.035, 1.2 - Math.floor(k / 3) * 0.08, -0.25 + (r() - 0.5) * 0.05, jitter('#d7c23a'), (k % 3) * 0.4);
      }
    },
    longyi: () => {
      const t = 'info:longyi';
      // a rail on two posts, cloths hanging folded over it, a table of folded ones
      for (const sx of [-1, 1]) put(t, 'metal', mbox(0.035, 1.75, 0.035), sx * 0.7, 0.875, -0.15, '#3a3a3a');
      put(t, 'metal', new THREE.CylinderGeometry(0.015, 0.015, 1.45, 6).rotateZ(Math.PI / 2), 0, 1.72, -0.15, '#3a3a3a');
      const cols = ['#2f4a7a', '#3c5a3a', '#5a3a6a', '#b3261e', '#d9822b', '#1f6a6a', '#c2185b', '#e0b040', '#2a3a4a', '#6a4a2a'];
      for (let k = 0; k < 7; k++) {
        const x = -0.58 + k * 0.19;
        const g = new THREE.PlaneGeometry(0.17, 1.0, 1, 4);
        put(t, 'cloth', g, x, 1.2, -0.15 + (k % 2) * 0.012, cols[Math.floor(r() * cols.length)], (r() - 0.5) * 0.2);
      }
      lowTable(t, 1.1, 0.45, 0.55, '#6a5040');
      for (let k = 0; k < 9; k++) {
        const col = cols[Math.floor(r() * cols.length)];
        put(t, 'cloth', mbox(0.28, 0.035, 0.2), -0.36 + (k % 3) * 0.36, 0.59 + Math.floor(k / 3) * 0.036, 0.08, col, (r() - 0.5) * 0.12);
      }
    },
    laphet: () => {
      const t = 'info:laphet';
      lowTable(t, 1.2, 0.6, 0.68, '#7a5a3c');
      // the fermented leaves heaped on a tray, the crunchy bits in their own bowls
      put(t, 'metal', disc(0.3, 0.03, 18), -0.25, 0.715, 0, '#c9ccd0');
      put(t, 'food', new THREE.SphereGeometry(0.24, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1), -0.25, 0.725, 0, '#4a5a22');
      const bits = ['#d9b25a', '#c48a3a', '#efe0b0', '#8a4a2a', '#d65a2a'];
      for (let k = 0; k < 5; k++) {
        const x = 0.15 + (k % 3) * 0.16;
        const z = k < 3 ? -0.12 : 0.12;
        put(t, 'china', bowl(0.07, 0.05), x, 0.73, z, '#f2efe6');
        put(t, 'food', disc(0.065, 0.012, 10), x, 0.745, z, bits[k]);
      }
      // packets, sealed
      for (let k = 0; k < 6; k++) put(t, 'glossy', mbox(0.12, 0.02, 0.18), -0.45 + k * 0.17, 0.705, 0.24, jitter(k % 2 ? '#2e6b2e' : '#c62828'), (r() - 0.5) * 0.3);
    },
    betel: () => {
      const t = 'info:betel';
      // a glass-topped box on legs; leaves, little tins of lime paste and areca nut, a cloth
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(t, 'wood', mbox(0.035, 0.7, 0.035), sx * 0.38, 0.35, sz * 0.22, '#5a4030');
      put(t, 'wood', mbox(0.8, 0.22, 0.5), 0, 0.81, 0, '#7a5a3c');
      put(t, 'glass', mbox(0.78, 0.005, 0.48), 0, 0.93, 0, '#ffffff');
      for (let k = 0; k < 12; k++) {
        const g = new THREE.CircleGeometry(0.06, 10).scale(1, 1.4, 1).rotateX(-Math.PI / 2);
        put(t, 'leaf', g, -0.2 + (r() - 0.5) * 0.12, 0.945 + k * 0.003, (r() - 0.5) * 0.1, jitter('#3f7a2a'), r() * 6);
      }
      for (let k = 0; k < 4; k++) put(t, 'metal', disc(0.035, 0.04, 10), 0.08 + k * 0.08, 0.96, -0.1, k % 2 ? '#d8d0c0' : '#b9a27a');
      for (let k = 0; k < 10; k++) put(t, 'food', blobGeo(0.014), 0.12 + (r() - 0.5) * 0.15, 0.95, 0.1 + (r() - 0.5) * 0.06, '#8a5a2a');
      put(t, 'cloth', mbox(0.25, 0.01, 0.2), 0.28, 0.945, 0.1, '#e9e2d2');
    },
    flowers: () => {
      const t = 'info:flowers';
      // buckets of flowers, strings of jasmine hung on a bar
      for (let k = 0; k < 4; k++) {
        const x = -0.55 + k * 0.36;
        put(t, 'plastic', new THREE.CylinderGeometry(0.15, 0.12, 0.32, 12), x, 0.16, 0.05, ['#1976d2', '#388e3c', '#c62828', '#455a64'][k]);
        const col = ['#f4a321', '#f2f2ea', '#e2483a', '#f4d03f'][k];
        for (let j = 0; j < 9; j++) {
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r()) * 0.12;
          put(t, 'leaf', mbox(0.008, 0.45, 0.008), x + Math.cos(a) * d * 0.5, 0.45, 0.05 + Math.sin(a) * d * 0.5, '#3a6a2a', 0, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4);
          put(t, 'food', blobGeo(0.04), x + Math.cos(a) * d, 0.66 + r() * 0.08, 0.05 + Math.sin(a) * d, jitter(col));
        }
      }
      put(t, 'wood', mbox(0.04, 1.5, 0.04), -0.75, 0.75, -0.2, '#5a4030');
      put(t, 'wood', mbox(0.04, 1.5, 0.04), 0.75, 0.75, -0.2, '#5a4030');
      put(t, 'wood', mbox(1.54, 0.04, 0.04), 0, 1.5, -0.2, '#5a4030');
      for (let k = 0; k < 8; k++) {
        const x = -0.6 + k * 0.17;
        for (let j = 0; j < 9; j++) put(t, 'food', blobGeo(0.018), x + Math.sin(j * 0.8) * 0.01, 1.45 - j * 0.045, -0.2, '#fbfaf2');
      }
    },
  };

  // --- choose spots along the shopfronts: never at the home door, a tea shop or a tree
  const free = (side: number, z: number) => {
    for (const [tx, tz] of opts.teaSpots) if (Math.sign(tx) === side && z < tz + 2 && z > tz - 7.5) return false;
    for (const a of opts.avoid) if (Math.abs(a.x - side * front) < 3 && Math.abs(a.z - z) < a.r) return false;
    return true;
  };
  // the mohinga cart first, by the start, so the visitor meets it straight away
  const order: Kind[] = ['mohinga', 'snacks', 'fruit', 'longyi', 'flowers', 'laphet', 'betel', 'snacks', 'mohinga', 'fruit', 'longyi', 'betel', 'flowers', 'laphet', 'snacks', 'fruit'];
  const sorted = opts.shopfronts.filter((s) => !s.home && s.z0 - s.z1 > 4.5).sort((a, b) => b.z0 - a.z0);
  let k = 0;
  const vendors: Person[] = [];
  /** Where the visitor can't walk: the stalls and their sellers. */
  const blockers: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const at = (side: -1 | 1, z: number, kind: Kind) => {
    const x = side * (front - 0.45);
    frame = new THREE.Matrix4().compose(new THREE.Vector3(x, curb, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-side * Math.PI) / 2), new THREE.Vector3(1, 1, 1));
    display[kind]();
    // the seller, on a stool beside the goods, watching the street
    stool('props', -1.05, 0.02);
    const p = randomPerson(r, { pose: 'sit', parasol: false, bag: false, drinks: r() < 0.3 });
    const v = new THREE.Vector3(-1.05, 0, 0.02).applyMatrix4(frame);
    p.x = v.x;
    p.z = v.z;
    p.y = curb - 0.04;
    p.yaw = (side * Math.PI) / 2;
    vendors.push(p);
    const xs = [x - 0.4, x + 0.4];
    blockers.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(z - 0.8, v.z - 0.3), z1: Math.max(z + 0.8, v.z + 0.3) });
  };
  for (const s of sorted) {
    if (k >= order.length) break;
    const z = (s.z0 + s.z1) / 2 + 0.6;
    // start just ahead of where the visitor arrives, so the cart is the first thing they meet
    if (z > 17) continue;
    if (!free(s.side, z) || !free(s.side, z - 1.2)) continue;
    // not every shop puts something out
    if (k > 0 && r() < 0.3) continue;
    at(s.side, z, order[k++]);
  }

  // --- the tea tables: cups, green tea, plates of snacks, a bowl of mohinga or laphet
  frame = new THREE.Matrix4();
  for (const tt of opts.teaTables) {
    frame = new THREE.Matrix4().compose(new THREE.Vector3(tt.x, curb + 0.44, tt.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tt.ry), new THREE.Vector3(1, 1, 1));
    // the thermos of free green tea and its little cups
    put('info:greentea', 'plastic', disc(0.06, 0.22, 10), 0, 0.11, 0, '#c62828');
    put('info:greentea', 'plastic', disc(0.035, 0.03, 10), 0, 0.235, 0, '#e8e3d8');
    for (const [x, z] of [
      [0.1, 0.12],
      [-0.1, 0.12],
    ])
      put('info:greentea', 'china', new THREE.CylinderGeometry(0.025, 0.02, 0.045, 10), x, 0.025, z, '#f4f1ea');
    // milk tea, in cups on saucers
    for (const [x, z] of [
      [-0.22, -0.14],
      [0.22, 0.14],
    ]) {
      put('info:tea', 'china', disc(0.055, 0.008, 12), x, 0.006, z, '#f4f1ea');
      put('info:tea', 'china', new THREE.CylinderGeometry(0.035, 0.028, 0.06, 12, 1, true), x, 0.04, z, '#f4f1ea');
      put('info:tea', 'food', disc(0.033, 0.004, 12), x, 0.066, z, '#c49a6a');
    }
    const pick = r();
    if (pick < 0.4) {
      put('info:samosa', 'china', disc(0.09, 0.01, 14), 0.18, 0.006, -0.12, '#f4f1ea');
      for (let k2 = 0; k2 < 3; k2++) put('info:samosa', 'food', tri(0.05), 0.16 + k2 * 0.03, 0.03, -0.12 + (k2 % 2) * 0.03, jitter('#c98a35'), r() * 6);
    } else if (pick < 0.7) {
      put('info:mohinga', 'china', bowl(0.08, 0.06), -0.18, 0.03, 0.1, '#f2efe6');
      put('info:mohinga', 'food', disc(0.075, 0.01, 12), -0.18, 0.055, 0.1, '#c77a33');
      put('info:mohinga', 'food', mbox(0.05, 0.012, 0.03), -0.16, 0.062, 0.1, '#b8862e');
    } else {
      put('info:laphet', 'china', disc(0.1, 0.012, 14), 0.18, 0.006, -0.1, '#f4f1ea');
      put('info:laphet', 'food', new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1), 0.18, 0.012, -0.1, '#4f6a2a');
      for (let k2 = 0; k2 < 8; k2++) put('info:laphet', 'food', blobGeo(0.01), 0.15 + r() * 0.06, 0.035, -0.12 + r() * 0.05, '#d9b25a');
    }
    if (r() < 0.5) {
      put('info:akyaw', 'china', disc(0.08, 0.01, 14), -0.2, 0.006, -0.12, '#f4f1ea');
      for (let k2 = 0; k2 < 3; k2++) put('info:akyaw', 'food', disc(0.035, 0.015, 8), -0.21 + k2 * 0.025, 0.02, -0.13 + (k2 % 2) * 0.02, '#b56a24', 0, 0.2);
    }
  }

  const pickables: THREE.Object3D[] = [];
  for (const [topic, b] of builders) {
    const g = new THREE.Group();
    g.name = topic;
    if (topic.startsWith('info:')) {
      g.userData.pick = topic;
      pickables.push(g);
    }
    b.build(g, { castShadow: () => false });
    root.add(g);
  }

  // --- steam over the mohinga pots
  const sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  const sg = sc.getContext('2d')!;
  const grad = sg.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 64, 64);
  const steamTex = new THREE.CanvasTexture(sc);
  // points, not sprites: the ambient-occlusion pass skips points, so the steam never darkens
  const nPuff = steamSpots.length * 4;
  const puffPos = new Float32Array(nPuff * 3);
  const puffCol = new Float32Array(nPuff * 3);
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3).setUsage(THREE.DynamicDrawUsage));
  puffGeo.setAttribute('color', new THREE.BufferAttribute(puffCol, 3).setUsage(THREE.DynamicDrawUsage));
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({ map: steamTex, size: 0.7, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  puffs.frustumCulled = false;
  root.add(puffs);
  const warm = new THREE.Color('#fff4e6');
  return {
    root,
    vendors,
    blockers,
    pickables,
    update(t: number) {
      for (let i = 0; i < nPuff; i++) {
        const base = steamSpots[i >> 2];
        const off = (i & 3) / 4;
        const u = (t * 0.35 + off) % 1;
        puffPos[i * 3] = base.x + Math.sin(t * 0.7 + off * 9) * 0.08 * u;
        puffPos[i * 3 + 1] = base.y + 0.1 + u * 0.9;
        puffPos[i * 3 + 2] = base.z + Math.cos(t * 0.5 + off * 7) * 0.06 * u;
        const a = Math.sin(u * Math.PI) * 0.3;
        puffCol[i * 3] = warm.r * a;
        puffCol[i * 3 + 1] = warm.g * a;
        puffCol[i * 3 + 2] = warm.b * a;
      }
      puffGeo.attributes.position.needsUpdate = true;
      puffGeo.attributes.color.needsUpdate = true;
    },
    dispose() {
      steamTex.dispose();
    },
  };
}
