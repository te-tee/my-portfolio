/**
 * The three cities, each a round diorama. Local coordinates: y = 0 is the top of the plinth,
 * +z faces the default camera (south). Static parts go into the city's Kit; moving parts
 * (Ferris wheel, carousel, floats, the train) are their own small groups with an update().
 */
import * as THREE from 'three';
import { Kit, haloPoints, type Block, type Bucket, type C } from './kit';
import { fir, gableHouse, hipHouse, hut, lampPost, leafTree, place, plinth, R, timberHouse } from './parts';
import { People, Signs, beerTable, bench, loop, pyramid, shopfront, snowman, stall, standTable, type Person } from './detail';
import type { ParticleKind } from './materials';
import type { CityId } from '@/content/festivals';

export type Ctx = {
  mats: Record<Bucket, THREE.Material>;
  halo: THREE.Material;
};

export type CityBuild = {
  kit: Kit;
  dynamic: THREE.Object3D[];
  /** near: the camera is close enough for the small things (people) to matter */
  update: (t: number, dt: number, near: boolean) => void;
  festival: Record<string, THREE.Vector3>;
  /** landmarks with a story of their own (Bagan) */
  place?: Record<string, THREE.Vector3>;
  food: Record<string, { pos: THREE.Vector3; ry: number }>;
  signs: Signs;
  water?: THREE.BufferGeometry;
  particles: { kind: ParticleKind; n: number; r: number; h: number; x: number; z: number; palette: string[] }[];
  /** preferred camera heading when you arrive */
  yaw: number;
  /** extra things you cannot walk through (hills, plinths) */
  obstacles?: Block[];
};

/** build a small kit into a group, halos included */
export function group(k: Kit, ctx: Ctx) {
  const g = k.build(ctx.mats);
  if (k.halos.length) g.add(haloPoints(k.halos, ctx.halo));
  return g;
}

/** reject-sample free spots for filler buildings and trees */
export function scatter(k: Kit, n: number, minR: number, maxR: number, ok: (x: number, z: number) => boolean, spacing: number, taken: [number, number][] = []) {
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

/** the camera looks at a food from a little to the right of straight in front of its stall */
export const FOOD_CAM = 0.16;
/** keep a clear line of sight from where the camera sits when it looks at a food */
export function corridor(p: THREE.Vector3, yaw: number) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  return (x: number, z: number) => {
    const t = (x - p.x) * dx + (z - p.z) * dz;
    if (t < -1.5 || t > 16) return false;
    const px = p.x + dx * t, pz = p.z + dz * t;
    return Math.hypot(x - px, z - pz) < 2.4 + t * 0.12;
  };
}

