/**
 * Singapore: the island, and three districts set out along its south side: Chinatown at
 * Chinese New Year, Geylang Serai at Hari Raya, and Marina Bay with its towers and the Merlion.
 */
import * as THREE from 'three';
import { Kit, type C } from './kit';
import { lampPost, place, plinth, R } from './parts';
import { People, Signs, stall, standTable, type Person } from './detail';
import { group, type CityBuild, type Ctx } from './cities';
import { inside, projection, ribbon, slab, type Avoid, type CountryDef, type MapBuild } from './map';
import { Traffic, beam, block, lanterns, lathe, palm, path, road, rod, shadeTree, shophouse, vehicle } from './asia';

const toXZ = projection(103.82, 1.35, 500);

const COAST: [number, number][] = [
  [103.605, 1.31], [103.64, 1.36], [103.68, 1.42], [103.73, 1.45], [103.78, 1.455], [103.82, 1.47], [103.86, 1.445], [103.9, 1.43],
  [103.95, 1.4], [103.99, 1.41], [104.03, 1.39], [104.04, 1.35], [103.99, 1.33], [103.94, 1.31], [103.9, 1.3], [103.87, 1.28],
  [103.86, 1.265], [103.83, 1.26], [103.8, 1.265], [103.76, 1.28], [103.72, 1.3], [103.68, 1.3], [103.64, 1.29],
];

function buildSingapore(avoid: Avoid): MapBuild {
  const outline = COAST.map(([lo, la]) => toXZ(lo, la));
  const land = slab(outline, '#a8c48e', '#6f7f5e');
  const rivers = [
    ribbon([[103.84, 1.4], [103.85, 1.37], [103.87, 1.33], [103.88, 1.31]].map(([lo, la]) => new THREE.Vector2(...toXZ(lo, la))), 0.9, 0.06),
    ribbon([[103.73, 1.38], [103.72, 1.34], [103.7, 1.31]].map(([lo, la]) => new THREE.Vector2(...toXZ(lo, la))), 0.8, 0.06),
  ];
  const kit = new Kit(17);
  const free = (x: number, z: number, pad = 0) => inside(x, z, outline) && avoid.every((a) => Math.hypot(x - a.x, z - a.z) > a.r + pad);
  // the green heart of the island: forest round the reservoirs
  const [fx, fz] = toXZ(103.8, 1.37);
  for (let i = 0; i < 260; i++) {
    const a = kit.r(0, Math.PI * 2), r = Math.sqrt(kit.rand()) * 26;
    const x = fx + Math.cos(a) * r, z = fz + Math.sin(a) * r * 0.7;
    if (!free(x, z, 2)) continue;
    kit.sphere(kit.r(1.2, 2.2), x, 0.8, z, kit.pick(['#4f8a45', '#5e9a4a', '#447c3d']), 0, { sy: 0.8 });
  }
  for (const [lo, la, rx, rz] of [[103.8, 1.37, 7, 3.5], [103.82, 1.395, 5, 2.4]] as [number, number, number, number][]) {
    const [x, z] = toXZ(lo, la);
    kit.cyl(1, 1, 0.08, 18, x, 0, z, '#6aa8c8', { sx: rx, sz: rz });
  }
  // housing estates: clusters of tall white blocks with coloured crowns
  const towns: [number, number][] = [[103.7, 1.34], [103.76, 1.44], [103.85, 1.37], [103.94, 1.35], [103.9, 1.4], [103.74, 1.39], [103.96, 1.37]];
  for (const [lo, la] of towns) {
    const [tx, tz] = toXZ(lo, la);
    for (let i = 0; i < 16; i++) {
      const x = tx + kit.r(-8, 8), z = tz + kit.r(-6, 6);
      if (!free(x, z, 2)) continue;
      const h = kit.r(3, 7);
      kit.box(1.6, h, 1.0, x, 0, z, '#eceae4', { ry: kit.pick([0, Math.PI / 2]) });
      kit.box(1.7, 0.3, 1.1, x, h, z, kit.pick(['#d9534a', '#3a7bd5', '#2f9e5b', '#f0b429']));
      kit.win(1.2, h * 0.7, x, h * 0.15, z + 0.52, 0, '#ffe2a6', kit.rand() < 0.6);
    }
    for (let i = 0; i < 18; i++) {
      const x = tx + kit.r(-10, 10), z = tz + kit.r(-8, 8);
      if (free(x, z, 1)) kit.sphere(kit.r(0.6, 1.0), x, 0.6, z, kit.pick(['#5e9a4a', '#6aa850']), 0);
    }
  }
  // Changi: a runway and a control tower
  const [cx, cz] = toXZ(103.99, 1.36);
  kit.box(3, 0.06, 26, cx, 0, cz, '#8a8a86', { ry: -0.35 });
  kit.cyl(0.4, 0.5, 5, 8, cx + 5, 0, cz + 2, '#e9e6de');
  kit.cyl(1.0, 0.7, 0.9, 8, cx + 5, 5, cz + 2, '#bcd2e0');
  kit.lamp(0.2, cx + 5, 6.1, cz + 2, '#ff5a4a', 2);
  return { land, rivers, kit, outline };
}

/* ------------------------------------------------------------------ helpers */

const PASTEL = ['#f3c6a5', '#bfe0d0', '#f6dfa0', '#c9d8f0', '#f2b8b8', '#d8c8ec', '#f7efe0', '#a8d8c8'];
const SHUTTER = ['#2f6b4f', '#3a6fa8', '#8a3a2a', '#5a8a4a', '#2c3e50'];
const OUTFIT = ['#e3342f', '#f4f1ea', '#3a7bd5', '#2c3038', '#f0b429', '#2f9e5b', '#e8a0b0', '#7a5a9a'];

/** Chinese roof: a hipped roof with the corners turned up */
function chineseRoof(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number, tile: C, edge: C = '#e8b730', ry = 0) {
  k.pyramid(w, d, h, x, y, z, tile, ry);
  k.box(w * 0.5, 0.08, 0.08, x, y + h * 0.98, z, edge, { ry });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [px, pz] = place(x, z, ry, (sx * w) / 2, (sz * d) / 2);
    k.cone(0.07, 0.4, 4, px, y - 0.08, pz, edge, { rz: -sx * 0.9, rx: sz * 0.9 });
  }
}

