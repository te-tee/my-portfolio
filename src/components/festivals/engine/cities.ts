/**
 * The three cities, each a round diorama. Local coordinates: y = 0 is the top of the plinth,
 * +z faces the default camera (south). Static parts go into the city's Kit; moving parts
 * (Ferris wheel, carousel, floats, the train) are their own small groups with an update().
 */
import * as THREE from 'three';
import { Kit, haloPoints, type Bucket, type C } from './kit';
import { fir, gableHouse, hipHouse, hut, lampPost, leafTree, pedestal, place, plinth, R, timberHouse } from './parts';
import type { ParticleKind } from './materials';
import type { CityId } from '@/content/festivals';

export type Ctx = {
  mats: Record<Bucket, THREE.Material>;
  halo: THREE.Material;
};

export type CityBuild = {
  kit: Kit;
  dynamic: THREE.Object3D[];
  update: (t: number, dt: number) => void;
  festival: Record<string, THREE.Vector3>;
  food: Record<string, THREE.Vector3>;
  water?: THREE.BufferGeometry;
  particles: { kind: ParticleKind; n: number; r: number; h: number; x: number; z: number; palette: string[] }[];
  /** preferred camera heading when you arrive */
  yaw: number;
};

/** build a small kit into a group, halos included */
function group(k: Kit, ctx: Ctx) {
  const g = k.build(ctx.mats);
  if (k.halos.length) g.add(haloPoints(k.halos, ctx.halo));
  return g;
}

/** reject-sample free spots for filler buildings and trees */
function scatter(k: Kit, n: number, minR: number, maxR: number, ok: (x: number, z: number) => boolean, spacing: number, taken: [number, number][] = []) {
  const out: [number, number][] = [];
  for (let i = 0; i < n * 30 && out.length < n; i++) {
    const a = k.r(0, Math.PI * 2), r = Math.sqrt(k.r((minR / maxR) ** 2, 1)) * maxR;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z)) continue;
    if ([...taken, ...out].some(([px, pz]) => Math.hypot(px - x, pz - z) < spacing)) continue;
    out.push([x, z]);
  }
  return out;
}

/** keep a clear line of sight from where the camera sits when it looks at a food */
export const FOOD_YAW = -0.35;
function corridor(p: THREE.Vector3, yaw: number) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  return (x: number, z: number) => {
    const t = (x - p.x) * dx + (z - p.z) * dz;
    if (t < -1.5 || t > 16) return false;
    const px = p.x + dx * t, pz = p.z + dz * t;
    return Math.hypot(x - px, z - pz) < 2.4 + t * 0.12;
  };
}