export const inRect = (x: number, z: number, x0: number, z0: number, x1: number, z1: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

/* ============================================================== Hildesheim · winter */
function hildesheim(_ctx: Ctx): CityBuild {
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
    k.cyl(6.4, 7.4, 1.1, 28, cx, 0, cz, '#e6ecef');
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
  const hutFront: { x: number; z: number; ry: number; text: string }[] = [];
  const signs = new Signs();
  const people: Person[] = [];
  const coats = ['#2b3a55', '#7a2e2e', '#3f5a3c', '#5b4636', '#1f2328', '#8a6a4a', '#c9b79a', '#34495e', '#6d2f4f', '#a33b2f'];
  const knit = ['#c0392b', '#f4f1ea', '#2f6b4f', '#f0b429', '#3d78c4', null, null];
  const hutText = ['Glühwein', 'Gebrannte Mandeln', 'Lebkuchen', 'Kunsthandwerk', 'Kerzen', 'Crêpes', 'Kartoffelpuffer', 'Holzspielzeug', 'Glühwein', 'Schmuck', 'Honig'];
  const N = 11;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + Math.PI * 0.18 + (i / (N - 1)) * Math.PI * 1.64 - Math.PI * 0.0;
    const ang = a + Math.PI; // start on the left, go round the back to the right, leave the south open
    const hx = tree.x + Math.cos(ang + Math.PI / 2) * 6.6;
    const hz = tree.z - Math.sin(ang + Math.PI / 2) * 4.6 - 0.2;
    if (hz > 6.2) continue;
    const ry = Math.atan2(tree.x - hx, tree.z - hz);
    const { top: t } = hut(k, hx, hz, ry, { sign: ['#9b2f2b', '#2f6b4f', '#8a5a2b'][i % 3], text: hutText[i], signs });
    huts.push(t);
    hutFront.push({ x: hx, z: hz, ry, text: hutText[i] });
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
  // the two food stalls at the front of the market
  const brat = stall(k, signs, -3.4, 7.7, 0, { sign: 'Bratwurst', awning: ['#9b2f2b', '#f4f1ea'], snow: true, goods: ['#8e4a2a', '#d9a25a', '#e5b21c', '#f4efe2'] });
  const stol = stall(k, signs, 4.6, 7.7, 0, { sign: 'Christstollen', awning: ['#2f6b4f', '#f4f1ea'], snow: true, goods: ['#f6f2ea', '#e3b56a', '#c46a35', '#fbf9f4'] });
  // the grill on the Bratwurst counter
  {
    const [gx, gz] = place(-3.4, 7.7, 0, 0.85, 0.63);
    k.box(0.8, 0.12, 0.4, gx, 1.0, gz, '#26292d');
    k.box(0.7, 0.03, 0.3, gx, 1.12, gz, '#ff7a3a', {}, 'lamp');
    for (let i = 0; i < 4; i++) k.add(new THREE.CapsuleGeometry(0.035, 0.24, 3, 6), '#8e4a2a', { x: gx - 0.24 + i * 0.16, y: 1.18, z: gz, rx: Math.PI / 2 }, 'solid', true);
    k.halo(gx, 1.2, gz, '#ff8a4a', 1.4);
  }
  const food = { bratwurst: { pos: brat.food, ry: 0 }, stollen: { pos: stol.food, ry: 0 } };
  people.push({ ...brat.vendor, cloth: '#f4f1ea', hat: '#f4f1ea' }, { ...stol.vendor, cloth: '#9b2f2b', hat: '#f4f1ea' });
  for (const st of [brat, stol])
    for (let i = 0; i < 3; i++) {
      const [px, pz] = st.customer(i);
      people.push({ x: px, z: pz, ry: Math.PI, cloth: k.pick(coats), hat: k.pick(knit) });
    }
  // the Christmas pyramid, turning slowly
  const pyr = pyramid(k, 8.4, 3.4);
  // customers at the huts, people round the tree, high tables
  hutFront.forEach((h) => {
    const n = h.text === 'Glühwein' ? 4 : k.rand() < 0.7 ? 2 : 1;
    for (let j = 0; j < n; j++) {
      const [px, pz] = place(h.x, h.z, h.ry, -0.6 + j * (1.2 / Math.max(1, n - 1)) + k.r(-0.1, 0.1), 1.25 + k.r(0, 0.35));
      people.push({ x: px, z: pz, ry: h.ry + Math.PI, cloth: k.pick(coats), hat: k.pick(knit) });
    }
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const px = tree.x + Math.cos(a) * 4.0, pz = tree.z + Math.sin(a) * 3.3;
    if (pz > 4.2 && Math.abs(px - tree.x) < 1.5) continue;
    people.push({ x: px, z: pz, ry: Math.atan2(tree.x - px, tree.z - pz), cloth: k.pick(coats), hat: k.pick(knit) });
  }
  for (const [tx, tz] of [[-6.2, 3.6], [-5.4, 5.8], [3.4, 12.5]]) {
    standTable(k, tx, tz, k.pick(['#9b2f2b', '#2f6b4f']));
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2 + k.r(0, 1);
      people.push({ x: tx + Math.cos(a) * 0.55, z: tz + Math.sin(a) * 0.55, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), cloth: k.pick(coats), hat: k.pick(knit) });
    }
  }
  // strollers on the street in front of the stalls and past the Rathaus
  const walkA = loop([[-8.4, 10.3], [6.0, 10.3], [6.0, 11.1], [-8.4, 11.1]]);
  for (let i = 0; i < 18; i++) people.push({ x: 0, z: 0, path: walkA, speed: 0.01 + k.r(0, 0.004), cloth: k.pick(coats), hat: k.pick(knit) });
  // a snowman with two children, benches, a café and a bookshop on the square
  snowman(k, -6.9, 9.4);
  people.push({ x: -6.2, z: 9.0, ry: -1.2, cloth: '#f0b429', hat: '#c0392b', s: 0.62 }, { x: -7.5, z: 8.8, ry: 1.0, cloth: '#3d78c4', hat: '#f4f1ea', s: 0.58 });
  bench(k, -1.4, 12.6, Math.PI);
  people.push({ x: -1.7, z: 12.55, ry: Math.PI, cloth: '#5b4636', hat: '#f4f1ea', sit: true }, { x: -1.0, z: 12.55, ry: Math.PI, cloth: '#7a2e2e', sit: true });
  shopfront(k, signs, 8.4, 9.4, Math.PI, 2.6, 'Café', '#2f6b4f');
  shopfront(k, signs, 7.6, -6.05, 0, 2.6, 'Buchhandlung', '#7a2e2e');
  shopfront(k, signs, 3.6, -6.15, 0, 3.4, 'Bäckeramtshaus', '#2f4a5a');
  const crowd = new People(people, _ctx.mats.solid, k.rand);
  // filler: houses on the east and south edges, firs on the rim
  const hYaw = 0.12;
  const clearH = [corridor(brat.food, FOOD_CAM), corridor(stol.food, FOOD_CAM)];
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

  const grill = place(-3.4, 7.7, 0, 0.85, 0.63);
  const pyrG = group(pyr, _ctx);
  pyrG.position.set(8.4, 0, 3.4);
  return {
    kit: k,
    signs,
    dynamic: [crowd.group, pyrG],
    update: (t, _dt, near) => {
      pyrG.rotation.y = t * 0.35;
      if (near) crowd.update(t);
    },
    festival: { weihnachtsmarkt: new THREE.Vector3(tree.x, 3.2, tree.z) },
    food,
    particles: [
      { kind: 'snow', n: 900, r: R + 2, h: 26, x: 0, z: 0, palette: ['#ffffff', '#f1f6fb', '#e8f0f7'] },
      { kind: 'smoke', n: 30, r: 0.3, h: 3.4, x: grill[0], z: grill[1], palette: ['#d7dde0', '#c8cfd3'] },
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
  // the crowd along both sides: red and white, the colours of Cologne, plus costumes and jester caps
  const signs = new Signs();
  const crowdCols = ['#d42f3a', '#f4f1ea', '#d42f3a', '#f4f1ea', '#f0b429', '#3a7bd5', '#2fa36b', '#8e44ad', '#2b3a55', '#5b4636'];
  const caps = ['#d42f3a', '#f4f1ea', '#f0b429', '#2fa36b', null, null, null];
  const people: Person[] = [];
  for (let i = 2; i < rp.length - 2; i++) {
    const a = rp[i - 1], b = rp[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    const nx = -dz / l, nz = dx / l;
    for (const s of [-1, 1])
      for (let row = 0; row < 2; row++) {
        if (k.rand() < 0.25) continue;
        const off = 1.75 + row * 0.42 + k.r(-0.08, 0.08);
        const px = rp[i].x + nx * off * s + k.r(-0.15, 0.15), pz = rp[i].z + nz * off * s + k.r(-0.15, 0.15);
        people.push({ x: px, z: pz, ry: Math.atan2(rp[i].x - px, rp[i].z - pz), cloth: k.pick(crowdCols), hat: k.pick(caps), s: k.rand() < 0.12 ? 0.62 : undefined });
      }
  }
  // the Funken: a marching band in red and white, right behind the first float
  for (let row = 0; row < 4; row++)
    for (let col = -1; col <= 1; col++) people.push({ x: 0, z: 0, path: route, speed: 0.018, u: 0.968 - row * 0.011, off: col * 0.55, fade: true, cloth: '#c0392b', hat: '#f4f1ea', s: 1 });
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
  const bak = stall(k, signs, -9.2, 10.4, 0, { sign: 'Bäckerei', awning: ['#d42f3a', '#f4f1ea'], wood: '#8a6a4a', roof: '#5d4a40', goods: ['#c9853c', '#e0b33a', '#f6f2ea', '#b3243a'] });
  const food = { berliner: { pos: bak.food, ry: 0 } };
  const clearK = corridor(bak.food, FOOD_CAM);
  const koel = stall(k, signs, -13.4, 8.9, Math.PI, { sign: 'Kölsch', awning: ['#f4f1ea', '#3a7bd5'], goods: ['#f2e2a0', '#f2e2a0', '#3a7bd5'] });
  const kiosk = stall(k, signs, 3.6, 12.6, -Math.PI / 2, { sign: 'Büdchen', w: 2.0, d: 1.4, awning: ['#2fa36b', '#f4f1ea'], goods: ['#d42f3a', '#f0b429', '#3a7bd5', '#f4f1ea'] });
  people.push({ ...bak.vendor, cloth: '#f4f1ea', hat: '#f4f1ea' }, { ...koel.vendor, cloth: '#3a7bd5' }, { ...kiosk.vendor, cloth: '#5b4636' });
  for (const [st, n] of [[bak, 3], [koel, 4], [kiosk, 2]] as const)
    for (let i = 0; i < n; i++) {
      const [px, pz] = st.customer(i);
      people.push({ x: px, z: pz, ry: st.ry + Math.PI, cloth: k.pick(crowdCols), hat: k.pick(caps) });
    }
  for (const [tx, tz] of [[-12.2, 6.6], [-14.8, 6.8]]) {
    standTable(k, tx, tz, '#3a7bd5');
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2 + k.r(0, 1);
      people.push({ x: tx + Math.cos(a) * 0.55, z: tz + Math.sin(a) * 0.55, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), cloth: k.pick(crowdCols), hat: k.pick(caps) });
    }
  }
  // strollers in front of the cathedral
  const plaza = loop([[-9, -1.1], [5.5, -1.1], [5.5, -0.5], [-9, -0.5]]);
  for (let i = 0; i < 14; i++) people.push({ x: 0, z: 0, path: plaza, speed: 0.009 + k.r(0, 0.004), cloth: k.pick(crowdCols), hat: k.pick(caps) });
  const shopNames = ['Café', 'Brauhaus', 'Kostüme', 'Apotheke', 'Blumen', 'Kamelle', 'Eis', 'Brauhaus'];
  const reserved = (x: number, z: number) =>
    clearK(x, z) ||
    Math.hypot(x + 13.4, z - 8.9) < 2.6 ||
    Math.hypot(x - 3.6, z - 12.6) < 2.2 ||
    inRect(x, z, -16, 5.8, -11, 7.8) ||
    inRect(x, z, -10, -1.8, 7, 0.2) ||
    inRect(x, z, -10, -12, 7, -1.2) || inRect(x, z, -1, -18, 7, -9.5) || inRect(x, z, 0.5, 1.5, 9, 15) || x > rx0 - 1.2 || nearRoute(x, z, 3.0) || Math.hypot(x, z) > R - 1.5 || Math.hypot(x + 9.2, z - 10.2) < 2.4;
  const blocks = scatter(k, 26, 2, R - 2, (x, z) => !reserved(x, z), 3.1);
  let shop = 0;
  blocks.forEach(([x, z]) => {
    const ry = Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2);
    if (k.rand() < 0.2) return leafTree(k, x, z, k.r(0.8, 1.1), '#7d9a5a');
    const w = k.r(2.2, 2.8), d = k.r(2.6, 3.4);
    gableHouse(k, x, z, ry, w, d, k.r(3.0, 5.0), k.pick(['#e9e3d6', '#d9d2c4', ...pastel.slice(0, 4)]), k.pick(['#4f5559', '#5d4a40', '#b5543c']), { roofH: 1.6 });
    if (nearRoute(x, z, 6.5) || k.rand() < 0.35) {
      const [sx, sz] = place(x, z, ry, 0, d / 2);
      shopfront(k, signs, sx, sz, ry, w, shopNames[shop++ % shopNames.length], k.pick(['#d42f3a', '#2fa36b', '#3a7bd5', '#f0b429']));
    }
  });
  for (const [x, z] of [[-6, 2.2], [-0.8, 4.6], [1.4, 9.4], [-4, 10.6], [-12, 1.6], [-12, 5.8]]) lampPost(k, x, z);
  const crowd = new People(people, ctx.mats.solid, k.rand);
  // a Rhine cruiser going up and down the river
  const boat = (() => {
    const bk = new Kit(61);
    bk.box(0.95, 0.35, 3.8, 0, 0, 0, '#f4f4f0');
    bk.cone(0.48, 0.7, 4, 0, 0.0, 2.2, '#f4f4f0', { rx: Math.PI / 2, ry: Math.PI / 4, sy: 1 });
    bk.box(0.75, 0.42, 2.4, 0, 0.35, -0.2, '#f4f4f0');
    bk.box(0.6, 0.3, 1.0, 0, 0.77, 0.2, '#e9e3d6');
    bk.box(0.97, 0.06, 3.82, 0, 0.3, 0, '#2b5f8a');
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bk.win(0.22, 0.16, s * 0.385, 0.48, -1.2 + i * 0.4, s * Math.PI / 2, '#ffe2a6', true);
    bk.cyl(0.03, 0.03, 0.6, 4, 0, 0.77, -1.2, '#333');
    bk.box(0.02, 0.18, 0.3, 0, 1.2, -1.05, '#d42f3a');
    return group(bk, ctx);
  })();
  boat.position.set(11.6, 0.08, 0);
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
  return {
    kit: k,
    signs,
    dynamic: [train, crowd.group, boat, ...floats],
    update: (t, _dt, near) => {
      // the boat cruises upstream on one side and back on the other
      const bu = (t * 0.02) % 1;
      const up = bu < 0.5;
      const v = up ? bu / 0.5 : (bu - 0.5) / 0.5;
      const ez = -13 + 26 * (v * v * (3 - 2 * v));
      boat.position.set(up ? 10.6 : 12.6, 0.08, up ? -ez : ez);
      boat.rotation.y = up ? Math.PI : 0;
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
      if (near) crowd.update(t);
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
  const signs = new Signs();
  const people: Person[] = [];
  const tracht = ['#2f5d3f', '#9b2f2b', '#3d78c4', '#6b4a30', '#f4f1ea', '#e7c58b', '#5b4636', '#c46a8a', '#2b3a55'];
  const hats = ['#2f4a3a', null, null, null, '#6b4a30'];
  const brez = stall(k, signs, 2.8, 8.2, 0.2, { sign: 'Brezn', awning: ['#3d78c4', '#f4f1ea'], goods: ['#7b3f1b', '#8e4a22', '#f4f1ea', '#d9a866'] });
  const hendl = stall(k, signs, -1.6, 8.2, -0.1, { sign: 'Hendl', awning: ['#c8402f', '#f4f1ea'], goods: ['#c9853c', '#e0b33a', '#f4f1ea'] });
  const food = { brezel: { pos: brez.food, ry: 0.2 } };
  const clearM = corridor(brez.food, 0.2 + FOOD_CAM);
  people.push({ ...brez.vendor, cloth: '#f4f1ea', hat: '#3d78c4' }, { ...hendl.vendor, cloth: '#f4f1ea' });
  for (const st of [brez, hendl])
    for (let i = 0; i < 3; i++) {
      const [px, pz] = st.customer(i);
      people.push({ x: px, z: pz, ry: st.ry + Math.PI, cloth: k.pick(tracht), hat: k.pick(hats) });
    }
  // pretzels hanging on a stand beside the stall
  {
    const [sx, sz] = brez.front(1.75, -0.6);
    k.cyl(0.04, 0.04, 2.0, 5, sx, 0, sz, '#5e3f28');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.add(new THREE.TorusGeometry(0.16, 0.05, 5, 10), '#7b3f1b', { x: sx + Math.cos(a) * 0.24, y: 1.2 + (i % 2) * 0.35, z: sz + Math.sin(a) * 0.24, ry: -a });
    }
  }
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
  const north = (x: number, z: number) => z < -2.4 && Math.abs(z + 5.65) > 1.1 && !inRect(x, z, -11.5, -14.5, 8, -5.8) && Math.hypot(x - 4.2, z + 3) > 1.8 && Math.hypot(x, z) < R - 2;
  scatter(k, 16, 4, R - 2, north, 3.2).forEach(([x, z]) => {
    const ry = Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2);
    if (k.rand() < 0.25) return leafTree(k, x, z, k.r(0.8, 1.1), k.pick(['#d9822b', '#c4512f', '#e0b33a']));
    const w = k.r(2.4, 3.2), d = k.r(2.4, 3.2);
    hipHouse(k, x, z, ry, w, d, k.r(3, 4.6), k.pick(plaster), '#b5543c');
    if (k.rand() < 0.6) {
      const [sx, sz] = place(x, z, ry, 0, d / 2);
      shopfront(k, signs, sx, sz, ry, w, k.pick(['Café', 'Trachten', 'Metzgerei', 'Bäckerei', 'Wirtshaus', 'Apotheke']), k.pick(['#3d78c4', '#2f5d3f', '#9b2f2b']));
    }
  });

  // the Wiesn: three beer tents
  const tent = (x: number, z: number, ry: number, w: number, d: number, stripe: C, name: string) => {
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
    [px, pz] = place(x, z, ry, 0, d / 2 + 0.56);
    signs.add(name, 2.1, 0.44, px, 2.85, pz, ry, stripe as string, '#ffffff');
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
  tent(-6.4, 4.4, 0, 7.4, 3.8, '#3d78c4', 'Festzelt');
  tent(4.8, 3.2, 0.06, 6.6, 3.6, '#c8402f', 'Festhalle');
  tent(-2.6, 12.6, Math.PI + 0.05, 6.4, 3.4, '#3d78c4', 'Bierzelt');
  // the beer garden: long tables, everyone seated, a brass band on a little stage
  for (const [tx, tz] of [[-8.6, 7.3], [-5.4, 7.3], [6.2, 6.1]]) {
    for (const seat of beerTable(k, tx, tz, 0)) if (k.rand() < 0.8) people.push({ ...seat, cloth: k.pick(tracht), hat: k.pick(hats), sit: true });
  }
  {
    const bx = -12.2, bz = 1.4;
    k.cyl(1.4, 1.5, 0.4, 12, bx, 0, bz, '#a87a50');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.cyl(0.05, 0.05, 2.2, 5, bx + Math.cos(a) * 1.3, 0.4, bz + Math.sin(a) * 1.3, '#f4f1ea');
    }
    k.cone(1.7, 0.9, 12, bx, 2.6, bz, '#3d78c4');
    k.cone(0.3, 0.4, 8, bx, 3.4, bz, '#f4f1ea');
    for (let i = 0; i < 5; i++) {
      const a = -1.2 + i * 0.6;
      const px = bx + Math.sin(a) * 0.8, pz = bz + Math.cos(a) * 0.8;
      people.push({ x: px, z: pz, ry: a, cloth: i % 2 ? '#6b4a30' : '#2f5d3f', hat: '#2f4a3a' });
      k.cyl(0.07, 0.11, 0.3, 6, px + Math.sin(a) * 0.2, 0.75, pz + Math.cos(a) * 0.2, '#e0b33a', { rx: 0.6 });
    }
  }
  // brewery dray: two horses and a wagon of barrels
  {
    const wx = 11.6, wz = 2.4, ry = Math.PI / 2 + 0.2;
    const at = (lx: number, lz: number) => place(wx, wz, ry, lx, lz);
    let [px, pz] = at(0, 0);
    k.box(1.2, 0.35, 2.2, px, 0.45, pz, '#7b5234', { ry });
    for (const [lx, lz] of [[-0.62, -0.7], [0.62, -0.7], [-0.62, 0.7], [0.62, 0.7]]) {
      [px, pz] = at(lx, lz);
      k.cyl(0.32, 0.32, 0.08, 10, px, 0.32, pz, '#3b2a20', { rz: Math.PI / 2, ry });
    }
    for (let i = 0; i < 4; i++) {
      [px, pz] = at(i % 2 ? 0.28 : -0.28, i < 2 ? -0.5 : 0.5);
      k.cyl(0.26, 0.26, 0.55, 10, px, 0.8, pz, '#a0682f', { rx: Math.PI / 2, ry });
    }
    for (const s of [-1, 1]) {
      [px, pz] = at(s * 0.35, 2.0);
      k.box(0.36, 0.45, 1.05, px, 0.6, pz, '#4a3224', { ry });
      for (const [lx, lz] of [[-0.12, -0.4], [0.12, -0.4], [-0.12, 0.4], [0.12, 0.4]]) {
        const [qx, qz] = at(s * 0.35 + lx, 2.0 + lz);
        k.box(0.08, 0.6, 0.08, qx, 0, qz, '#3b2a20', { ry });
      }
      [px, pz] = at(s * 0.35, 2.6);
      k.box(0.24, 0.5, 0.3, px, 0.85, pz, '#4a3224', { ry, rx: -0.5 });
      k.box(0.2, 0.06, 0.05, px, 1.05, pz, '#f4f1ea', { ry });
    }
    [px, pz] = at(0, 0.9);
    people.push({ x: px, z: pz, ry: ry, cloth: '#2b3a55', hat: '#2f4a3a', sit: true });
  }
  // strollers: along the front of the tents and through the old town
  const wiesn = loop([[-9.6, 0.5], [9.0, 0.5], [9.0, 1.0], [-9.6, 1.0]]);
  const town = loop([[-12, -5.9], [7, -5.9], [7, -5.4], [-12, -5.4]]);
  for (let i = 0; i < 18; i++) people.push({ x: 0, z: 0, path: wiesn, speed: 0.008 + k.r(0, 0.004), cloth: k.pick(tracht), hat: k.pick(hats) });
  for (let i = 0; i < 12; i++) people.push({ x: 0, z: 0, path: town, speed: 0.008 + k.r(0, 0.004), cloth: k.pick(tracht), hat: k.pick(hats) });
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
    const { top } = hut(k, 6.4, 13.2, Math.PI + 0.3, { roof: '#c8402f', wood: '#8a5a32', sign: '#a8582c', w: 2.4, text: 'Lebkuchenherzen', signs });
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
    inRect(x, z, -10.5, 2, 8.8, 6.8) || inRect(x, z, -6.4, 10.4, 1.4, 15.2) || inRect(x, z, -17, 3.4, -11.8, 11.8) || inRect(x, z, 4.2, 8.6, 14.2, 12.6) || inRect(x, z, -11, 8.4, -5, 14) || inRect(x, z, 4.6, 11.6, 8.4, 14.8) || Math.hypot(x - food.brezel.pos.x, z - food.brezel.pos.z) < 2.6 || Math.hypot(x + 1.6, z - 8.6) < 2.4 || Math.hypot(x + 12.2, z - 1.4) < 2.4 || Math.hypot(x - 11.6, z - 2.8) < 3 || (z > -0.2 && z < 1.8) || inRect(x, z, -10.5, 6.4, -3.8, 8.4) || inRect(x, z, 4.6, 5.2, 7.8, 7.0) || clearM(x, z) || z < -2.4;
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

  const crowd = new People(people, ctx.mats.solid, k.rand);
  const m4 = new THREE.Matrix4();
  return {
    kit: k,
    signs,
    dynamic: [wheel, gondolas, carousel, crowd.group],
    update: (t, _dt, near) => {
      if (near) crowd.update(t);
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

export const CITY_BUILDERS: Partial<Record<CityId, (ctx: Ctx) => CityBuild>> = { hildesheim, koeln, muenchen };