function people(k: Kit, list: Person[], n: number, x: number, z: number, r: number, o: Partial<Person> = {}) {
  for (let i = 0; i < n; i++) {
    const a = k.r(0, Math.PI * 2), rr = Math.sqrt(k.rand()) * r;
    list.push({ x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr, ry: k.r(0, 6.28), cloth: k.pick(OUTFIT), ...o });
  }
}

/** a row of shophouses along local +x, facing ry */
function row(k: Kit, signs: Signs, x0: number, z0: number, ry: number, n: number, names: string[] = []) {
  let lx = 0;
  for (let i = 0; i < n; i++) {
    const w = k.r(1.7, 2.3);
    const [x, z] = place(x0, z0, ry, lx + w / 2, 0);
    shophouse(k, signs, x, z, ry, w, 3.2, { floors: k.rand() < 0.3 ? 3 : 2, wall: k.pick(PASTEL), shutter: k.pick(SHUTTER), sign: names[i], signBg: '#8a1f1a', signFg: '#f6e0a0', roof: '#b6553a' });
    lx += w + 0.02;
  }
  return lx;
}

/* ============================================================== Chinatown */
function chinatown(ctx: Ctx): CityBuild {
  const k = new Kit(61);
  const signs = new Signs();
  plinth(k, '#d6d0c4', '#8f8b82', '#efebe2');
  const folk: Person[] = [];
  const asphalt = '#6d6a66';
  // South Bridge Road (north–south) and the pedestrian streets
  road(k, [[7.2, -21], [7.2, 21]], 2.4, asphalt);
  road(k, [[-21, -3.2], [6, -3.2]], 1.6, '#c9bfb0');
  road(k, [[-21, 3.6], [6, 3.6]], 1.6, '#c9bfb0');
  // shophouse rows lining Pagoda Street and Temple Street
  const names = ['Kopi', 'Bak Kwa', 'Herbs', 'Tailor', 'Dim Sum', 'Tea', 'Clogs', 'Lanterns', 'Noodles', 'Silk'];
  row(k, signs, -17.5, -6.2, 0, 10, names);
  // south side of Pagoda St faces north, north side of Temple St faces south
  {
    let lx = 0;
    for (let i = 0; i < 9; i++) {
      const w = k.r(1.7, 2.2);
      shophouse(k, signs, 4.6 - lx - w / 2, -0.2, Math.PI, w, 3.0, { wall: k.pick(PASTEL), shutter: k.pick(SHUTTER), sign: names[(i + 3) % names.length], signBg: '#8a1f1a', signFg: '#f6e0a0' });
      lx += w + 0.02;
    }
    lx = 0;
    for (let i = 0; i < 8; i++) {
      const w = k.r(1.7, 2.2);
      shophouse(k, signs, -16 + lx + w / 2, 6.8, Math.PI, w, 3.0, { floors: 3, wall: k.pick(PASTEL), shutter: k.pick(SHUTTER), sign: names[(i + 6) % names.length], signBg: '#8a1f1a', signFg: '#f6e0a0' });
      lx += w + 0.02;
    }
  }
  // lanterns over both streets
  for (let i = 0; i < 8; i++) {
    const x = -16 + i * 2.6;
    lanterns(k, [x, 2.4, -4.6], [x, 2.4, -1.8], 4, 0.3);
    lanterns(k, [x, 2.4, 2.2], [x, 2.4, 5.0], 4, 0.3);
  }
  // Buddha Tooth Relic Temple: tall, red, with layered roofs
  {
    const x = -7.5, z = -13.4;
    k.box(8.4, 0.3, 5.6, x, 0, z, '#d8d0c0');
    k.box(7.4, 2.4, 4.6, x, 0.3, z, '#9a2a22');
    for (let i = 0; i < 6; i++) k.win(0.5, 0.9, x - 2.8 + i * 1.12, 1.0, z + 2.32, 0, '#ffcf6a', true);
    chineseRoof(k, x, 2.7, z, 8.4, 5.6, 0.6, '#3a3634');
    k.box(6.0, 1.6, 3.8, x, 3.25, z, '#9a2a22');
    for (let i = 0; i < 5; i++) k.win(0.4, 0.7, x - 2.2 + i * 1.1, 3.6, z + 1.92, 0, '#ffcf6a', true);
    chineseRoof(k, x, 4.85, z, 7.0, 4.8, 0.55, '#3a3634');
    k.box(4.2, 1.3, 2.8, x, 5.35, z, '#9a2a22');
    chineseRoof(k, x, 6.65, z, 5.2, 3.6, 1.0, '#3a3634');
    for (let i = 0; i < 5; i++) k.lamp(0.14, x - 2.4 + i * 1.2, 2.5, z + 2.6, '#ff4a3a', 1.2);
    k.box(2.0, 1.4, 0.9, x, 0.3, z + 2.7, '#b8322a');
    chineseRoof(k, x, 1.7, z + 2.7, 2.6, 1.3, 0.45, '#3a3634');
  }
  // Sri Mariamman Temple: the gopuram, a tower of painted figures
  {
    const x = 1.2, z = -12.6;
    k.box(6.4, 1.3, 4.2, x, 0, z, '#f1ebdd');
    for (let i = 0; i < 6; i++) k.cone(0.12, 0.3, 4, x - 3 + i * 1.2, 1.3, z + 2.1, '#e8b730');
    let y = 1.3;
    const gw = 3.2;
    k.box(gw, 1.6, 1.6, x, 0, z + 2.3, '#e9dcc0');
    k.box(1.0, 1.2, 0.05, x, 0, z + 3.11, '#4a2a1a');
    y = 1.6;
    for (let i = 0; i < 6; i++) {
      const w = gw * (1 - i * 0.12), d = 1.6 * (1 - i * 0.08);
      k.box(w, 0.6, d, x, y, z + 2.3, i % 2 ? '#f2d8a8' : '#e8c890');
      for (let j = 0; j < Math.round(w / 0.32); j++) k.box(0.14, 0.28, 0.06, x - w / 2 + 0.18 + j * 0.32, y + 0.16, z + 2.3 + d / 2 + 0.02, k.pick(['#3a7bd5', '#e3342f', '#2f9e5b', '#f0b429', '#e8a0b0', '#7a5a9a']));
      y += 0.6;
    }
    k.add(new THREE.CapsuleGeometry(0.35, 1.1, 4, 10), '#e8b730', { x, y: y + 0.25, z: z + 2.3, rz: Math.PI / 2, sz: 0.8 });
    for (let i = 0; i < 5; i++) k.cone(0.06, 0.32, 5, x - 0.6 + i * 0.3, y + 0.5, z + 2.3, '#e8b730');
  }
  // Lunar New Year: the big lantern centrepiece on the square, oranges, the lion dance
  const SQ = { x: -2.6, z: 12.6 };
  k.box(10, 0.04, 6.4, SQ.x, 0, SQ.z, '#cfc6b6');
  {
    const { x, z } = SQ;
    k.add(new THREE.SphereGeometry(1.1, 18, 12), '#e3342f', { x: x - 3.4, y: 2.0, z: z - 1.6, sy: 0.9 }, 'lamp');
    k.halo(x - 3.4, 2.0, z - 1.6, '#ff5a3a', 8);
    k.cyl(0.6, 0.6, 0.22, 14, x - 3.4, 2.9, z - 1.6, '#e8b730');
    k.cyl(0.6, 0.6, 0.22, 14, x - 3.4, 0.85, z - 1.6, '#e8b730');
    for (let i = 0; i < 10; i++) rod(k, [x - 3.4 + Math.cos(i) * 0.45, 0.85, z - 1.6 + Math.sin(i) * 0.45], [x - 3.4 + Math.cos(i) * 0.45, 0.25, z - 1.6 + Math.sin(i) * 0.45], 0.02, '#e8b730');
    k.box(0.4, 0.85, 0.4, x - 3.4, 0, z - 1.6, '#8a1f1a');
    // mandarin orange trees in pots
    for (const [ox, oz] of [[-4.6, 1.6], [-2.4, 2.2], [3.6, 2.2], [4.4, -1.8], [1.0, -2.6]]) {
      k.cyl(0.3, 0.22, 0.4, 8, x + ox, 0, z + oz, '#c9473a');
      k.sphere(0.5, x + ox, 0.85, z + oz, '#3f7a3a', 1);
      for (let j = 0; j < 7; j++) k.sphere(0.07, x + ox + k.r(-0.4, 0.4), 0.85 + k.r(-0.3, 0.35), z + oz + k.r(-0.4, 0.4), '#f28a1a', 0);
    }
    // a red and gold arch over the square's entrance
    for (const s of [-1, 1]) k.box(0.3, 3.2, 0.3, x + s * 3.0, 0, z + 3.4, '#b8322a');
    k.box(6.6, 0.5, 0.4, x, 3.0, z + 3.4, '#b8322a');
    chineseRoof(k, x, 3.5, z + 3.4, 7.0, 0.9, 0.5, '#3a3634');
    signs.add('Gong Xi Fa Cai', 4.6, 0.42, x, 3.25, z + 3.62, 0, '#b8322a', '#f6e0a0');
    // the drum team
    k.cyl(0.38, 0.38, 0.5, 12, x + 3.0, 0.2, z - 0.6, '#b8322a', { rx: 0.3 });
    people(k, folk, 4, x + 3.2, z - 0.4, 0.9, { cloth: '#e3342f', hat: '#f0b429' });
    // a crowd ringing the lions
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      folk.push({ x: x + 0.6 + Math.cos(a) * 3.2, z: z + Math.sin(a) * 2.2, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), cloth: k.pick(OUTFIT) });
    }
  }
  // the hawker centre, and the chicken rice stall at its front
  {
    const x = 12.6, z = 10.6;
    k.box(7, 0.06, 5.4, x, 0, z, '#bfb8aa');
    for (const sx of [-3.2, -1.1, 1.1, 3.2]) for (const sz of [-2.4, 2.4]) k.box(0.2, 2.2, 0.2, x + sx, 0, z + sz, '#e9e3d6');
    k.gable(7.4, 5.8, 1.2, x, 2.2, z, '#c96a3a', 0, 0.15);
    k.gable(4, 3.0, 0.6, x, 2.9, z, '#d47a48', 0, 0.1);
    for (let i = 0; i < 6; i++) {
      k.box(0.9, 1.0, 0.8, x - 2.8 + i * 1.12, 0, z - 2.0, '#e9e6de');
      signs.add(['Laksa', 'Satay', 'Char Kway Teow', 'Popiah', 'Rojak', 'Kaya'][i], 0.85, 0.26, x - 2.8 + i * 1.12, 1.55, z - 1.58, 0, '#2b2320', '#f6ead0');
      k.box(0.9, 0.34, 0.06, x - 2.8 + i * 1.12, 1.25, z - 1.58, '#2b2320');
    }
    for (let i = 0; i < 8; i++) {
      const tx = x - 2.6 + (i % 4) * 1.7, tz = z - 0.2 + Math.floor(i / 4) * 1.6;
      k.cyl(0.38, 0.38, 0.05, 10, tx, 0.7, tz, '#e9e6de');
      k.cyl(0.05, 0.05, 0.7, 5, tx, 0, tz, '#888');
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * Math.PI * 2 + 0.4;
        k.cyl(0.13, 0.13, 0.42, 6, tx + Math.cos(a) * 0.6, 0, tz + Math.sin(a) * 0.6, '#3a7bd5');
        if (k.rand() < 0.6) folk.push({ x: tx + Math.cos(a) * 0.6, z: tz + Math.sin(a) * 0.6, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), cloth: k.pick(OUTFIT), sit: true });
      }
    }
    for (let i = 0; i < 6; i++) k.lamp(0.08, x - 2.8 + i * 1.12, 2.0, z, '#fff1c4', 1.0);
  }
  const cr = stall(k, signs, 11.6, 15.4, 0, { sign: 'Chicken Rice', w: 3.0, wood: '#e9e6de', roof: '#c96a3a', awning: ['#e3342f', '#f4f1ea'], signBg: '#e3342f', signFg: '#fff6dc', goods: ['#f0d9a2', '#fbf7ee', '#e3342f', '#cfe3a8'] });
  // whole chickens hanging behind the counter
  for (let i = 0; i < 4; i++) {
    const [hx, hz] = place(11.6, 15.4, 0, -0.9 + i * 0.6, -0.1);
    k.add(new THREE.SphereGeometry(0.16, 10, 8), '#f0d9a2', { x: hx, y: 1.55, z: hz, sy: 1.4 }, 'solid', true);
    rod(k, [hx, 1.75, hz], [hx, 2.0, hz], 0.01, '#555');
  }
  folk.push({ ...cr.vendor, cloth: '#f4f1ea', hat: '#f4f1ea' });
  for (let i = 0; i < 4; i++) {
    const [px, pz] = cr.customer(i);
    folk.push({ x: px, z: pz, ry: Math.PI, cloth: k.pick(OUTFIT) });
  }
  // Pinnacle@Duxton on the edge: seven slim towers tied by sky bridges
  for (let i = 0; i < 4; i++) {
    const x = 15.8 + (i % 2) * 2.4, z = -5 + Math.floor(i / 2) * 3.4 - (i % 2) * 0.6;
    block(k, x, z, 0.3, 1.8, 1.4, 11, { wall: '#d9dbdc', lit: 0.5, floor: 0.75 });
  }
  k.box(4.4, 0.4, 4.6, 17, 7.4, -3.5, '#bcc2c6', { ry: 0.3 });
  k.box(4.4, 0.4, 4.6, 17, 10.6, -3.5, '#bcc2c6', { ry: 0.3 });
  // trees and lamps
  for (const [x, z] of [[9.6, -17], [9.6, -9], [9.6, 4.6], [4.8, 17.6], [-6.4, 17.4], [-12, 13.6], [-17, 9.6], [-15.8, -11], [14, -14]] as [number, number][]) shadeTree(k, x, z, k.r(0.8, 1.05), k.pick(['#4f8a45', '#5e9a4a']));
  for (let i = 0; i < 6; i++) lampPost(k, 8.8, -18 + i * 6.5, 2.0, '#fff1c4');
  // strollers on the streets
  const walkA = path([[-17, -3.2], [5, -3.2], [5.5, 3.6], [-17, 3.6]]);
  for (let i = 0; i < 26; i++) folk.push({ x: 0, z: 0, path: walkA, u: i / 26, speed: 0.006 + k.r(0, 0.004), off: k.r(-0.5, 0.5), cloth: k.pick(OUTFIT) });
  const crowd = new People(folk, ctx.mats.solid, k.rand);

  // the lions: two dancers each, a big head that bobs and a long body
  const lions = [0, 1].map((i) => {
    const lk = new Kit(400 + i);
    lk.jitter = 0;
    const c1 = i ? '#f0b429' : '#e3342f', c2 = i ? '#e3342f' : '#f0b429';
    lk.box(0.7, 0.55, 1.6, 0, 0.6, -0.6, c1);
    for (let j = 0; j < 6; j++) lk.box(0.72, 0.08, 0.12, 0, 0.86, -1.3 + j * 0.25, c2);
    lk.add(new THREE.SphereGeometry(0.45, 14, 10), c1, { y: 1.15, z: 0.35, sz: 0.9 }, 'solid', true);
    lk.box(0.7, 0.18, 0.3, 0, 1.18, 0.62, '#f4f1ea');
    for (const s of [-1, 1]) {
      lk.sphere(0.1, s * 0.18, 1.38, 0.68, '#ffffff', 1);
      lk.sphere(0.05, s * 0.18, 1.38, 0.77, '#1a1a1a', 0);
    }
    lk.cone(0.08, 0.35, 6, 0, 1.55, 0.55, '#e8b730');
    for (const [lx, lz] of [[-0.18, 0.1], [0.18, 0.1], [-0.18, -1.1], [0.18, -1.1]]) lk.cyl(0.07, 0.07, 0.6, 5, lx, 0, lz, '#2c3038');
    const g = group(lk, ctx);
    g.position.set(SQ.x + (i ? 2.2 : -0.6), 0, SQ.z + (i ? -0.4 : 0.6));
    return g;
  });

  // traffic on South Bridge Road
  const traffic = new Traffic();
  const dyn: THREE.Object3D[] = [];
  const north = path([[6.6, 22], [6.6, -22]], false), south = path([[7.8, -22], [7.8, 22]], false);
  ([[north, 'taxi', '#3a7bd5', 0], [north, 'bus', '#7a1f6a', 0.5], [south, 'taxi', '#e8b730', 0.2], [south, 'car', '#f4f1ea', 0.7], [north, 'car', '#2c3038', 0.75]] as [THREE.Curve<THREE.Vector3>, 'taxi' | 'bus' | 'car', string, number][]).forEach(([p, kind, c, u], i) => {
    dyn.push(traffic.add(group(vehicle(kind, c, 500 + i), ctx), p, u, 0.02, true));
  });

  return {
    kit: k,
    signs,
    dynamic: [crowd.group, ...lions, ...dyn],
    update: (t, _dt, near) => {
      traffic.update(t);
      lions.forEach((g, i) => {
        const a = t * 0.5 + i * Math.PI;
        g.position.x = SQ.x + 0.6 + Math.cos(a) * (1.3 + i * 0.4);
        g.position.z = SQ.z + Math.sin(a) * 0.9;
        g.rotation.y = -a + (i ? 0 : Math.PI);
        g.position.y = Math.abs(Math.sin(t * 4 + i)) * 0.25;
        g.rotation.x = Math.sin(t * 3 + i) * 0.08;
      });
      if (near) crowd.update(t);
    },
    festival: { cny: new THREE.Vector3(SQ.x + 0.6, 1.6, SQ.z) },
    food: { chickenrice: { pos: cr.food, ry: cr.ry } },
    particles: [{ kind: 'confetti', n: 400, r: 5, h: 8, x: SQ.x, z: SQ.z, palette: ['#e3342f', '#f0b429', '#ffd27a', '#c9271f'] }],
    yaw: 0.05,
  };
}