const inRect = (x: number, z: number, x0: number, z0: number, x1: number, z1: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

/* ============================================================== Hildesheim · winter */
function hildesheim(): CityBuild {
  const k = new Kit(11);
  plinth(k, '#e9eef1', '#8e948f', '#f4f6f7');
  // Marktplatz paving
  k.box(17.5, 0.05, 15, 1, 0, 1.5, '#d4cfc6');
  k.box(4, 0.04, 9, 1, 0, 13, '#d9d5cd');
  k.box(9, 0.04, 3, 14, 0, 1, '#d9d5cd');

  // north side: Knochenhaueramtshaus and Bäckeramtshaus
  timberHouse(k, -2.2, -8.4, 0, 6.6, 4.4, { floors: 5, fh: 1.45, jetty: 0.2, infill: '#e3c995', timber: '#3f2a1f', band: '#a8432f', roof: '#e3eaef', roofH: 5.4, lit: 0.75 });
  timberHouse(k, 3.6, -8.2, 0, 4.4, 4.0, { floors: 4, fh: 1.4, jetty: 0.18, infill: '#efe2c4', timber: '#4a3224', band: '#3f6b55', roof: '#e3eaef', roofH: 4.2, lit: 0.7 });
  timberHouse(k, 7.6, -7.9, 0, 3.2, 3.6, { floors: 3, fh: 1.4, infill: '#f1e6cf', timber: '#5a3a28', roof: '#e3eaef', roofH: 3.4 });
  // east side: the Rathaus, stone with a stepped gable facing the square
  {
    const x = 12.2, z = -1.5, ry = -Math.PI / 2;
    k.box(7, 6.2, 5, x, 0, z, '#cdbfa6', { ry });
    k.gable(5.2, 7.2, 4.2, x, 6.2, z, '#dfe7ec', ry + Math.PI / 2, 0.1);
    for (let i = 0; i < 4; i++) {
      const [px, pz] = place(x, z, ry, 0, 2.55);
      k.box(5 - i * 1.2, 1.1, 0.3, px, 6.2 + i * 1.05, pz, '#c4b69c', { ry });
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const [px, pz] = place(x, z, ry, -2.25 + i * 1.5, 2.56);
        k.win(0.5, 1.2, px, 1.0 + j * 2.6, pz, ry, '#ffd080', k.rand() < 0.8);
      }
    const [ax, az] = place(x, z, ry, 0, 2.6);
    k.box(2.2, 2.0, 0.3, ax, 0, az, '#b3a488', { ry });
    k.box(1.0, 1.6, 0.08, ax, 0, az + 0.0, '#3b2a20', { ry });
  }
  // south-east: Tempelhaus, stone with two round turrets
  {
    const x = 11, z = 8.5, ry = -Math.PI / 2;
    k.box(4.4, 6, 4, x, 0, z, '#d8cfbd', { ry });
    k.gable(4.2, 4.6, 3.6, x, 6, z, '#dfe7ec', ry + Math.PI / 2, 0.1);
    for (const s of [-1, 1]) {
      const [tx, tz] = place(x, z, ry, s * 1.7, 2.1);
      k.cyl(0.65, 0.65, 7.2, 10, tx, 0, tz, '#cfc5b2');
      k.cone(0.85, 2.2, 10, tx, 7.2, tz, '#5c6670');
      k.win(0.3, 0.6, tx - 0.66, 5.2, tz, ry, '#ffd080', true);
    }
    for (let i = 0; i < 3; i++) {
      const [px, pz] = place(x, z, ry, -0.9 + i * 0.9, 2.04);
      k.win(0.4, 0.9, px, 2.6, pz, ry, '#ffd080', k.rand() < 0.8);
    }
  }
  // south row, gables facing the square
  const southCols = ['#e8d5b0', '#d9a38c', '#e7e0cf', '#b9c9b3'];
  fir(k, -6.6, 11.6, 1.2, true);
  [8.4].forEach((x, i) => {
    if (i % 2 === 0) gableHouse(k, x, 11.4, Math.PI, 3.0, 4, 4.6, southCols[i], '#e3eaef', { roofH: 2.6 });
    else timberHouse(k, x, 11.4, Math.PI, 3.2, 3.6, { floors: 3, fh: 1.4, infill: southCols[i], timber: '#4a3224', roof: '#e3eaef', roofH: 3 });
  });
  // west: St. Michael's on its hill
  {
    const cx = -12.4, cz = -1.6;
    k.cyl(7.2, 8.6, 1.1, 28, cx, 0, cz, '#e6ecef');
    const y = 1.1;
    const wall = '#ddd0b5', roof = '#e0e7ec', dark = '#58606a';
    k.box(9.6, 5.2, 3.4, cx, y, cz, wall); // nave
    k.gable(9.6, 3.4, 2.2, cx, y + 5.2, cz, roof, 0, 0.12);
    for (const tx of [cx - 3.6, cx + 3.6]) {
      k.box(2.6, 4.8, 7.2, tx, y, cz, wall); // transept
      k.gable(7.2, 2.6, 1.8, tx, y + 4.8, cz, roof, Math.PI / 2, 0.12);
      k.box(3.0, 9.2, 3.0, tx, y, cz, wall); // crossing tower
      k.pyramid(3.4, 3.4, 3.2, tx, y + 9.2, cz, dark);
      for (const tz of [cz - 3.7, cz + 3.7]) {
        k.cyl(0.62, 0.62, 8.2, 10, tx, y, tz, '#d3c6aa'); // stair turrets
        k.cone(0.78, 2.4, 10, tx, y + 8.2, tz, dark);
      }
      for (let i = 0; i < 3; i++) k.win(0.36, 0.8, tx - 0.8 + i * 0.8, y + 6.4, cz + 1.53, 0, '#ffcf7a', true);
    }
    for (let i = 0; i < 4; i++) k.win(0.4, 1.1, cx - 1.6 + i * 1.05, y + 2.1, cz + 1.72, 0, '#ffcf7a', true);
    // churchyard firs
    fir(k, cx - 5.6, cz + 4.2, 1.1, true);
    fir(k, cx + 5.8, cz + 4.6, 0.9, true);
    fir(k, cx - 6.2, cz - 3.2, 1.2, true);
  }

  // the Christmas market: huts in a ring around the tree, string lights radiating from its top
  const tree = new THREE.Vector3(1.4, 0, 0.6);
  const top = new THREE.Vector3(tree.x, 7.6, tree.z);
  const huts: THREE.Vector3[] = [];
  const N = 11;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + Math.PI * 0.18 + (i / (N - 1)) * Math.PI * 1.64 - Math.PI * 0.0;
    const ang = a + Math.PI; // start on the left, go round the back to the right, leave the south open
    const hx = tree.x + Math.cos(ang + Math.PI / 2) * 6.6;
    const hz = tree.z - Math.sin(ang + Math.PI / 2) * 4.6 - 0.2;
    if (hz > 6.2) continue;
    const ry = Math.atan2(tree.x - hx, tree.z - hz);
    const { top: t } = hut(k, hx, hz, ry, { sign: ['#9b2f2b', '#2f6b4f', '#8a5a2b'][i % 3] });
    huts.push(t);
  }
  const bulbs: C[] = ['#ffd27a', '#ffe3a8', '#ffb85c'];
  huts.forEach((h) => k.lights(top, h, 12, 0.9, bulbs, 0.8, 0.06));
  for (let i = 0; i < huts.length - 1; i++) k.lights(huts[i], huts[i + 1], 6, 0.3, bulbs, 0.7, 0.05);
  // the tree
  {
    const s = 3.2;
    k.cyl(0.18, 0.24, 0.8, 6, tree.x, 0, tree.z, '#5a4334');
    const tiers: [number, number, number][] = [
      [0.95, 1.2, 0.25],
      [0.78, 1.1, 0.8],
      [0.6, 1.0, 1.3],
      [0.42, 0.9, 1.75],
    ];
    for (const [r, h, y] of tiers) {
      k.cone(r * s, h * s, 9, tree.x, y * s, tree.z, '#2c5a43', { ry: y });
      k.cone(r * s * 0.5, h * s * 0.35, 9, tree.x, (y + h * 0.65) * s, tree.z, '#f1f5f7', { ry: y });
    }
    // spiral of lights
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      const y = 0.9 + t * 6.2;
      const r = (1 - t) * 2.9 + 0.25;
      const a = t * Math.PI * 9;
      k.lamp(0.08, tree.x + Math.cos(a) * r, y, tree.z + Math.sin(a) * r, i % 4 === 0 ? '#ff6f61' : '#ffd27a', 0.9);
    }
    k.lamp(0.3, top.x, top.y + 0.1, top.z, '#ffd23f', 4.5);
  }
  // lamp posts around the square
  for (const [x, z] of [[-7, -4], [-7, 7.5], [9.2, -4.2], [9.2, 7.5], [-4.6, 11], [6.6, 11]]) lampPost(k, x, z);
  // food pedestals in front of the market
  const food = { bratwurst: new THREE.Vector3(-2.8, 0.7, 7.3), stollen: new THREE.Vector3(4.8, 0.7, 7.3) };
  pedestal(k, food.bratwurst.x, food.bratwurst.z, '#9b2f2b');
  pedestal(k, food.stollen.x, food.stollen.z, '#2f6b4f');
  // filler: houses on the east and south edges, firs on the rim
  const hYaw = 0.12;
  const clearH = [corridor(food.bratwurst, hYaw + FOOD_YAW), corridor(food.stollen, hYaw + FOOD_YAW)];
  const reserved = (x: number, z: number) =>
    clearH.some((c) => c(x, z)) ||
    inRect(x, z, -8.5, -11, 10.5, 13.5) || inRect(x, z, -21, -10, -4.5, 7) || inRect(x, z, 8, -5.5, 15.5, 11) || Math.hypot(x, z) > R - 1.4;
  const spots = scatter(k, 9, 9, R - 3, (x, z) => !reserved(x, z), 4.2);
  spots.forEach(([x, z], i) => {
    const ry = Math.atan2(-x, -z);
    if (i % 3 === 0) fir(k, x, z, k.r(0.9, 1.3), true);
    else if (i % 3 === 1) timberHouse(k, x, z, ry, 2.6, 2.6, { floors: 2, fh: 1.25, infill: k.pick(southCols), roof: '#e3eaef', roofH: 2.0 });
    else gableHouse(k, x, z, ry, 2.2, 2.8, 2.8, k.pick(southCols), '#e3eaef', { roofH: 1.8 });
  });
  scatter(k, 26, R - 4, R - 1.2, (x, z) => !clearH.some((c) => c(x, z)) && !inRect(x, z, -8.5, -11, 15.5, 13.5) && !inRect(x, z, -21, -10, -4.5, 7), 1.9, spots).forEach(([x, z]) => fir(k, x, z, k.r(0.7, 1.15), true));

  // a puff of smoke from the grill hut
  const grill = huts[Math.min(1, huts.length - 1)];
  return {
    kit: k,
    dynamic: [],
    update: () => {},
    festival: { weihnachtsmarkt: new THREE.Vector3(tree.x, 3.2, tree.z) },
    food,
    particles: [
      { kind: 'snow', n: 900, r: R + 2, h: 26, x: 0, z: 0, palette: ['#ffffff', '#f1f6fb', '#e8f0f7'] },
      { kind: 'smoke', n: 26, r: 0.4, h: 4, x: grill.x, z: grill.z, palette: ['#d7dde0', '#c8cfd3'] },
    ],
    yaw: hYaw,
  };
}