/* ============================================================== Geylang Serai */
function geylang(ctx: Ctx): CityBuild {
  const k = new Kit(71);
  const signs = new Signs();
  plinth(k, '#d4d0c2', '#8f8b82', '#efebe2');
  const folk: Person[] = [];
  const asphalt = '#6d6a66';
  road(k, [[-21, -5.2], [21, -5.2]], 2.6, asphalt); // Sims Avenue
  road(k, [[-2, -5.2], [-2, 21]], 1.8, '#c9bfb0'); // the bazaar lane
  // the light-up: arches over Sims Avenue, studded with lights, crescent and ketupat on top
  for (let i = 0; i < 7; i++) {
    const x = -15 + i * 5;
    const arch = new THREE.TorusGeometry(2.0, 0.08, 6, 24, Math.PI);
    k.add(arch, '#e8b730', { x, y: 0.4, z: -5.2, ry: Math.PI / 2 });
    for (let j = 0; j <= 12; j++) {
      const a = (j / 12) * Math.PI;
      k.lamp(0.07, x, 0.4 + Math.sin(a) * 2.0, -5.2 + Math.cos(a) * 2.0, j % 2 ? '#ffd27a' : '#6ad08a', 0.9);
    }
    if (i % 2) {
      k.add(new THREE.TorusGeometry(0.4, 0.09, 6, 20, Math.PI * 1.4), '#ffd27a', { x, y: 2.9, z: -5.2, ry: Math.PI / 2, rz: 0.9 }, 'lamp');
      k.halo(x, 2.9, -5.2, '#ffd27a', 3);
    } else {
      k.add(new THREE.OctahedronGeometry(0.35, 0), '#2f9e5b', { x, y: 2.9, z: -5.2, sy: 1.2 }, 'lamp');
      k.halo(x, 2.9, -5.2, '#6ad08a', 3);
    }
  }
  // the bazaar: rows of white tents along the lane, lit underneath
  const goods = ['#f0b429', '#e3342f', '#2f9e5b', '#7a5a9a', '#f4f1ea', '#c97a3a'];
  const stallNames = ['Kuih', 'Satay', 'Rendang', 'Kain', 'Ketupat', 'Kurma', 'Songkok', 'Batik', 'Murtabak', 'Air Bandung'];
  let si = 0;
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const x = -2 + s * 2.4, z = -1.4 + i * 2.6;
      k.box(2.4, 0.8, 1.8, x, 0, z, '#e9e3d6');
      for (let j = 0; j < 5; j++) k.box(0.32, 0.16, 0.32, x - 0.8 + j * 0.4, 0.8, z + s * -0.4, k.pick(goods));
      for (const cx of [-1.15, 1.15]) for (const cz of [-0.85, 0.85]) k.box(0.05, 2.0, 0.05, x + cx, 0, z + cz, '#c9c3b6');
      k.pyramid(2.6, 2.0, 0.7, x, 2.0, z, '#f4f2ec');
      k.lamp(0.08, x, 1.85, z, '#fff1c4', 1.4);
      k.box(1.8, 0.3, 0.05, x, 1.55, z - s * 0.95, '#2f6b4f', { ry: 0 });
      signs.add(stallNames[si++ % stallNames.length], 1.7, 0.28, x, 1.7, z - s * 0.98, s > 0 ? Math.PI : 0, '#2f6b4f', '#f6e0a0');
      folk.push({ x: x + s * 0.4, z, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, cloth: k.pick(['#2f9e5b', '#f4f1ea', '#7a5a9a']) });
    }
  // strings of lights over the lane
  for (let i = 0; i < 6; i++) k.lights({ x: -4.6, y: 2.4, z: -2.6 + i * 2.6 }, { x: 0.6, y: 2.4, z: -2.6 + i * 2.6 }, 9, 0.25, ['#ffd27a', '#6ad08a', '#ff9a5a'], 0.6, 0.05);
  // Wisma Geylang Serai: Malay roofs with upswept ends
  {
    const x = 11.2, z = 4.6;
    k.box(8.4, 2.2, 5.0, x, 0, z, '#efe6d6');
    for (let i = 0; i < 7; i++) k.win(0.7, 0.9, x - 3.3 + i * 1.1, 0.4, z + 2.52, 0, '#ffd28a', true);
    for (const [dx, w] of [[-2.2, 3.6], [2.2, 3.6], [0, 4.4]] as [number, number][]) {
      k.gable(w, 5.4, 1.8, x + dx, 2.2, z, '#6b3a2a', Math.PI / 2, 0.1);
      for (const s of [-1, 1]) k.cone(0.08, 0.7, 4, x + dx, 3.8, z + s * 2.75, '#e8b730', { rx: s * 0.7 });
    }
    signs.add('Wisma Geylang Serai', 4.6, 0.4, x, 1.75, z + 2.56, 0, '#2f6b4f', '#f6e0a0');
  }
  // a kampung house on stilts, the old village life
  {
    const x = 12.2, z = 13.4;
    for (const s of [-1, 1]) for (const t of [-1, 0, 1]) k.box(0.12, 0.9, 0.12, x + s * 1.2, 0, z + t * 0.9, '#5e3f28');
    k.box(2.8, 1.3, 2.2, x, 0.9, z, '#a8784a');
    k.gable(3.2, 2.8, 1.4, x, 2.2, z, '#5a3a22', Math.PI / 2, 0.15);
    k.win(0.4, 0.5, x - 0.7, 1.3, z + 1.11, 0, '#ffd28a', true);
    k.win(0.4, 0.5, x + 0.7, 1.3, z + 1.11, 0, '#ffd28a', true);
    beam(k, [x, 0, z + 2.2], [x, 0.9, z + 1.1], 0.6, 0.08, '#7b5234');
    for (let i = 0; i < 6; i++) k.lamp(0.05, x - 1.5 + i * 0.6, 0.9, z + 1.4, '#ffb347', 0.7); // pelita lamps
    palm(k, x + 3.2, z - 0.4, 3.4, 0.6);
    palm(k, x - 3.0, z + 1.6, 3.0, 0.5);
  }
  // a mosque with its dome and minaret
  {
    const x = -12.6, z = 6.2;
    k.box(5.2, 2.0, 4.2, x, 0, z, '#f3efe6');
    for (let i = 0; i < 4; i++) k.win(0.5, 0.9, x - 1.8 + i * 1.2, 0.5, z + 2.12, 0, '#9fe0b0', true);
    k.cyl(1.3, 1.3, 0.4, 16, x, 2.0, z, '#f3efe6');
    k.add(new THREE.SphereGeometry(1.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#2f8a5a', { x, y: 2.4, z }, 'solid', true);
    k.cone(0.06, 0.6, 5, x, 3.7, z, '#e8b730');
    k.cyl(0.35, 0.4, 6.0, 8, x + 3.4, 0, z - 1.4, '#f3efe6');
    k.cyl(0.5, 0.5, 0.2, 8, x + 3.4, 4.6, z - 1.4, '#e9e3d6');
    k.add(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#2f8a5a', { x: x + 3.4, y: 6.0, z: z - 1.4 }, 'solid', true);
    k.lamp(0.08, x + 3.4, 4.9, z - 1.4, '#9fe0b0', 1.4);
  }
  // flats round the edge
  for (const [x, z, h, c] of [[-14, -12, 8, '#d9534a'], [-8, -14.5, 9, '#3a7bd5'], [4, -14, 8, '#2f9e5b'], [11, -12.4, 7, '#f0b429'], [-17, -2, 6, '#7a5a9a']] as [number, number, number, string][]) {
    block(k, x, z, 0, 4.2, 1.6, h, { wall: '#efede6', band: c, lit: 0.6 });
    k.box(4.3, 0.35, 1.7, x, h, z, c);
  }
  // a field and a playground between the blocks, where families gather after prayers
  k.box(9, 0.03, 6, -11.2, 0, 15.0 - 0.2, '#9cbf7a');
  for (let i = 0; i < 3; i++) {
    k.box(0.12, 1.4, 0.12, -14 + i * 1.2, 0, 16.8, '#e3342f');
    k.box(1.3, 0.12, 0.12, -13.4 + i * 1.2, 1.4, 16.8, '#f0b429');
  }
  k.add(new THREE.TorusGeometry(0.8, 0.12, 6, 16, Math.PI), '#3a7bd5', { x: -9, y: 0, z: 16.2 });
  people(k, folk, 14, -11, 13.4, 2.6);
  // ketupat strung along the lane
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.add(new THREE.OctahedronGeometry(0.16, 0), i % 2 ? '#2f9e5b' : '#f0b429', { x: -2 + s * 1.0, y: 2.2, z: -1.4 + i * 2.6, sy: 1.3 }, 'lamp');
  for (const [x, z] of [[-7.6, 11], [-16, 13.6], [4.4, 16], [-17.2, 9.4], [17.6, -2.4], [-6.2, -9], [6, 11.6], [16.6, 9.6], [7.4, -9.4], [-15, -7.6], [4.6, 0.4]] as [number, number][]) shadeTree(k, x, z, k.r(0.85, 1.05), k.pick(['#4f8a45', '#5e9a4a']));
  // people: shoppers in baju kurung and baju melayu, many in the same colour as their family
  const lane = path([[-2.2, -2.8], [-2.2, 12.8]], false);
  const famCols = ['#2f9e5b', '#7a5a9a', '#3a7bd5', '#e8a0b0', '#f0b429', '#2f6b8a', '#c9473a'];
  for (let i = 0; i < 40; i++) {
    const c = famCols[Math.floor(i / 3) % famCols.length];
    folk.push({ x: 0, z: 0, path: lane, u: (i * 0.618) % 1, speed: 0.008 * (i % 2 ? 1 : -1), off: k.r(-0.6, 0.6), cloth: c, hat: i % 4 === 0 ? '#1a1a1a' : null, fade: true });
  }
  people(k, folk, 18, 1, 15.4, 2.4, { cloth: '#2f9e5b' });
  people(k, folk, 10, 11.2, 8.4, 2.2);
  const crowd = new People(folk, ctx.mats.solid, k.rand);
  const traffic = new Traffic();
  const dyn: THREE.Object3D[] = [];
  const east = path([[-22, -5.8], [22, -5.8]], false), west = path([[22, -4.6], [-22, -4.6]], false);
  ([[east, 'bus', '#7a1f6a', 0], [east, 'taxi', '#3a7bd5', 0.4], [west, 'car', '#f4f1ea', 0.1], [west, 'taxi', '#e8b730', 0.55], [east, 'car', '#c9473a', 0.75]] as [THREE.Curve<THREE.Vector3>, 'taxi' | 'bus' | 'car', string, number][]).forEach(([p, kind, c, u], i) => {
    dyn.push(traffic.add(group(vehicle(kind, c, 600 + i), ctx), p, u, 0.02, true));
  });
  return {
    kit: k,
    signs,
    dynamic: [crowd.group, ...dyn],
    update: (t, _dt, near) => {
      traffic.update(t);
      if (near) crowd.update(t);
    },
    festival: { hariraya: new THREE.Vector3(-2, 2.6, 3) },
    food: {},
    particles: [],
    yaw: -0.1,
  };
}

/* ============================================================== Marina Bay */
function marinabay(ctx: Ctx): CityBuild {
  const k = new Kit(81);
  const signs = new Signs();
  plinth(k, '#cfd2cc', '#7f8786', '#eceee9');
  const folk: Person[] = [];
  // the bay
  const bay = new THREE.Shape();
  {
    const pts: [number, number][] = [[-6, 9], [-8.5, 4], [-8, -2], [-4, -6.5], [2, -7.5], [6.5, -5], [8.5, -1], [8, 4], [5, 7.5], [4, 12], [5, 17], [2, 20.9], [-3, 20.8], [-3.6, 15]];
    pts.forEach(([x, z], i) => (i ? bay.lineTo(x, -z) : bay.moveTo(x, -z)));
  }
  const water = new THREE.ShapeGeometry(bay, 8);
  water.rotateX(-Math.PI / 2);
  water.translate(0, 0.06, 0);
  // promenade edge
  k.add(new THREE.ShapeGeometry(bay, 8).rotateX(-Math.PI / 2).translate(0, 0.02, 0), '#b8bcb4', { sx: 1.08, sz: 1.04 });

  // Marina Bay Sands: three towers, each two leaning legs, and the ship on top
  {
    const x = 13.4, z = -5.5, h = 10.5;
    for (let i = 0; i < 3; i++) {
      const tz = z - 4 + i * 4;
      k.box(2.4, h, 1.2, x - 0.7, 0, tz, '#d9dde0');
      k.box(2.4, h, 1.2, x + 0.9, 0, tz, '#cfd4d8', { rz: 0.05 });
      for (const s of [-1, 1]) k.win(0.05, h * 0.9, x - 0.7 + s * 1.22, 0.4, tz, s * Math.PI / 2, '#cfe6ff', true);
      for (let f = 0; f < 12; f++) k.win(2.2, 0.35, x - 0.7, 0.4 + f * 0.82, tz + 0.62, 0, '#ffe2b0', k.rand() < 0.7);
    }
    // the SkyPark ship, with its cantilever over the north end
    k.box(2.4, 0.45, 13.6, x + 0.1, h, z - 1.0, '#e9ecee');
    k.box(1.8, 0.1, 12, x + 0.1, h + 0.45, z - 1.0, '#6fb0a0');
    k.box(0.4, 0.06, 4.8, x - 0.5, h + 0.48, z - 2.8, '#5ab0d8');
    // the podium and its lily-pad roofs
    k.box(4, 1.0, 13, x + 0.2, 0, z, '#bcc2c6');
    k.lamp(0.2, x + 0.1, h + 0.7, z - 7.6, '#ff5a4a', 1.4);
  }
  // ArtScience Museum: a lotus of white petals
  {
    const x = 9.6, z = 5.0;
    k.cyl(1.0, 1.2, 0.8, 12, x, 0, z, '#e9ecee');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const lift = 1.2 + (i % 3) * 0.35;
      beam(k, [x + Math.cos(a) * 0.4, 0.6, z + Math.sin(a) * 0.4], [x + Math.cos(a) * 1.7, 0.6 + lift, z + Math.sin(a) * 1.7], 0.9, 0.12, '#f4f6f6');
    }
  }
  // the Merlion, spouting into the bay
  const ML = { x: -7.8, z: 7.2 };
  {
    const { x, z } = ML;
    k.box(2.4, 0.4, 2.0, x - 0.8, 0, z, '#d8d4cc');
    k.add(new THREE.CapsuleGeometry(0.45, 1.0, 4, 10), '#eeeae2', { x: x - 0.9, y: 1.0, z, rz: 0.25 }, 'solid', true);
    for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.4 - i * 0.05, 0.08, 6, 12, Math.PI), '#e6e2da', { x: x - 0.8 - i * 0.2, y: 0.4 + i * 0.25, z, ry: Math.PI / 2 }, 'solid', true);
    k.sphere(0.55, x - 0.6, 2.05, z, '#eeeae2', 1);
    for (let i = 0; i < 10; i++) k.cone(0.12, 0.35, 4, x - 0.6 + Math.cos(i) * 0.5, 1.8 + Math.sin(i * 1.7) * 0.3, z + Math.sin(i) * 0.5, '#e6e2da', { rz: Math.cos(i) * 1.2 });
    rod(k, [x - 0.2, 1.95, z], [x + 0.4, 1.7, z], 0.06, '#eeeae2');
    // the arc of water
    const arc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + 0.4, 1.75, z), new THREE.Vector3(x + 2.2, 2.6, z), new THREE.Vector3(x + 3.6, 0.1, z));
    k.add(new THREE.TubeGeometry(arc, 20, 0.08, 6), '#bfe4f4', {}, 'lamp');
  }
  // Esplanade: two durians by the water
  for (const [x, z, r] of [[-3, -11.2, 2.4], [1.8, -12.6, 2.0]] as [number, number, number][]) {
    k.add(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#b8b4a6', { x, y: 0, z, sy: 0.75 }, 'solid', true);
    for (let i = 0; i < 40; i++) {
      const a = k.r(0, Math.PI * 2), e = k.r(0.15, 1.3);
      k.cone(0.12, 0.25, 3, x + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.75, z + Math.sin(a) * Math.cos(e) * r, '#8a8676', { rx: Math.cos(a) * (1.4 - e), rz: -Math.sin(a) * (1.4 - e) });
    }
  }
  // the business district, west
  const towers: [number, number, number, number, string][] = [
    [-15.6, -6, 1.8, 13, '#9fb4c4'], [-13, -9.4, 1.6, 11, '#c4ccd2'], [-17.2, -1.6, 1.6, 9, '#b0c0cc'], [-12.6, -3.6, 2.0, 14, '#8aa4b8'],
    [-15, 2.6, 1.6, 8, '#d0d6da'], [-10.6, -13.6, 1.8, 10, '#a8b8c4'], [-16.6, -9.8, 1.4, 7, '#c4ccd2'], [-11.6, 1.2, 1.4, 7, '#b8c4cc'],
  ];
  for (const [x, z, w, h, c] of towers) block(k, x, z, 0.12, w, w, h, { wall: c, glass: true, lit: 0.6, floor: 0.6, roof: '#9aa4aa' });
  // the Flyer, turning slowly
  const FX = 5.2, FZ = -16.2;
  k.box(3.6, 1.2, 1.4, FX, 0, FZ, '#d9dde0');
  for (const s of [-1, 1]) {
    rod(k, [FX - 1.6, 1.2, FZ + s * 0.5], [FX, 5.4, FZ + s * 0.15], 0.12, '#d9dde0');
    rod(k, [FX + 1.6, 1.2, FZ + s * 0.5], [FX, 5.4, FZ + s * 0.15], 0.12, '#d9dde0');
  }
  const wheel = (() => {
    const wk = new Kit(91);
    wk.jitter = 0;
    wk.add(new THREE.TorusGeometry(4, 0.08, 6, 48), '#e9ecee', { rx: 0 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      rod(wk, [0, 0, 0], [Math.cos(a) * 4, Math.sin(a) * 4, 0], 0.025, '#cfd4d8', 3);
      wk.add(new THREE.CapsuleGeometry(0.18, 0.3, 3, 8), '#cfe6ff', { x: Math.cos(a) * 4.25, y: Math.sin(a) * 4.25, rz: Math.PI / 2 }, 'win');
    }
    const g = group(wk, ctx);
    g.position.set(FX, 5.4, FZ);
    return g;
  })();
  // Gardens by the Bay: supertrees that glow at night
  for (const [x, z, h] of [[15.4, 9.6, 5.2], [17.6, 6.6, 4.2], [13.2, 12.8, 4.6], [17, 12, 6], [11.4, 9.4, 3.8], [14.6, 15.6, 3.6]] as [number, number, number][]) {
    k.cyl(0.5, 0.18, h, 8, x, 0, z, '#8a5a6a');
    lathe(k, [[0.3, 0], [1.6, 0.5], [1.9, 0.9], [1.7, 1.0]], x, h - 0.3, z, 1, '#7a4a5a', 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.lamp(0.07, x + Math.cos(a) * 1.75, h + 0.6, z + Math.sin(a) * 1.75, i % 2 ? '#c46af0' : '#6ad0f0', 1.0);
    }
  }
  k.add(new THREE.CircleGeometry(5.2, 28).rotateX(-Math.PI / 2), '#9cbf7a', { x: 13.6, y: 0.02, z: 10.6 });
  for (const [x, z] of [[-13.8, 9.8], [-16.6, 5.8], [-4.2, 15.2], [9.6, 14.6], [0.6, -16.4], [-6.8, -16.6]] as [number, number][]) shadeTree(k, x, z, k.r(0.85, 1.05), k.pick(['#4f8a45', '#5e9a4a']));
  for (let i = 0; i < 40; i++) {
    const x = k.r(9, 21), z = k.r(5, 19);
    if (Math.hypot(x, z) < R - 1) k.sphere(k.r(0.4, 0.7), x, 0.3, z, k.pick(['#4f8a45', '#6aa850']), 0);
  }
  // the seafood place on the quay, with the chilli crab
  const sx = -10.2, sz = 14.2;
  {
    k.box(6.4, 1.8, 2.6, sx, 0, sz - 2.4, '#efe6d6');
    k.gable(6.8, 3.0, 1.0, sx, 1.8, sz - 2.4, '#b6553a', 0, 0.1);
    for (let i = 0; i < 5; i++) k.win(0.7, 0.8, sx - 2.4 + i * 1.2, 0.4, sz - 1.08, 0, '#ffd28a', true);
    signs.add('Seafood', 2.4, 0.38, sx, 1.45, sz - 1.05, 0, '#b8322a', '#fff6dc');
    lanterns(k, [sx - 3.2, 2.1, sz - 0.6], [sx + 3.2, 2.1, sz - 0.6], 8, 0.25);
    for (let i = 0; i < 3; i++) {
      const tx = sx - 3.6 + i * 1.7, tz = sz + 2.6;
      standTable(k, tx, tz, '#f4f1ea');
      folk.push({ x: tx + 0.5, z: tz, ry: -Math.PI / 2, cloth: k.pick(OUTFIT) }, { x: tx - 0.5, z: tz, ry: Math.PI / 2, cloth: k.pick(OUTFIT) });
    }
  }
  const crab = stall(k, signs, sx + 1.8, sz, 0, { sign: 'Chilli Crab', w: 3.0, wood: '#efe6d6', roof: '#b6553a', awning: ['#b8322a', '#f4f1ea'], signBg: '#b8322a', signFg: '#fff6dc', goods: ['#d0461c', '#e8b860', '#f4f1ea', '#d9542a'] });
  // a tank of live crabs beside the counter
  {
    const [tx, tz] = place(sx + 1.8, sz, 0, 2.1, 0.2);
    k.box(0.9, 0.7, 0.7, tx, 0, tz, '#5a6a72');
    k.box(0.86, 0.5, 0.66, tx, 0.7, tz, '#9fd0e8', {}, 'win');
    for (let i = 0; i < 3; i++) k.sphere(0.1, tx - 0.2 + i * 0.2, 0.8, tz, '#3a4a3a', 0, { sy: 0.5 });
  }
  folk.push({ ...crab.vendor, cloth: '#f4f1ea', hat: '#f4f1ea' });
  for (let i = 0; i < 3; i++) {
    const [px, pz] = crab.customer(i);
    folk.push({ x: px, z: pz, ry: Math.PI, cloth: k.pick(OUTFIT) });
  }
  // the promenade round the bay, busy every evening
  const prom = path([[-9.6, 2], [-9.2, -3], [-5, -8.2], [2, -9.2], [7.6, -6.2], [10, -1], [9.8, 4.4], [7.2, 8.8], [6.4, 13]], false);
  for (let i = 0; i < 34; i++) folk.push({ x: 0, z: 0, path: prom, u: (i * 0.37) % 1, speed: 0.005 * (i % 2 ? 1 : -1), off: k.r(-0.4, 0.4), cloth: k.pick(OUTFIT), fade: true });
  for (let i = 0; i < 12; i++) folk.push({ x: ML.x + k.r(-1.6, 0.4), z: ML.z + k.r(1.2, 2.6), ry: Math.PI / 2, cloth: k.pick(OUTFIT) });
  for (const [x, z] of [[-9.8, -5.2], [-6.4, -9.4], [9.6, -9.6], [10.4, 2.4], [-12.4, 8.8], [-5.6, 17.2]] as [number, number][]) palm(k, x, z, k.r(2.6, 3.2), 0.4);
  for (let i = 1; i < 9; i++) {
    const p = prom.getPointAt(i / 9);
    lampPost(k, p.x - 0.9, p.z, 1.8, '#fff1c4');
  }
  const crowd = new People(folk, ctx.mats.solid, k.rand);
  // bumboats crossing the bay
  const traffic = new Traffic();
  const dyn: THREE.Object3D[] = [];
  const loopBay = path([[-5, 2], [-3, -4], [3, -5], [6, 0], [3, 5], [-2, 6]], true, 0.06);
  for (let i = 0; i < 3; i++) {
    const bk = new Kit(700 + i);
    bk.jitter = 0;
    bk.box(0.8, 0.3, 2.2, 0, 0, 0, ['#c9473a', '#3a7bd5', '#2f9e5b'][i]);
    bk.box(0.7, 0.06, 1.6, 0, 0.7, -0.1, '#f4f1ea');
    for (const s of [-1, 1]) for (const t of [-0.8, 0.6]) bk.box(0.04, 0.4, 0.04, s * 0.32, 0.3, t, '#333');
    bk.lamp(0.05, 0, 0.75, 1.0, '#fff1c4', 0.8);
    dyn.push(traffic.add(group(bk, ctx), loopBay, i / 3, 0.01));
  }
  return {
    kit: k,
    signs,
    dynamic: [crowd.group, wheel, ...dyn],
    update: (t, _dt, near) => {
      traffic.update(t);
      wheel.rotation.z = t * 0.03;
      if (near) crowd.update(t);
    },
    festival: {},
    food: { chillicrab: { pos: crab.food, ry: crab.ry } },
    water,
    particles: [{ kind: 'spray', n: 260, r: 0.5, h: 1.6, x: ML.x + 3.4, z: ML.z, palette: ['#e4f4ff', '#ffffff'] }],
    yaw: 0.0,
  };
}

export const SINGAPORE: CountryDef = {
  toXZ,
  origin: { lon: 103.82, lat: 1.35, cos: Math.cos((1.35 * Math.PI) / 180), k: 500 },
  mode: 'flat',
  at: { chinatown: [-28, 24], marinabay: [22, 32], geylang: [66, 6] },
  map: buildSingapore,
  cities: { chinatown, geylang, marinabay },
  view: { x: 14, z: 2, dist: 330 },
};