/* ============================================================== Köln · carnival */
function koeln(ctx: Ctx): CityBuild {
  const k = new Kit(23);
  plinth(k, '#cfcabd', '#8f8b82', '#efebe2');
  // the Rhine and the far bank
  const rx0 = 8.6, rx1 = 14.6;
  const bank = new THREE.Shape();
  {
    const zt = Math.sqrt(R * R - rx1 * rx1);
    bank.moveTo(rx1, -zt);
    for (let i = 0; i <= 24; i++) {
      const a = -Math.asin(zt / R) + (i / 24) * 2 * Math.asin(zt / R);
      bank.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    }
    bank.lineTo(rx1, zt);
  }
  const bankG = new THREE.ShapeGeometry(bank);
  bankG.rotateX(-Math.PI / 2);
  k.add(bankG, '#9fb08a', { y: 0.03 });
  const water = (() => {
    const s = new THREE.Shape();
    const z0 = Math.sqrt(R * R - rx0 * rx0), z1 = Math.sqrt(R * R - rx1 * rx1);
    s.moveTo(rx0, -z0);
    s.lineTo(rx1, -z1);
    s.lineTo(rx1, z1);
    s.lineTo(rx0, z0);
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.05, 0);
    return g;
  })();
  // embankment walls
  k.box(0.3, 0.4, 2 * Math.sqrt(R * R - rx0 * rx0) - 0.6, rx0 - 0.15, 0, 0, '#b7afa1');
  for (let i = 0; i < 9; i++) k.box(0.3, 0.3, 0.3, rx0 - 0.15, 0.4, -14 + i * 3.5, '#a49c8e');
  // Deutz bank trees
  for (let i = 0; i < 9; i++) leafTree(k, k.r(15.5, 18.5), -12 + i * 3 + k.r(-0.6, 0.6), k.r(0.7, 1.0), k.pick(['#7d9a5a', '#8aa463', '#6c8c55']));

  // the cathedral: west towers at x = -8, choir to the east
  const stone = '#7a736b', stone2 = '#8a8279', roofC = '#3f4647';
  const cz = -6.4;
  {
    k.box(16, 0.05, 9, -1, 0, cz, '#bdb6a8'); // Domplatte
    k.box(11.5, 7.4, 4.4, -0.5, 0, cz, stone); // nave
    k.gable(11.5, 4.4, 4.2, -0.5, 7.4, cz, roofC, 0, 0.1);
    k.box(11.5, 4.2, 8.2, -0.5, 0, cz, stone2); // aisles
    k.box(3.4, 7.4, 11, 1.6, 0, cz, stone); // transept
    k.gable(11, 3.4, 4.2, 1.6, 7.4, cz, roofC, Math.PI / 2, 0.1);
    k.cyl(2.2, 2.2, 7.4, 12, 5.4, 0, cz, stone); // choir
    k.cone(2.35, 4.2, 12, 5.4, 7.4, cz, roofC);
    k.cone(0.35, 4, 6, 1.6, 10.6, cz, '#5d6466'); // crossing spire
    // buttresses with pinnacles
    for (let i = 0; i < 8; i++) {
      const x = -5.6 + i * 1.45;
      if (Math.abs(x - 1.6) < 1.9) continue;
      for (const s of [-1, 1]) {
        k.box(0.32, 5.6, 1.0, x, 0, cz + s * 4.5, stone2);
        k.cone(0.2, 1.3, 4, x, 5.6, cz + s * 4.5, stone2);
        k.box(0.12, 0.12, 1.8, x, 5.2, cz + s * 3.3, stone2, { rx: s * 0.5 });
        // stained glass between the buttresses
        k.box(0.5, 2.8, 0.06, x + 0.72, 4.3, cz + s * 2.23, ['#3b5bd6', '#c0392b', '#e0a030'][i % 3], {}, 'lamp');
        k.box(0.5, 1.8, 0.06, x + 0.72, 1.4, cz + s * 4.13, ['#e0a030', '#3b5bd6', '#c0392b'][i % 3], {}, 'lamp');
      }
    }
    // the twin west towers
    for (const s of [-1, 1]) {
      const tx = -8.2, tz = cz + s * 1.75;
      k.box(3.0, 9.5, 3.0, tx, 0, tz, stone);
      k.box(2.5, 5.2, 2.5, tx, 9.5, tz, stone2);
      k.cyl(1.25, 1.35, 3.0, 8, tx, 14.7, tz, stone);
      k.cone(1.35, 9.4, 8, tx, 17.7, tz, stone2);
      k.lamp(0.14, tx, 27.2, tz, '#e8c66a', 0);
      for (const [px, pz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) k.cone(0.22, 1.6, 4, tx + px, 9.5, tz + pz, stone2);
      for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cone(0.16, 1.2, 4, tx + px, 14.7, tz + pz, stone2);
      k.box(0.06, 3.4, 0.6, tx - 1.53, 10.4, tz, '#e0a030', {}, 'lamp');
      k.box(0.06, 2.6, 0.5, tx - 1.53, 4.2, tz, '#3b5bd6', {}, 'lamp');
    }
    k.box(2.6, 10.6, 3.4, -8.2, 0, cz, stone2); // west front between the towers
    k.gable(3.4, 2.6, 2, -8.2, 10.6, cz, roofC, Math.PI / 2, 0.05);
    k.box(0.06, 4.2, 1.4, -9.52, 3.8, cz, '#c0392b', {}, 'lamp');
    k.box(0.06, 2.4, 1.0, -9.52, 0.2, cz, '#2b2320');
  }
  // Hohenzollern Bridge with a train
  const bz = -12.8;
  {
    k.box(12.5, 0.35, 2.4, 11.0, 1.15, bz, '#4d6164');
    for (const x of [rx0, 11.6, rx1]) k.box(0.8, 1.2, 2.6, x, 0, bz, '#9d9488');
    for (let s = 0; s < 3; s++) {
      const x = rx0 + 1.5 + s * 3.0 - (s === 2 ? 0 : 0);
      for (const z of [bz - 1.1, bz, bz + 1.1]) {
        k.add(new THREE.TorusGeometry(1.5, 0.08, 4, 14, Math.PI), '#5c7c80', { x, y: 1.5, z, sy: 0.85 });
        for (let j = 1; j < 6; j++) {
          const a = (j / 6) * Math.PI;
          const h = Math.sin(a) * 1.5 * 0.85;
          k.box(0.05, h, 0.05, x + Math.cos(a) * 1.5, 1.5, z, '#5c7c80');
        }
      }
    }
    // the approach towards the station
    k.box(6.5, 1.5, 2.4, 2.4, 0, bz, '#8e877c');
    k.box(5.5, 2.6, 4.0, 1.6, 0, bz - 3.2, '#b6ada0'); // station hall
    k.add(new THREE.CylinderGeometry(2.0, 2.0, 5.5, 10, 1, false, -Math.PI / 2, Math.PI), '#5c7c80', { x: 1.6, y: 2.6, z: bz - 3.2, rz: Math.PI / 2, sx: 1, sy: 1, sz: 1 });
  }
  const train = (() => {
    const tk = new Kit(5);
    for (let i = 0; i < 3; i++) {
      tk.box(1.5, 0.5, 0.42, -i * 1.6, 0, 0, '#f3f3f1');
      tk.box(1.5, 0.06, 0.44, -i * 1.6, 0.14, 0, '#d42f3a');
      for (let j = 0; j < 4; j++) tk.win(0.22, 0.14, -i * 1.6 - 0.55 + j * 0.37, 0.28, 0.22, 0, '#ffe2a6', true);
    }
    tk.lamp(0.06, 0.76, 0.2, 0.12, '#ffffff', 1.2);
    tk.lamp(0.06, 0.76, 0.2, -0.12, '#ffffff', 1.2);
    const g = group(tk, ctx);
    g.position.set(0, 1.5, bz - 0.5);
    return g;
  })();

  // the old town on the river: Groß St. Martin and the coloured houses of the Fischmarkt
  {
    const x = 4.4, z = 3.6;
    k.box(3.6, 5, 2.6, x - 2.6, 0, z, '#a8937f');
    k.gable(3.6, 2.6, 1.6, x - 2.6, 5, z, '#4c6360', 0, 0.1);
    k.box(2.8, 10, 2.8, x, 0, z, '#a8937f');
    k.pyramid(3.0, 3.0, 4.4, x, 10, z, '#4c6360');
    for (const [px, pz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
      k.cyl(0.36, 0.36, 2.2, 8, x + px, 9.2, z + pz, '#a8937f');
      k.cone(0.45, 1.5, 8, x + px, 11.4, z + pz, '#4c6360');
    }
    for (let i = 0; i < 2; i++) k.win(0.4, 1.1, x - 0.5 + i, 7, z + 1.42, 0, '#ffcf7a', true);
  }
  const pastel = ['#e7b55a', '#d9786a', '#8fb4c9', '#ead9ae', '#a8c290', '#e59a7a', '#c9b0d6', '#f0e3c2'];
  for (let i = 0; i < 9; i++) {
    const z = 0.2 + i * 1.45;
    if (Math.hypot(7.4, z) > R - 1.8) break;
    const h = k.r(3.4, 5.4);
    gableHouse(k, 7.3, z, Math.PI / 2, 1.35, 2.4, h, pastel[i % pastel.length], '#4f5559', { roofH: 1.1, lit: 0.7 });
  }
  // the parade route: in from the west, past the cathedral square, out to the south
  const route = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-20.5, 0, 3.6),
    new THREE.Vector3(-14, 0, 3.4),
    new THREE.Vector3(-8, 0, 4.4),
    new THREE.Vector3(-3, 0, 7.4),
    new THREE.Vector3(-0.6, 0, 12.4),
    new THREE.Vector3(-1.8, 0, 17.4),
    new THREE.Vector3(-4.4, 0, 20.8),
  ]);
  const rp = route.getSpacedPoints(60);
  for (let i = 0; i < rp.length - 1; i++) {
    const a = rp[i], b = rp[i + 1];
    const len = a.distanceTo(b) + 0.15;
    k.box(2.8, 0.05, len, (a.x + b.x) / 2, 0.01, (a.z + b.z) / 2, '#b4aa9a', { ry: Math.atan2(b.x - a.x, b.z - a.z) });
  }
  const nearRoute = (x: number, z: number, d: number) => rp.some((p) => Math.hypot(p.x - x, p.z - z) < d);
  // the crowd along both sides: red and white, the colours of Cologne, plus costumes
  const crowdCols = ['#d42f3a', '#f4f1ea', '#d42f3a', '#f4f1ea', '#f0b429', '#3a7bd5', '#2fa36b', '#8e44ad'];
  const people: { x: number; z: number; c: string; p: number }[] = [];
  for (let i = 2; i < rp.length - 2; i++) {
    const a = rp[i - 1], b = rp[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    const nx = -dz / l, nz = dx / l;
    for (const s of [-1, 1])
      for (let row = 0; row < 2; row++) {
        if (k.rand() < 0.25) continue;
        const off = 1.75 + row * 0.42 + k.r(-0.08, 0.08);
        people.push({ x: rp[i].x + nx * off * s + k.r(-0.15, 0.15), z: rp[i].z + nz * off * s + k.r(-0.15, 0.15), c: k.pick(crowdCols), p: k.r(0, 6.28) });
      }
  }
  const crowd = (() => {
    const pk = new Kit(1);
    pk.jitter = 0;
    pk.cyl(0.11, 0.14, 0.5, 6, 0, 0, 0, '#ffffff');
    pk.sphere(0.12, 0, 0.62, 0, '#f1d3b5', 0);
    const geo = pk.build(ctx.mats).children[0] as THREE.Mesh;
    const mesh = new THREE.InstancedMesh(geo.geometry, ctx.mats.solid, people.length);
    const c = new THREE.Color();
    const m = new THREE.Matrix4();
    people.forEach((p, i) => {
      m.makeTranslation(p.x, 0, p.z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(p.c));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  })();
  // floats: four wagons that roll along the route
  const floatKinds = (i: number) => {
    const fk = new Kit(40 + i);
    const base = ['#d42f3a', '#f0b429', '#3a7bd5', '#2fa36b'][i];
    fk.box(1.5, 0.45, 2.7, 0, 0.18, 0, base);
    for (const [x, z] of [[-0.65, -1], [0.65, -1], [-0.65, 1], [0.65, 1]]) fk.cyl(0.2, 0.2, 0.14, 8, x, 0.2, z, '#222', { rz: Math.PI / 2 });
    if (i === 0) {
      // jester cap
      fk.cone(0.5, 1.6, 8, -0.35, 0.63, 0.2, '#f4f1ea', { rz: 0.5 });
      fk.cone(0.5, 1.6, 8, 0.35, 0.63, 0.2, '#d42f3a', { rz: -0.5 });
      fk.sphere(0.16, -1.05, 1.85, 0.2, '#f0b429', 1);
      fk.sphere(0.16, 1.05, 1.85, 0.2, '#f0b429', 1);
    } else if (i === 1) {
      // clown head
      fk.sphere(0.75, 0, 1.4, 0, '#f6e2c8', 1);
      fk.sphere(0.2, 0, 1.4, 0.75, '#d42f3a', 1);
      fk.cone(0.5, 1.0, 8, 0, 2.0, 0, '#3a7bd5');
      fk.sphere(0.1, -0.28, 1.6, 0.66, '#222', 0);
      fk.sphere(0.1, 0.28, 1.6, 0.66, '#222', 0);
    } else if (i === 2) {
      // heart
      const h = new THREE.Shape();
      h.moveTo(0, -0.6);
      h.bezierCurveTo(0.9, 0, 0.6, 0.75, 0, 0.35);
      h.bezierCurveTo(-0.6, 0.75, -0.9, 0, 0, -0.6);
      const hg = new THREE.ExtrudeGeometry(h, { depth: 0.3, bevelEnabled: false, curveSegments: 6 });
      fk.add(hg, '#d42f3a', { y: 1.4, z: -0.15, sx: 1.2, sy: 1.2 });
    } else {
      // a little Dom of flowers
      fk.box(0.9, 0.8, 0.9, 0, 0.63, 0, '#f4f1ea');
      fk.cone(0.4, 1.4, 6, -0.22, 1.43, 0, '#f4f1ea');
      fk.cone(0.4, 1.4, 6, 0.22, 1.43, 0, '#f4f1ea');
      for (let j = 0; j < 10; j++) fk.sphere(0.12, fk.r(-0.7, 0.7), 0.7, fk.r(-1.2, 1.2), fk.pick(['#ff6fa1', '#ffd23f', '#ffffff']), 0);
    }
    fk.lights({ x: -0.75, y: 0.7, z: -1.3 }, { x: -0.75, y: 0.7, z: 1.3 }, 6, 0, ['#ffd27a', '#ff8a7a'], 0.6, 0.05);
    fk.lights({ x: 0.75, y: 0.7, z: -1.3 }, { x: 0.75, y: 0.7, z: 1.3 }, 6, 0, ['#ffd27a', '#ff8a7a'], 0.6, 0.05);
    return group(fk, ctx);
  };
  const floats = [0, 1, 2, 3].map(floatKinds);

  // filler: city blocks west and south of the cathedral, away from the route
  const kYaw = -0.18;
  const food = { berliner: new THREE.Vector3(-9.2, 0.7, 10.2) };
  const clearK = corridor(food.berliner, kYaw + FOOD_YAW);
  const reserved = (x: number, z: number) =>
    clearK(x, z) ||
    inRect(x, z, -10, -12, 7, -1.2) || inRect(x, z, -1, -18, 7, -9.5) || inRect(x, z, 0.5, 1.5, 9, 15) || x > rx0 - 1.2 || nearRoute(x, z, 3.0) || Math.hypot(x, z) > R - 1.5 || Math.hypot(x + 9.2, z - 10.2) < 2.4;
  const blocks = scatter(k, 26, 2, R - 2, (x, z) => !reserved(x, z), 3.1);
  blocks.forEach(([x, z]) => {
    const ry = Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2);
    if (k.rand() < 0.2) leafTree(k, x, z, k.r(0.8, 1.1), '#7d9a5a');
    else gableHouse(k, x, z, ry, k.r(2.0, 2.8), k.r(2.6, 3.4), k.r(3.0, 5.0), k.pick(['#e9e3d6', '#d9d2c4', ...pastel.slice(0, 4)]), k.pick(['#4f5559', '#5d4a40', '#b5543c']), { roofH: 1.6 });
  });
  for (const [x, z] of [[-6, 2.2], [-0.8, 4.6], [1.4, 9.4], [-4, 10.6], [-12, 1.6], [-12, 5.8]]) lampPost(k, x, z);
  pedestal(k, food.berliner.x, food.berliner.z, '#d42f3a');
  // bunting over the route
  for (let i = 8; i < rp.length - 8; i += 8) {
    const a = rp[i], b = rp[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    const nx = (-dz / l) * 1.6, nz = (dx / l) * 1.6;
    k.cyl(0.04, 0.04, 2.6, 4, a.x + nx, 0, a.z + nz, '#2c3135');
    k.cyl(0.04, 0.04, 2.6, 4, a.x - nx, 0, a.z - nz, '#2c3135');
    k.lights({ x: a.x + nx, y: 2.55, z: a.z + nz }, { x: a.x - nx, y: 2.55, z: a.z - nz }, 7, 0.35, ['#d42f3a', '#f4f1ea', '#f0b429'], 0.7, 0.07);
  }

  const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  return {
    kit: k,
    dynamic: [train, crowd, ...floats],
    update: (t) => {
      // floats: evenly spaced, looping; they grow in at the start and shrink out at the end
      floats.forEach((f, i) => {
        const u = (t * 0.018 + i / floats.length) % 1;
        route.getPointAt(u, tmp);
        route.getTangentAt(u, tan);
        f.position.set(tmp.x, 0.02, tmp.z);
        f.rotation.y = Math.atan2(tan.x, tan.z);
        const s = Math.min(1, u / 0.06, (1 - u) / 0.06);
        f.scale.setScalar(Math.max(0.001, s));
        f.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.04;
      });
      // train: rolls over the bridge, waits, rolls back
      const cyc = (t % 22) / 22;
      const e = (v: number) => v * v * (3 - 2 * v);
      const xA = 3.2, xB = 17.2;
      let x: number;
      if (cyc < 0.35) x = xA + (xB - xA) * e(cyc / 0.35);
      else if (cyc < 0.5) x = xB;
      else if (cyc < 0.85) x = xB - (xB - xA) * e((cyc - 0.5) / 0.35);
      else x = xA;
      train.position.x = x;
      train.rotation.y = cyc >= 0.5 && cyc < 0.85 ? Math.PI : 0;
      const vis = Math.min(1, (R - 0.5 - Math.hypot(x, bz)) / 1.2);
      train.scale.setScalar(Math.max(0.001, Math.min(1, vis + 0.0)));
      // the crowd bounces a little
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        m4.makeTranslation(p.x, Math.max(0, Math.sin(t * 5 + p.p)) * 0.07, p.z);
        crowd.setMatrixAt(i, m4);
      }
      crowd.instanceMatrix.needsUpdate = true;
    },
    festival: { karneval: new THREE.Vector3(-4.2, 2.2, 7.8) },
    food,
    water,
    particles: [{ kind: 'confetti', n: 650, r: 9.5, h: 11, x: -5, z: 9, palette: ['#d42f3a', '#f0b429', '#3a7bd5', '#2fa36b', '#ff6fa1', '#ffffff'] }],
    yaw: kYaw,
  };
}

/* ============================================================== München · autumn */
function muenchen(ctx: Ctx): CityBuild {
  const k = new Kit(37);
  plinth(k, '#b9b07c', '#8b8564', '#ece6d2');
  // old town paving in the north, the Wiesn in the south
  k.add(new THREE.CylinderGeometry(1, 1, 0.05, 48), '#d4c8b1', { x: -2, y: 0.02, z: -9, sx: 17, sz: 9.5 });
  k.add(new THREE.CylinderGeometry(1, 1, 0.05, 48), '#dccfac', { x: 0.5, y: 0.03, z: 8.4, sx: 15.5, sz: 9.6 });

  const mYaw = 0.2;
  const food = { brezel: new THREE.Vector3(2.8, 0.7, 8.4) };
  const clearM = corridor(food.brezel, mYaw + FOOD_YAW);
  // Frauenkirche: brick nave under a huge roof, two towers with green domes
  {
    const cz = -10.2, brick = '#a4553c', brick2 = '#99503a';
    k.box(11, 6.8, 6, -1.6, 0, cz, brick);
    k.gable(11, 6, 6.6, -1.6, 6.8, cz, '#6f3b2b', 0, 0.12);
    k.cyl(3, 3, 6.8, 8, 3.9, 0, cz, brick2, { ry: Math.PI / 8 });
    k.cone(3.2, 4.6, 8, 3.9, 6.8, cz, '#6f3b2b', { ry: Math.PI / 8 });
    for (let i = 0; i < 8; i++) {
      for (const s of [-1, 1]) k.win(0.42, 3.4, -6.4 + i * 1.3, 1.6, cz + s * 3.04, s > 0 ? 0 : Math.PI, '#ffcf7a', k.rand() < 0.75);
    }
    for (const s of [-1, 1]) {
      const tx = -8.6, tz = cz + s * 1.6;
      k.box(3.0, 13.6, 3.0, tx, 0, tz, brick);
      k.box(3.15, 0.3, 3.15, tx, 13.6, tz, '#8e4733');
      k.cyl(1.35, 1.5, 0.9, 8, tx, 13.9, tz, brick2);
      k.add(new THREE.SphereGeometry(1.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#4f9375', { x: tx, y: 14.8, z: tz, sy: 1.55 }, 'solid', true);
      k.cyl(0.3, 0.38, 0.8, 8, tx, 16.9, tz, '#4f9375');
      k.sphere(0.28, tx, 17.9, tz, '#4f9375', 1);
      k.cyl(0.04, 0.04, 0.9, 4, tx, 18.1, tz, '#d9b45a');
      k.win(0.5, 0.5, tx + 1.52, 11.6, tz, Math.PI / 2, '#f4e3b0', true);
      for (let j = 0; j < 3; j++) k.win(0.36, 0.9, tx + 1.52, 3 + j * 2.7, tz, Math.PI / 2, '#ffcf7a', k.rand() < 0.6);
    }
    k.box(1.6, 3.2, 0.1, -8.6, 0, cz + 1.6 + 1.52, '#2b2320');
  }
  // Maibaum
  {
    const x = 4.2, z = -3.0;
    for (let i = 0; i < 16; i++) k.cyl(0.13 - i * 0.003, 0.14 - i * 0.003, 0.6, 8, x, i * 0.6, z, i % 2 ? '#2f6fbd' : '#f4f4f0');
    for (let i = 0; i < 4; i++) {
      const y = 3 + i * 1.5;
      k.box(1.5, 0.06, 0.06, x, y, z, '#5a4334', { ry: i * 0.7 });
      k.box(0.35, 0.45, 0.06, x + Math.cos(i * 0.7) * 0.75, y - 0.45, z - Math.sin(i * 0.7) * 0.75, '#f4f1ea', { ry: i * 0.7 });
    }
    k.add(new THREE.TorusGeometry(0.4, 0.1, 5, 14), '#3e7a44', { x, y: 8.4, z, rx: Math.PI / 2 });
    k.box(0.04, 0.6, 0.5, x, 9.6, z + 0.28, '#2f6fbd');
  }
  // town houses in the north
  const plaster = ['#efd9a4', '#e9b9a0', '#cfe0cf', '#f4ead6', '#e7c58b', '#d6c6e0'];
  const north = (x: number, z: number) => z < -2.4 && !inRect(x, z, -11.5, -14.5, 8, -5.8) && Math.hypot(x - 4.2, z + 3) > 1.8 && Math.hypot(x, z) < R - 2;
  scatter(k, 16, 4, R - 2, north, 3.2).forEach(([x, z]) => {
    const ry = Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2);
    if (k.rand() < 0.25) leafTree(k, x, z, k.r(0.8, 1.1), k.pick(['#d9822b', '#c4512f', '#e0b33a']));
    else hipHouse(k, x, z, ry, k.r(2.4, 3.2), k.r(2.4, 3.2), k.r(3, 4.6), k.pick(plaster), '#b5543c');
  });

  // the Wiesn: three beer tents
  const tent = (x: number, z: number, ry: number, w: number, d: number, stripe: C) => {
    k.box(w, 1.9, d, x, 0, z, '#f3efe6', { ry });
    let [px, pz] = place(x, z, ry, 0, 0);
    k.box(w + 0.05, 0.5, d + 0.05, px, 0, pz, '#7a4a2a', { ry });
    const seg = Math.round(w / 0.7);
    for (let i = 0; i < seg; i++) {
      [px, pz] = place(x, z, ry, -w / 2 + (i + 0.5) * (w / seg), 0);
      k.gable(w / seg + 0.01, d + 0.25, 1.25, px, 1.9, pz, i % 2 ? stripe : '#f8f6f0', ry, 0.0);
    }
    // entrance and sign
    [px, pz] = place(x, z, ry, 0, d / 2 + 0.25);
    k.box(1.6, 2.6, 0.5, px, 0, pz, '#8a5a32', { ry });
    k.box(2.2, 0.5, 0.1, px, 2.6, pz, stripe, { ry });
    // flags on the ridge
    for (let i = 0; i < 4; i++) {
      [px, pz] = place(x, z, ry, -w / 2 + 0.6 + (i * (w - 1.2)) / 3, 0);
      k.cyl(0.03, 0.03, 1.4, 4, px, 3.1, pz, '#4a4a4a');
      const [fx, fz] = place(px, pz, ry, 0.3, 0);
      k.box(0.55, 0.38, 0.03, fx, 4.0, fz, i % 2 ? stripe : '#f4f4f0', { ry });
    }
    // windows and lights along the eaves
    for (let i = 0; i < seg - 1; i++) {
      for (const s of [-1, 1]) {
        [px, pz] = place(x, z, ry, -w / 2 + (i + 1) * (w / seg), s * (d / 2 + 0.03));
        k.win(0.3, 0.6, px, 0.9, pz, ry + (s < 0 ? Math.PI : 0), '#ffd27a', true);
      }
    }
    const a = place(x, z, ry, -w / 2, d / 2 + 0.2), b = place(x, z, ry, w / 2, d / 2 + 0.2);
    k.lights({ x: a[0], y: 1.95, z: a[1] }, { x: b[0], y: 1.95, z: b[1] }, Math.round(w * 1.6), 0.08, ['#ffd27a', '#ffe9b8'], 0.7, 0.05);
  };
  tent(-6.4, 4.4, 0, 7.4, 3.8, '#3d78c4');
  tent(4.8, 3.2, 0.06, 6.6, 3.6, '#c8402f');
  tent(-2.6, 12.6, Math.PI + 0.05, 6.4, 3.4, '#3d78c4');
  // Ruhmeshalle colonnade and the Bavaria
  {
    const x = -15.6, z = 7.6;
    k.box(1.8, 0.6, 7.4, x, 0, z, '#d8d2c4');
    for (let i = 0; i < 9; i++) k.cyl(0.17, 0.2, 2.4, 8, x + 0.6, 0.6, z - 3.3 + i * 0.825, '#ece6d8');
    k.box(1.8, 0.45, 7.4, x, 3.0, z, '#d8d2c4');
    k.box(1.4, 1.3, 1.4, x + 2.4, 0, z, '#c9c2b2');
    k.cyl(0.32, 0.5, 2.8, 8, x + 2.4, 1.3, z, '#5f6a45');
    k.sphere(0.3, x + 2.4, 4.35, z, '#5f6a45', 1);
    k.cyl(0.08, 0.08, 1.6, 5, x + 2.6, 4.3, z + 0.3, '#5f6a45', { rx: -0.3, rz: -0.3 });
    k.add(new THREE.TorusGeometry(0.22, 0.05, 4, 10), '#5f6a45', { x: x + 2.95, y: 5.3, z: z + 0.6 });
  }
  // Lebkuchenherz stall
  {
    const { top } = hut(k, 6.4, 13.2, Math.PI + 0.3, { roof: '#c8402f', wood: '#8a5a32', sign: '#f0b429', w: 2.4 });
    const h = new THREE.Shape();
    h.moveTo(0, -0.3);
    h.bezierCurveTo(0.45, 0, 0.3, 0.38, 0, 0.18);
    h.bezierCurveTo(-0.3, 0.38, -0.45, 0, 0, -0.3);
    const hg = new THREE.ExtrudeGeometry(h, { depth: 0.06, bevelEnabled: false, curveSegments: 5 });
    for (let i = 0; i < 4; i++) {
      const [px, pz] = place(6.4, 13.2, Math.PI + 0.3, -0.9 + i * 0.6, 0.9);
      k.add(hg, i % 2 ? '#a8582c' : '#c46a35', { x: px, y: 1.15, z: pz, ry: Math.PI + 0.3 });
    }
    void top;
  }
  // autumn trees around the meadow and the rim
  const autumn = ['#d9822b', '#c4512f', '#e0b33a', '#b8692f', '#9aa04a'];
  const busy = (x: number, z: number) =>
    inRect(x, z, -10.5, 2, 8.8, 6.8) || inRect(x, z, -6.4, 10.4, 1.4, 15.2) || inRect(x, z, -17, 3.4, -11.8, 11.8) || inRect(x, z, 4.2, 8.6, 14.2, 12.6) || inRect(x, z, -11, 8.4, -5, 14) || inRect(x, z, 4.6, 11.6, 8.4, 14.8) || Math.hypot(x - food.brezel.x, z - food.brezel.z) < 2.6 || clearM(x, z) || z < -2.4;
  scatter(k, 34, 5, R - 1.3, (x, z) => !busy(x, z) && Math.hypot(x, z) < R - 1.2 && (Math.hypot(x - 0.5, z - 8.4) > 9 || Math.hypot(x, z) > R - 3.5), 2.0).forEach(([x, z]) => leafTree(k, x, z, k.r(0.8, 1.2), k.pick(autumn)));
  for (const [x, z] of [[-1.6, 2.2], [0.4, 6.2], [-4.2, 8.4], [5.4, 7.2], [9.2, 6.6]]) lampPost(k, x, z, 1.9);

  // Ferris wheel
  const wheelPos = new THREE.Vector3(9.4, 0, 10.4);
  const WR = 4.2, hubY = 5.1;
  for (const s of [-1, 1]) {
    k.box(0.16, 5.8, 0.16, wheelPos.x - 1.4, -0.2, wheelPos.z + s * 0.7, '#e8e4dc', { rz: -0.26 });
    k.box(0.16, 5.8, 0.16, wheelPos.x + 1.4, -0.2, wheelPos.z + s * 0.7, '#e8e4dc', { rz: 0.26 });
  }
  k.box(3.6, 0.5, 2.2, wheelPos.x, 0, wheelPos.z, '#c9c2b2');
  const wheel = new THREE.Group();
  wheel.position.set(wheelPos.x, hubY, wheelPos.z);
  {
    const wk = new Kit(3);
    for (const z of [-0.45, 0.45]) {
      wk.add(new THREE.TorusGeometry(WR, 0.08, 4, 40), '#f4f1ea', { z });
      wk.add(new THREE.TorusGeometry(WR * 0.55, 0.05, 4, 28), '#f4f1ea', { z });
    }
    const spoke = new THREE.BoxGeometry(0.05, WR, 0.05);
    spoke.translate(0, WR / 2, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      for (const z of [-0.45, 0.45]) wk.add(spoke, '#e3ded2', { z, rz: a });
      wk.lamp(0.07, -Math.sin(a) * WR, Math.cos(a) * WR, 0.52, i % 2 ? '#ffd27a' : '#ff8a7a', 1.1);
    }
    wk.add(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 10), '#d9b45a', { rx: Math.PI / 2 });
    const g = group(wk, ctx);
    [...g.children].forEach((c) => wheel.add(c));
  }
  const gondolas = (() => {
    const gk = new Kit(2);
    gk.jitter = 0;
    gk.box(0.6, 0.55, 0.55, 0, -0.75, 0, '#ffffff');
    gk.cone(0.45, 0.25, 4, 0, -0.2, 0, '#f4f1ea', { ry: Math.PI / 4 });
    gk.box(0.04, 0.3, 0.04, 0, -0.2, 0, '#444');
    const geo = (gk.build(ctx.mats).children[0] as THREE.Mesh).geometry;
    const n = 12;
    const mesh = new THREE.InstancedMesh(geo, ctx.mats.solid, n);
    const cols = ['#c8402f', '#3d78c4', '#f0b429', '#2fa36b'];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) mesh.setColorAt(i, c.set(cols[i % cols.length]));
    mesh.castShadow = true;
    return mesh;
  })();
  // chain carousel
  const carPos = new THREE.Vector3(-8.0, 0, 11.2);
  k.cyl(0.18, 0.24, 4.4, 8, carPos.x, 0, carPos.z, '#e8e4dc');
  k.cyl(1.2, 1.4, 0.4, 16, carPos.x, 0, carPos.z, '#c9c2b2');
  const carousel = (() => {
    const ck = new Kit(9);
    for (let i = 0; i < 12; i++) {
      const seg = new THREE.ConeGeometry(2.3, 1.0, 2, 1, false, (i / 12) * Math.PI * 2, (Math.PI * 2) / 12);
      ck.add(seg, i % 2 ? '#3d78c4' : '#f4f1ea', { y: 0.5 });
    }
    ck.cone(0.5, 0.7, 10, 0, 0.75, 0, '#f0b429');
    ck.cyl(2.3, 2.3, 0.3, 24, 0, -0.3, 0, '#c8402f');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ck.lamp(0.07, Math.cos(a) * 2.32, -0.15, Math.sin(a) * 2.32, i % 2 ? '#ffd27a' : '#ffffff', 0.9);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r0 = 2.0, r1 = 3.0, y1 = -2.2;
      const x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0;
      const x1 = Math.cos(a) * r1, z1 = Math.sin(a) * r1;
      const len = Math.hypot(r1 - r0, y1 + 0.3);
      const tilt = Math.atan2(r1 - r0, -(y1 + 0.3));
      const chain = new THREE.CylinderGeometry(0.02, 0.02, len, 3);
      chain.translate(0, -len / 2, 0);
      ck.add(chain, '#cfcfcf', { x: x0, y: -0.3, z: z0, ry: -a, rz: tilt });
      ck.box(0.32, 0.08, 0.3, x1, y1 - 0.08, z1, ['#c8402f', '#f0b429', '#2fa36b'][i % 3], { ry: -a });
    }
    const g = group(ck, ctx);
    g.position.set(carPos.x, 4.6, carPos.z);
    return g;
  })();

  pedestal(k, food.brezel.x, food.brezel.z, '#3d78c4');

  const m4 = new THREE.Matrix4();
  return {
    kit: k,
    dynamic: [wheel, gondolas, carousel],
    update: (t) => {
      const a = t * 0.12;
      wheel.rotation.z = a;
      for (let i = 0; i < 12; i++) {
        const ga = a + (i / 12) * Math.PI * 2;
        m4.makeTranslation(wheelPos.x + Math.cos(ga) * WR, hubY + Math.sin(ga) * WR, wheelPos.z);
        gondolas.setMatrixAt(i, m4);
      }
      gondolas.instanceMatrix.needsUpdate = true;
      carousel.rotation.y = -t * 0.9;
    },
    festival: { oktoberfest: new THREE.Vector3(-1.2, 2.6, 7.2) },
    food,
    particles: [{ kind: 'leaves', n: 260, r: R, h: 16, x: 0, z: 0, palette: ['#d9822b', '#c4512f', '#e0b33a', '#b8692f'] }],
    yaw: mYaw,
  };
}

export const CITY_BUILDERS: Record<CityId, (ctx: Ctx) => CityBuild> = { hildesheim, koeln, muenchen };
