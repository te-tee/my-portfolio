/**
 * Myanmar: the map, Yangon (Shwedagon on its hill, Sule at the roundabout, Kandawgyi Lake,
 * a Thingyan water stage) and Bagan (a plain of brick temples by the Ayeyarwady, with Ananda,
 * Shwezigon and Shwesandaw, and balloons at sunrise).
 */
import * as THREE from 'three';
import { Kit } from './kit';
import { lampPost, place, plinth, R } from './parts';
import { People, Signs, stall, type Person } from './detail';
import { group, type CityBuild, type Ctx } from './cities';
import { inside, projection, ribbon, slab, type Avoid, type CountryDef, type MapBuild } from './map';
import { Traffic, beam, block, brickTemple, lathe, palm, path, pyathat, road, rod, shadeTree, stupa, toddy, vehicle } from './asia';

const toXZ = projection(96.0, 19.5, 30);

const BORDER: [number, number][] = [
  [97.4, 28.3], [98.0, 27.6], [98.7, 27.5], [98.7, 26.0], [97.7, 24.8], [97.6, 23.9], [98.9, 24.1], [98.9, 23.2], [99.5, 22.9], [99.2, 22.1],
  [100.2, 21.5], [101.15, 21.6], [100.1, 20.35], [99.5, 20.15], [98.9, 19.75], [97.75, 18.55], [97.35, 18.55], [97.65, 17.9], [98.5, 16.95],
  [98.55, 16.1], [98.4, 15.3], [98.6, 14.2], [99.15, 13.8], [99.1, 12.6], [99.65, 11.8], [98.75, 10.35], [98.55, 9.98], [98.3, 10.6], [98.6, 12.0],
  [98.1, 12.5], [97.75, 14.0], [97.8, 15.2], [97.6, 16.5], [97.2, 17.0], [96.8, 16.6], [96.4, 16.45], [95.7, 15.8], [95.2, 15.8], [94.6, 16.2],
  [94.25, 16.05], [94.4, 17.5], [94.2, 18.8], [93.6, 19.5], [93.0, 20.2], [92.6, 20.6], [92.3, 20.7], [92.2, 21.3], [92.6, 21.4], [92.6, 22.0],
  [93.2, 22.2], [93.1, 23.0], [93.35, 24.1], [94.2, 23.9], [94.6, 25.0], [95.0, 26.0], [95.2, 26.6], [96.2, 27.3], [97.0, 27.7],
];

const RIVERS: { w: number; pts: [number, number][] }[] = [
  // Ayeyarwady
  { w: 1.6, pts: [[97.4, 25.4], [97.2, 24.3], [96.2, 23.6], [96.0, 22.0], [95.4, 21.6], [94.86, 21.17], [94.8, 20.2], [95.0, 19.0], [95.2, 18.0], [95.3, 17.0], [95.2, 16.2], [95.0, 15.85]] },
  // Chindwin
  { w: 1.0, pts: [[95.6, 26.2], [94.9, 24.5], [94.6, 23.0], [95.0, 22.0], [95.4, 21.6]] },
  // Thanlwin (Salween)
  { w: 1.2, pts: [[98.6, 25.5], [98.9, 23.6], [98.0, 21.5], [97.9, 20.0], [97.6, 18.5], [97.7, 17.4], [97.63, 16.55]] },
  // Sittaung
  { w: 0.7, pts: [[96.3, 20.3], [96.4, 19.0], [96.6, 18.0], [96.9, 17.2], [97.0, 16.9]] },
];

function buildMyanmar(avoid: Avoid): MapBuild {
  const outline = BORDER.map(([lo, la]) => toXZ(lo, la));
  const land = slab(outline, '#b9be86', '#7a7650');
  const rivers = RIVERS.map((r) => ribbon(r.pts.map(([lo, la]) => new THREE.Vector2(...toXZ(lo, la))), r.w * 0.5, 0.06));
  const kit = new Kit(9);
  const free = (x: number, z: number, pad = 0) => inside(x, z, outline) && avoid.every((a) => Math.hypot(x - a.x, z - a.z) > a.r + pad);
  // hills: the north, the Chin and Rakhine ranges to the west, the Shan plateau to the east
  const ranges: [number, number, number, number][] = [
    [97.2, 26.6, 28, 22], [94.0, 22.5, 14, 30], [94.3, 19.2, 10, 26], [97.6, 21.2, 30, 26], [98.4, 13.5, 12, 30],
  ];
  for (const [lo, la, rx, rz] of ranges) {
    const [hx, hz] = toXZ(lo, la);
    for (let i = 0; i < 200; i++) {
      const a = kit.r(0, Math.PI * 2), r = Math.sqrt(kit.rand());
      const x = hx + Math.cos(a) * r * rx * 2.5, z = hz + Math.sin(a) * r * rz * 2.5;
      if (!free(x, z, 3)) continue;
      const h = kit.r(3, 8) * (1.2 - r * 0.6);
      kit.cone(h * 0.9, h, 6, x, -0.3, z, kit.pick(['#7f9468', '#8aa070', '#748a5e']), { ry: kit.r(0, 3) });
    }
    for (let i = 0; i < 110; i++) {
      const a = kit.r(0, Math.PI * 2), r = Math.sqrt(kit.rand());
      const x = hx + Math.cos(a) * r * rx * 2.5, z = hz + Math.sin(a) * r * rz * 2.5;
      if (!free(x, z, 3)) continue;
      kit.cone(0.8, 2.2, 5, x, 0, z, kit.pick(['#3f6b4d', '#4b7a52']));
    }
  }
  // paddy fields in the delta and the dry zone, as pale green and gold patches
  for (let i = 0; i < 420; i++) {
    const [cx, cz] = i < 240 ? toXZ(kit.r(94.8, 96.8), kit.r(16.0, 18.4)) : toXZ(kit.r(94.6, 96.4), kit.r(19.4, 22.6));
    if (!free(cx, cz, 1)) continue;
    kit.box(kit.r(2, 4.5), 0.06, kit.r(1.6, 3.5), cx, 0, cz, kit.pick(i < 240 ? ['#a6c46a', '#b6cf76', '#9cbc60'] : ['#d2c27a', '#c8b86e', '#bcc77a']), { ry: kit.r(-0.2, 0.2) });
  }
  // palms and golden stupas across the plains
  for (let i = 0; i < 260; i++) {
    const [x, z] = toXZ(kit.r(94.4, 97.5), kit.r(15.9, 23.5));
    if (!free(x, z, 2)) continue;
    if (i % 6 === 0) stupa(kit, x, z, 0.5, '#e3b23c', { terraces: 1, hti: false, seg: 8 });
    else palm(kit, x, z, kit.r(1.8, 2.6), 0.3);
  }
  // other towns: a gold spire each (Mandalay, Naypyitaw, Mawlamyine, Taunggyi)
  for (const [lo, la] of [[96.08, 21.97], [96.13, 19.76], [97.63, 16.49], [97.03, 20.78]] as [number, number][]) {
    const [x, z] = toXZ(lo, la);
    if (!free(x, z, 1)) continue;
    kit.cyl(1.6, 1.8, 0.3, 12, x, 0, z, '#e9e0cc');
    stupa(kit, x, z, 0.8, '#e8b730', { terraces: 1, y: 0.3, seg: 10 });
  }
  return { land, rivers, kit, outline };
}

/* ------------------------------------------------------------------ helpers */

function ellipse(cx: number, cz: number, rx: number, rz: number, n = 40) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 3) * 0.06 + Math.cos(a * 5) * 0.04;
    const x = cx + Math.cos(a) * rx * wob, z = cz + Math.sin(a) * rz * wob;
    if (i === 0) s.moveTo(x, -z);
    else s.lineTo(x, -z);
  }
  return s;
}

function flat(shapes: THREE.Shape | THREE.Shape[], y: number) {
  const g = new THREE.ShapeGeometry(shapes, 6);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

/** the lion guardians at a pagoda gate */
function chinthe(k: Kit, x: number, z: number, ry: number, s = 1) {
  k.box(0.5 * s, 0.35 * s, 0.6 * s, x, 0, z, '#d8d1c2', { ry });
  const [bx, bz] = place(x, z, ry, 0, -0.05 * s);
  k.box(0.36 * s, 0.5 * s, 0.4 * s, bx, 0.35 * s, bz, '#f4efe4', { ry });
  const [hx, hz] = place(x, z, ry, 0, 0.12 * s);
  k.sphere(0.22 * s, hx, 1.0 * s, hz, '#f4efe4', 1);
  const [mx, mz] = place(hx, hz, ry, 0, 0.2 * s);
  k.sphere(0.08 * s, mx, 1.0 * s, mz, '#c9a227', 0);
}

const LONGYI = ['#2f5d8a', '#7a2e3a', '#3f6b4d', '#5a4a7a', '#8a5a2a', '#2c3e50', '#9b2f2b', '#46607a'];
const TOPS = ['#f4f1ea', '#e9e3d6', '#f4d9b0', '#ffffff', '#d6e4f0', '#f0c9d6'];

/* ============================================================== Yangon */
function yangon(ctx: Ctx): CityBuild {
  const k = new Kit(41);
  const signs = new Signs();
  plinth(k, '#d8ceb4', '#8f7f66', '#efe6d2');
  const people: Person[] = [];
  const crowd = (n: number, x: number, z: number, r: number, o: Partial<Person> = {}) => {
    for (let i = 0; i < n; i++) {
      const a = k.r(0, Math.PI * 2), rr = Math.sqrt(k.rand()) * r;
      people.push({ x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr, ry: k.r(0, 6.28), cloth: k.rand() < 0.5 ? k.pick(LONGYI) : k.pick(TOPS), ...o });
    }
  };

  // ---------------------------------------------------------------- streets
  const asphalt = '#77726b';
  road(k, [[-21, 3.6], [21, 3.6]], 2.4, asphalt);
  road(k, [[-7, 3.6], [-7, 21]], 2.2, asphalt);
  road(k, [[6, 3.6], [6, -0.6], [14, -0.6]], 1.6, asphalt);
  // pavements
  k.box(42, 0.04, 0.8, 0, 0, 5.2, '#cfc6b3');
  k.box(42, 0.04, 0.8, 0, 0, 2.0, '#cfc6b3');
  // the Sule roundabout
  k.cyl(3.0, 3.0, 0.035, 28, -7, 0, 3.6, asphalt);
  k.cyl(1.8, 1.9, 0.25, 16, -7, 0, 3.6, '#e9e0cc');
  stupa(k, -7, 3.6, 1.15, '#e3b23c', { terraces: 1, seg: 8, y: 0.25 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.box(0.4, 0.5, 0.4, -7 + Math.cos(a) * 1.55, 0.25, 3.6 + Math.sin(a) * 1.55, '#f4efe4');
    k.lamp(0.06, -7 + Math.cos(a) * 1.55, 0.85, 3.6 + Math.sin(a) * 1.55, '#ffd27a', 0.7);
  }

  // ---------------------------------------------------------------- Shwedagon on Singuttara Hill
  const SX = -4, SZ = -10;
  k.add(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#7c9c5c', { x: SX, y: -0.1, z: SZ, sx: 9.5, sy: 2.5, sz: 7.5 });
  const PY = 2.25;
  k.box(9.2, 0.3, 7.8, SX, PY - 0.3, SZ, '#e8e1d2'); // marble platform
  k.box(9.4, 0.12, 8.0, SX, PY - 0.42, SZ, '#c9bfa9');
  // the great stupa
  stupa(k, SX, SZ, 3.1, '#e2ae35', { terraces: 3, base: '#e6c46a', y: PY, seg: 24 });
  // a ring of small gilded spires and shrines round the base
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const x = SX + Math.cos(a) * 3.4, z = SZ + Math.sin(a) * 3.0;
    if (i % 5 === 0) {
      k.box(0.9, 0.7, 0.9, x, PY, z, '#c9473a');
      pyathat(k, x, PY + 0.7, z, 1.0, 4, '#e2ae35', '#f2d27a', -a);
    } else stupa(k, x, z, 0.36, '#e8b730', { terraces: 1, hti: false, seg: 8, y: PY });
  }
  // the four planetary corner posts' lamps
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.lamp(0.1, SX + cx * 4.2, PY + 0.35, SZ + cz * 3.6, '#ffd27a', 1.4);
  // the covered south stairway with its two lions
  {
    const a: [number, number, number] = [SX, PY + 1.25, SZ + 3.9], b: [number, number, number] = [SX, 1.45, SZ + 8.4];
    beam(k, [SX, PY - 0.2, SZ + 3.9], [SX, 0.05, SZ + 8.4], 1.1, 0.3, '#e9e1d2'); // the steps
    beam(k, a, b, 1.5, 0.12, '#c9473a'); // roof
    beam(k, [a[0], a[1] + 0.14, a[2]], [b[0], b[1] + 0.14, b[2]], 0.5, 0.18, '#e2ae35');
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      const y = PY - 0.2 + (0.05 - (PY - 0.2)) * t, z = SZ + 3.9 + 4.5 * t;
      for (const s of [-1, 1]) k.box(0.08, 1.15, 0.08, SX + s * 0.62, y + 0.05, z, '#f1e9d8');
    }
    k.box(2.2, 1.6, 0.9, SX, 0, SZ + 8.9, '#f1e9d8');
    pyathat(k, SX, 1.6, SZ + 8.9, 2.0, 5, '#c9473a', '#e2ae35');
    chinthe(k, SX - 1.7, SZ + 9.6, 0, 1.6);
    chinthe(k, SX + 1.7, SZ + 9.6, 0, 1.6);
  }
  // Tazaungdaing on the platform: looms where weavers race through the night to finish robes
  const loomAt: [number, number][] = [[-0.6, -6.9], [0.6, -6.9], [-1.8, -6.9], [1.4, -7.6]];
  for (const [lx, lz] of loomAt) {
    const x = SX + 4.6 + lx * 0.9, z = lz;
    k.box(0.8, 0.05, 0.6, x, PY + 0.55, z, '#7b5234');
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.05, 0.9, 0.05, x + s * 0.38, PY, z + t * 0.26, '#5e3f28');
    k.box(0.8, 0.05, 0.05, x, PY + 0.9, z - 0.26, '#5e3f28');
    k.box(0.7, 0.02, 0.4, x, PY + 0.6, z, '#e0802a'); // the saffron cloth
    people.push({ x, z: z + 0.5, ry: Math.PI, cloth: k.pick(TOPS), sit: true });
  }
  crowd(10, SX + 3.6, -7.2, 1.2, { cloth: '#f4f1ea' });
  // candles along the terrace edge
  for (let i = 0; i < 26; i++) k.lamp(0.045, SX - 4.4 + i * 0.35, PY + 0.06, SZ + 3.75, '#ffb347', 0.5);
  // monks walking round the stupa, clockwise
  const roundY = path(Array.from({ length: 12 }, (_, i) => [SX + Math.cos((i / 12) * Math.PI * 2) * 4.0, SZ + Math.sin((i / 12) * Math.PI * 2) * 3.4] as [number, number]), true, PY);
  for (let i = 0; i < 14; i++) people.push({ x: 0, z: 0, path: roundY, u: i / 14, speed: 0.006, cloth: i % 3 ? '#b4532a' : '#f4f1ea', skin: '#c98e66' });

  // ---------------------------------------------------------------- Kandawgyi Lake and the Karaweik
  const LX = 11.5, LZ = -8;
  const lake = ellipse(LX, LZ, 6.5, 4.6);
  const water = flat(lake, 0.06);
  // a green shore and the boardwalk
  k.add(flat(ellipse(LX, LZ, 7.6, 5.6), 0.02), '#8eae6a');
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * 0.15 + (i / 18) * Math.PI * 0.8;
    const x = LX + Math.cos(a) * 6.8, z = LZ + Math.sin(a) * 4.95;
    k.box(0.95, 0.06, 0.6, x, 0.12, z, '#9a7450', { ry: -a + Math.PI / 2 });
    if (i % 3 === 0) {
      k.lamp(0.07, x, 0.9, z, '#ffd27a', 1.1);
      k.cyl(0.03, 0.03, 0.8, 4, x, 0.12, z, '#3a3a3a');
    }
  }
  // Karaweik: two golden bird-prowed hulls carrying a tiered pavilion
  {
    const kx = LX + 1.0, kz = LZ - 0.6;
    for (const s of [-1, 1]) {
      const z = kz + s * 0.75;
      k.box(4.6, 0.45, 0.7, kx, 0.06, z, '#e2ae35');
      k.box(4.2, 0.12, 0.74, kx, 0.5, z, '#c9473a');
      rod(k, [kx + 2.2, 0.35, z], [kx + 2.9, 1.4, z], 0.13, '#e2ae35');
      k.sphere(0.24, kx + 2.95, 1.55, z, '#e2ae35', 1);
      k.cone(0.07, 0.4, 5, kx + 3.25, 1.5, z, '#c9473a', { rz: -Math.PI / 2 });
      k.cone(0.3, 1.2, 5, kx - 2.6, 0.35, z, '#e2ae35', { rz: 1.0 });
    }
    k.box(3.4, 0.9, 2.0, kx, 0.55, kz, '#f1e6c8');
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.win(0.3, 0.4, kx - 1.3 + i * 0.52, 0.85, kz + s * 1.01, s > 0 ? 0 : Math.PI, '#ffd28a', true);
    pyathat(k, kx, 1.45, kz, 2.3, 6, '#e2ae35', '#f2d27a');
    k.lamp(0.08, kx, 5.2, kz, '#fff3c4', 1.6);
  }
  // Thadingyut: lights strung round the lake and lamps on the water
  const lakeLights: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    lakeLights.push(new THREE.Vector3(LX + Math.cos(a) * 7.1, 1.1, LZ + Math.sin(a) * 5.1));
  }
  for (let i = 0; i < 48; i++) {
    const a = lakeLights[i], b = lakeLights[i + 1];
    if (a.z < LZ - 4.6 && a.x < LX) continue;
    k.lights(a, b, 3, 0.15, ['#ffcf5a', '#ff8a3a', '#ffe9a8'], 0.7, 0.05);
  }
  for (let i = 0; i < 30; i++) {
    const a = k.r(0, Math.PI * 2), r = Math.sqrt(k.rand()) * 0.85;
    const x = LX + Math.cos(a) * 6.5 * r, z = LZ + Math.sin(a) * 4.6 * r;
    if (Math.abs(x - LX - 1) < 3.4 && Math.abs(z - LZ + 0.6) < 1.6) continue;
    k.cyl(0.12, 0.1, 0.06, 6, x, 0.07, z, '#e9dcc0');
    k.lamp(0.05, x, 0.16, z, '#ffb347', 0.6);
  }
  // pavilion with paper lanterns on the near shore
  {
    const px = LX - 3.6, pz = LZ + 5.6;
    k.box(2.4, 0.3, 1.6, px, 0, pz, '#e9e0cc');
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.1, 1.3, 0.1, px + s * 1.05, 0.3, pz + t * 0.65, '#c9473a');
    pyathat(k, px, 1.6, pz, 2.4, 3, '#c9473a', '#e2ae35');
    for (let i = 0; i < 5; i++) k.lamp(0.1, px - 1 + i * 0.5, 1.4, pz + 0.75, ['#ffcf5a', '#ff6a3a', '#ffe9a8'][i % 3], 1.0);
    crowd(6, px, pz + 1.6, 1.2);
  }

  // ---------------------------------------------------------------- downtown: City Hall, colonial blocks, flats
  // City Hall (west of Sule): cream, with tiered green roofs
  {
    const x = -13.2, z = 8.2;
    k.box(6.2, 2.4, 3.2, x, 0, z, '#efe4c6');
    k.box(6.3, 0.14, 3.3, x, 2.4, z, '#c9b98e');
    for (let i = 0; i < 8; i++) {
      k.win(0.3, 0.6, x - 2.7 + i * 0.77, 0.4, z + 1.62, 0, '#ffd28a', true);
      k.win(0.3, 0.6, x - 2.7 + i * 0.77, 1.45, z + 1.62, 0, '#ffd28a', i % 2 === 0);
    }
    for (const dx of [-2.2, 0, 2.2]) pyathat(k, x + dx, 2.55, z, dx ? 1.2 : 1.8, dx ? 3 : 5, '#4f8a6a', '#e2c46a');
  }
  // a red-brick colonial court with a clock tower (east of Sule)
  {
    const x = -1.6, z = 9.4;
    k.box(5.2, 2.2, 3.0, x, 0, z, '#b4543a');
    for (let i = 0; i < 7; i++) {
      k.win(0.3, 0.6, x - 2.2 + i * 0.73, 0.35, z + 1.52, 0, '#ffd28a', true);
      k.box(0.1, 0.9, 0.05, x - 2.55 + i * 0.73, 1.2, z + 1.52, '#f1e9d8');
    }
    k.gable(5.4, 3.2, 1.0, x, 2.2, z, '#6b3a2a', 0, 0.1);
    k.box(1.0, 4.4, 1.0, x + 1.6, 0, z + 0.8, '#b4543a');
    k.cyl(0.3, 0.3, 0.05, 12, x + 1.6, 3.6, z + 1.32, '#f4efe4', { rx: Math.PI / 2 });
    k.pyramid(1.2, 1.2, 1.0, x + 1.6, 4.4, z + 0.8, '#6b3a2a');
  }
  // flats with balconies and the odd shop sign
  const flats: [number, number, number, number, number, string][] = [
    [-17, -1.5, 3.2, 2.4, 5.2, '#e9d7b9'], [-12.6, -2.6, 3.0, 2.4, 6.2, '#d6e0d8'], [-16.2, 13.2, 3.0, 2.6, 4.2, '#efe2c8'],
    [-11.2, 14.8, 2.6, 2.6, 5.0, '#e6d0d0'], [3.4, 15.2, 3.2, 2.4, 4.6, '#dde3ea'], [14.2, 9.6, 3.0, 2.8, 5.6, '#efe2c8'],
    [17.4, 4.6, 2.4, 2.4, 4.0, '#e9d7b9'], [9.4, 13.8, 2.6, 2.4, 3.8, '#d6e0d8'], [-17.6, 6.8, 2.2, 2.6, 4.4, '#dde3ea'],
  ];
  for (const [x, z, w, d, h, c] of flats) block(k, x, z, 0, w, d, h, { wall: c, band: '#b9ae98', lit: 0.55, floor: 0.95 });

  // ---------------------------------------------------------------- Thingyan: a water stage on the main road
  const MX = 3.2, MZ = 6.6;
  {
    k.box(6.4, 1.3, 2.2, MX, 0, MZ, '#3d6fb0');
    k.box(6.6, 0.12, 2.4, MX, 1.3, MZ, '#e2ae35');
    for (const s of [-3.1, -1.05, 1.05, 3.1]) k.box(0.14, 2.2, 0.14, MX + s, 1.42, MZ - 0.95, '#e2ae35');
    for (const s of [-3.1, 3.1]) k.box(0.14, 2.2, 0.14, MX + s, 1.42, MZ + 0.95, '#e2ae35');
    k.box(6.8, 0.15, 2.5, MX, 3.6, MZ, '#c9473a');
    for (const dx of [-2.2, 0, 2.2]) pyathat(k, MX + dx, 3.75, MZ, dx ? 1.3 : 1.7, dx ? 3 : 4, '#e2ae35', '#f2d27a');
    // padauk, the yellow April flower, in garlands along the front
    for (let i = 0; i < 18; i++) k.sphere(0.12, MX - 3.2 + i * 0.38, 3.5 - Math.sin((i % 6) / 5 * Math.PI) * 0.35, MZ + 1.25, '#f2c21b', 0);
    k.box(4.2, 0.5, 0.06, MX, 2.85, MZ + 1.24, '#f4efe4');
    signs.add('Thingyan 1388', 4.0, 0.46, MX, 3.1, MZ + 1.28, 0, '#c9473a', '#fff3c4');
    // hoses from the stage out over the road
    for (let i = 0; i < 5; i++) {
      const x = MX - 2.6 + i * 1.3;
      rod(k, [x, 1.55, MZ + 1.0], [x + k.r(-0.4, 0.4), 2.0, MZ - 1.6], 0.04, '#2f7a4a');
    }
    // dancers and splashers on stage
    for (let i = 0; i < 9; i++) people.push({ x: MX - 2.8 + i * 0.7, z: MZ + k.r(-0.3, 0.5), y: 1.3, ry: Math.PI, cloth: k.pick(['#f2c21b', '#e04a7a', '#2f9e5b', '#3d78c4', '#f4f1ea']) });
    // and the crowd below, soaked and happy
    crowd(26, MX, MZ - 3.4, 2.4);
    crowd(10, MX + 6, MZ - 3.0, 1.4);
  }

  // ---------------------------------------------------------------- food: three stalls on the south side
  const moh = stall(k, signs, -2.4, 14.4, 0, { sign: 'Mohinga', awning: ['#2f6b4f', '#f4f1ea'], goods: ['#d08a3a', '#f2e6c8', '#8a5a2a', '#e9dcc0'], roof: '#6b3a2a' });
  const lah = stall(k, signs, 2.0, 15.6, -0.12, { sign: 'Lahpet', awning: ['#c9473a', '#f4f1ea'], goods: ['#5a7a2a', '#c99a5a', '#e9dcc0', '#3f5a2a'], roof: '#6b3a2a' });
  const mlo = stall(k, signs, 9.8, 7.6, -0.25, { sign: 'Mont Lone', awning: ['#f2c21b', '#3d6fb0'], goods: ['#f4efe4', '#d6b07a', '#e9dcc0', '#7a5a3a'], roof: '#3d6fb0' });
  const food = { mohinga: { pos: moh.food, ry: moh.ry }, lahpet: { pos: lah.food, ry: lah.ry }, montloneyaybaw: { pos: mlo.food, ry: mlo.ry } };
  // a steaming pot on the mohinga counter, low tables and tiny stools in front of the tea shop
  {
    const [px, pz] = place(-2.4, 14.4, 0, 0.9, 0.62);
    k.cyl(0.26, 0.22, 0.36, 10, px, 1.0, pz, '#8a8a8a');
    k.cyl(0.24, 0.24, 0.02, 10, px, 1.36, pz, '#d08a3a');
  }
  for (const [tx, tz] of [[-5.6, 16.4], [-4.4, 17.4], [5.2, 17.2], [6.4, 16.2]]) {
    k.box(0.7, 0.32, 0.5, tx, 0, tz, '#e8e2d6');
    for (const [sx, sz] of [[-0.5, 0], [0.5, 0], [0, 0.45]]) {
      k.box(0.22, 0.18, 0.22, tx + sx, 0, tz + sz, k.pick(['#3d78c4', '#c9473a', '#2f9e5b']));
      people.push({ x: tx + sx, z: tz + sz, ry: Math.atan2(-sx, -sz), cloth: k.rand() < 0.5 ? k.pick(LONGYI) : k.pick(TOPS), sit: true });
    }
    k.cyl(0.05, 0.05, 0.08, 6, tx - 0.15, 0.32, tz, '#f4efe4');
    k.cyl(0.05, 0.05, 0.08, 6, tx + 0.15, 0.32, tz + 0.1, '#f4efe4');
  }
  for (const st of [moh, lah, mlo]) {
    people.push({ ...st.vendor, cloth: k.pick(LONGYI) });
    for (let i = 0; i < 2; i++) {
      const [px, pz] = st.customer(i);
      people.push({ x: px, z: pz, ry: st.ry + Math.PI, cloth: k.pick(TOPS) });
    }
  }
  // umbrellas: the shade of every Yangon pavement
  for (const [ux, uz, c] of [[-9.6, 15.6, '#c9473a'], [12.8, 14.6, '#2f6b4f'], [-12.6, 4.9, '#3d6fb0']] as [number, number, string][]) {
    k.cyl(0.03, 0.03, 1.5, 4, ux, 0, uz, '#333');
    k.cone(0.9, 0.35, 8, ux, 1.4, uz, c);
    crowd(3, ux, uz + 0.6, 0.6);
  }

  // ---------------------------------------------------------------- trees, lamps, strollers
  for (const [x, z] of [[-19, 1], [-15.5, 4.9], [-9.4, 1.4], [-3, 2], [9, 2], [12.5, 2], [16, 2.1], [19, 6], [-10.2, 18.4], [12.6, 16.8], [16.8, 12.6], [-18.6, 10.4], [4.6, -2.0], [-12.2, -9.6], [-17.6, -6.2], [4.2, -14.6], [2.6, -16.9], [-13, -14.2]] as [number, number][]) {
    if (k.rand() < 0.65) palm(k, x, z, k.r(2.4, 3.4), 0.45);
    else shadeTree(k, x, z, k.r(0.8, 1.05), k.pick(['#5e8c45', '#6a9a4a', '#4f7d3d']));
  }
  for (let i = 0; i < 10; i++) lampPost(k, -18 + i * 4, 5.75, 1.8, '#ffe2a8');
  const stroll = path([[-18, 5.4], [-9, 5.5], [-6, 7.6], [-6, 16.6], [-1, 18.4], [8, 18], [12, 12], [16, 5.4], [6, 5.2], [-2, 5.4]]);
  for (let i = 0; i < 22; i++) people.push({ x: 0, z: 0, path: stroll, u: i / 22, speed: 0.008 + k.r(0, 0.004), off: k.r(-0.4, 0.4), cloth: k.rand() < 0.6 ? k.pick(LONGYI) : k.pick(TOPS) });
  const lakeWalk = path(Array.from({ length: 12 }, (_, i) => [LX + Math.cos((i / 12) * Math.PI * 2) * 7.3, LZ + Math.sin((i / 12) * Math.PI * 2) * 5.3] as [number, number]).filter(([, z]) => z > LZ - 6));
  for (let i = 0; i < 10; i++) people.push({ x: 0, z: 0, path: lakeWalk, u: i / 10, speed: 0.006, cloth: k.pick(TOPS) });

  const folk = new People(people, ctx.mats.solid, k.rand);

  // ---------------------------------------------------------------- traffic: buses, taxis and Thingyan trucks
  const traffic = new Traffic();
  const dyn: THREE.Object3D[] = [];
  const east = path([[-22, 3.0], [22, 3.0]], false), west = path([[22, 4.2], [-22, 4.2]], false);
  const cars: [THREE.Curve<THREE.Vector3>, string, 'bus' | 'taxi' | 'pickup', number][] = [
    [east, '#d64a3a', 'bus', 0], [east, '#f4f1ea', 'taxi', 0.33], [east, '#3d6fb0', 'pickup', 0.6], [east, '#2f9e5b', 'taxi', 0.82],
    [west, '#3d78c4', 'bus', 0.15], [west, '#f2c21b', 'pickup', 0.45], [west, '#f4f1ea', 'taxi', 0.7],
  ];
  cars.forEach(([p, c, kind, u], i) => {
    const vk = vehicle(kind, c, 100 + i);
    if (kind === 'pickup') {
      // a truck full of revellers
      for (let j = 0; j < 4; j++) {
        vk.cyl(0.08, 0.1, 0.36, 6, -0.2 + (j % 2) * 0.4, 0.55, -0.2 - Math.floor(j / 2) * 0.5, vk.pick(['#f2c21b', '#e04a7a', '#3d78c4', '#f4f1ea']));
        vk.sphere(0.08, -0.2 + (j % 2) * 0.4, 1.0, -0.2 - Math.floor(j / 2) * 0.5, '#c98e66', 0);
      }
    }
    const g = group(vk, ctx);
    dyn.push(traffic.add(g, p, u, kind === 'bus' ? 0.018 : 0.024, true));
  });

  return {
    kit: k,
    signs,
    dynamic: [folk.group, ...dyn],
    update: (t, _dt, near) => {
      traffic.update(t);
      if (near) folk.update(t);
    },
    festival: {
      thingyan: new THREE.Vector3(MX, 2.6, MZ - 1.6),
      thadingyut: new THREE.Vector3(LX - 2.6, 1.2, LZ + 3.4),
      tazaungdaing: new THREE.Vector3(SX + 4.4, PY + 0.6, -7.2),
    },
    food,
    water,
    particles: [
      { kind: 'spray', n: 700, r: 3.0, h: 2.6, x: MX, z: MZ - 2.4, palette: ['#cfe8ff', '#ffffff', '#9fd0f0'] },
      { kind: 'lanterns', n: 70, r: 6.5, h: 16, x: LX, z: LZ, palette: ['#ffcf5a', '#ff9a3a', '#ffe9a8'] },
    ],
    yaw: 0.1,
    obstacles: [{ x: -4, z: -10, hw: 8.6, hd: 6.6, ry: 0 }],
  };
}

/* ============================================================== Bagan */
function bagan(ctx: Ctx): CityBuild {
  const k = new Kit(53);
  const signs = new Signs();
  plinth(k, '#d8bc8e', '#8f6f4c', '#eadbc0');
  const people: Person[] = [];
  // the Ayeyarwady along the west edge
  const rx = -13.5;
  const water = (() => {
    const s = new THREE.Shape();
    const z0 = Math.sqrt(R * R - rx * rx);
    s.moveTo(rx, -z0);
    for (let i = 0; i <= 30; i++) {
      const a = Math.PI - Math.asin(z0 / R) + (i / 30) * 2 * Math.asin(z0 / R);
      s.lineTo(Math.cos(a) * R, Math.sin(a) * R);
    }
    s.lineTo(rx, z0);
    for (let i = 10; i >= 0; i--) {
      const z = -z0 + (2 * z0 * i) / 10;
      s.lineTo(rx + Math.sin(z * 0.4) * 0.7, z);
    }
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.05, 0);
    return g;
  })();
  // sandy bank and the riverside tracks
  for (let i = 0; i < 12; i++) k.box(k.r(1.2, 2.4), 0.03, k.r(1.5, 3), rx + k.r(0.6, 1.6), 0, -15 + i * 2.7, '#e6d2a6');
  const track = '#c9a578';
  for (const pts of [
    [[-12, 12], [-6, 4.6], [0, 1.2], [8, -0.8], [18, -2]],
    [[-12, -6], [-6, -4.2], [-2, -1], [2, 4], [4, 12], [3, 19]],
    [[12, -14], [9, -9], [10, -2], [14, 6], [12, 14]],
  ] as [number, number][][])
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      k.box(0.9, 0.025, Math.hypot(x1 - x0, z1 - z0) + 0.6, (x0 + x1) / 2, 0.01, (z0 + z1) / 2, track, { ry: Math.atan2(x1 - x0, z1 - z0) });
    }

  // ---------------------------------------------------------------- Ananda: white, cross-shaped, golden spire
  const AN = { x: 3.4, z: -4.6 };
  {
    const { x, z } = AN, white = '#f3eee2', trim = '#e2d6bc';
    k.box(7.8, 0.25, 7.8, x, 0, z, '#e7dcc6');
    k.box(5.0, 2.4, 5.0, x, 0.25, z, white);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const [px, pz] = place(x, z, a, 0, 3.0);
      k.box(1.9, 1.9, 1.4, px, 0.25, pz, white, { ry: a });
      k.gable(2.1, 1.5, 0.7, px, 2.15, pz, trim, a + Math.PI / 2, 0.04);
      const [qx, qz] = place(x, z, a, 0, 3.55);
      k.gable(1.4, 0.7, 0.5, qx, 2.15, qz, white, a + Math.PI / 2, 0.04);
      k.cone(0.08, 0.45, 5, qx, 2.6, qz, '#e2ae35');
      const [dx, dz] = place(x, z, a, 0, 3.72);
      k.box(0.6, 1.1, 0.04, dx, 0.25, dz, '#2a1a14', { ry: a });
      for (const s of [-1, 1]) {
        const [wx, wz] = place(x, z, a, s * 1.7, 2.52);
        k.win(0.24, 0.4, wx, 1.2, wz, a, '#ffd28a', true);
      }
    }
    let y = 2.65;
    for (let i = 0; i < 6; i++) {
      const w = 4.6 - i * 0.48;
      k.box(w, 0.26, w, x, y, z, i % 2 ? trim : white);
      for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.cone(0.1, 0.42, 5, x + (cx * w) / 2, y + 0.26, z + (cz * w) / 2, white);
      y += 0.26;
    }
    lathe(k, [[0.95, 0], [0.92, 0.5], [0.8, 1.1], [0.6, 1.7], [0.38, 2.2], [0.18, 2.55], [0.0, 2.65]], x, y, z, 1, '#e2ae35', 4);
    k.cone(0.06, 0.7, 6, x, y + 2.55, z, '#f2d27a');
    k.lamp(0.07, x, y + 3.25, z, '#fff3c4', 1);
  }

  // ---------------------------------------------------------------- Shwezigon: the golden bell on square terraces
  const SZ = { x: -7.2, z: -10.4 };
  {
    const { x, z } = SZ;
    // enclosure wall with gates
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      for (const s of [-1, 1]) {
        const [px, pz] = place(x, z, a, s * 2.6, 4.2);
        k.box(3.4, 0.5, 0.25, px, 0, pz, '#e9dcc0', { ry: a });
      }
      const [gx, gz] = place(x, z, a, 0, 4.2);
      k.box(1.4, 1.0, 0.5, gx, 0, gz, '#f1e9d8', { ry: a });
      pyathat(k, gx, 1.0, gz, 1.1, 4, '#c9473a', '#e2ae35', a);
    }
    k.box(8.2, 0.04, 8.2, x, 0, z, '#efe6d2');
    const top = stupa(k, x, z, 2.2, '#e2ae35', { terraces: 3, base: '#efe2c4', seg: 24 });
    // staircases up the terraces on all four sides
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const [px, pz] = place(x, z, a, 0, 1.6 * 2.2 * 0.5 + 0.4);
      const [qx, qz] = place(x, z, a, 0, 1.6 * 2.2 * 0.5 - 0.4);
      beam(k, [px, 0.02, pz], [qx, 0.66, qz], 0.5, 0.08, '#e6d6b4');
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      stupa(k, x + Math.cos(a) * 3.2, z + Math.sin(a) * 3.2, 0.32, '#e8b730', { terraces: 1, hti: false, seg: 8 });
    }
    k.lamp(0.1, x, top + 0.1, z, '#fff3c4', 1.4);
    // pilgrims
    for (let i = 0; i < 10; i++) {
      const a = k.r(0, Math.PI * 2);
      people.push({ x: x + Math.cos(a) * k.r(2.4, 3.6), z: z + Math.sin(a) * k.r(2.4, 3.6), ry: k.r(0, 6), cloth: k.pick(TOPS) });
    }
  }

  // ---------------------------------------------------------------- Shwesandaw: five steep terraces, the sunset climb
  const SS = { x: 5.6, z: 7.8 };
  {
    const { x, z } = SS;
    const brick = '#c7a27a', pale = '#efe6d2';
    let y = 0;
    const steps = [6.2, 5.1, 4.1, 3.2, 2.4];
    steps.forEach((w, i) => {
      const h = 0.62 - i * 0.04;
      k.box(w, h, w, x, y, z, i % 2 ? pale : brick);
      k.box(w + 0.08, 0.06, w + 0.08, x, y + h, z, '#9a7a56');
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2;
        const [px, pz] = place(x, z, a, 0, w / 2 + 0.28);
        const [qx, qz] = place(x, z, a, 0, w / 2 - 0.3);
        beam(k, [px, y, pz], [qx, y + h + 0.03, qz], 0.55, 0.1, '#e6d6b4');
      }
      y += h;
    });
    lathe(k, [[0.95, 0], [0.95, 0.3], [0.85, 0.35], [0.85, 0.6], [0.7, 0.65], [0.7, 0.85]], x, y, z, 1, pale, 8);
    y += 0.85;
    lathe(k, [[0.62, 0], [0.62, 0.7], [0.56, 0.95], [0.42, 1.2], [0.25, 1.4], [0.2, 1.6], [0.12, 2.1], [0.05, 2.6], [0, 2.75]], x, y, z, 1, pale, 16, { smooth: true });
    k.cyl(0.06, 0.14, 0.3, 8, x, y + 2.35, z, '#e2ae35');
    // visitors on the terraces, waiting for the sun to go down
    let ty = 0;
    steps.slice(0, 4).forEach((w, i) => {
      const h = 0.62 - i * 0.04;
      ty += h;
      for (let j = 0; j < 4; j++) {
        const nw = steps[i + 1] ?? 0;
        const r = (w + nw) / 4;
        const a = k.r(0, Math.PI * 2);
        people.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: ty, ry: k.r(0, 6), cloth: k.pick(TOPS) });
      }
    });
  }

  // ---------------------------------------------------------------- the plain: dozens of brick temples and toddy palms
  const busy: [number, number, number][] = [[AN.x, AN.z, 5.6], [SZ.x, SZ.z, 5.2], [SS.x, SS.z, 4.8]];
  const ok = (x: number, z: number, pad: number) => Math.hypot(x, z) < R - 1.5 && x > rx + 2.2 && busy.every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) > br + pad);
  const temples: [number, number, number][] = [];
  for (let i = 0; i < 400 && temples.length < 28; i++) {
    const x = k.r(-R, R), z = k.r(-R, R);
    const s = k.r(0.45, 1.25);
    if (!ok(x, z, s * 1.6)) continue;
    if (temples.some(([tx, tz, ts]) => Math.hypot(x - tx, z - tz) < (s + ts) * 1.7 + 0.5)) continue;
    temples.push([x, z, s]);
  }
  for (const [x, z, s] of temples) {
    if (s < 0.7 && k.rand() < 0.5) stupa(k, x, z, s * 1.1, k.pick(['#b06a46', '#a9643f', '#c07a52']), { terraces: 2, hti: false, seg: 10 });
    else brickTemple(k, x, z, s, k.r(-0.3, 0.3), { brick: k.pick(['#b06a46', '#a9643f', '#bb7550', '#9e5a3c']), tiers: s > 0.9 ? 3 : 2, porches: s > 1 ? 4 : 1, gold: k.rand() < 0.2 });
    busy.push([x, z, s * 1.7]);
  }
  for (let i = 0; i < 300; i++) {
    const x = k.r(-R, R), z = k.r(-R, R);
    if (!ok(x, z, 0.6)) continue;
    if (k.rand() < 0.42) toddy(k, x, z, k.r(3.2, 4.6));
    else k.sphere(k.r(0.25, 0.5), x, 0.15, z, k.pick(['#8a9a5a', '#7f8f50', '#9aa866']), 0, { sy: 0.7 });
  }
  // a village of bamboo houses by the river
  for (let i = 0; i < 5; i++) {
    const x = rx + 3.2 + (i % 2) * 1.6, z = 6 + i * 2.2;
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.08, 0.5, 0.08, x + s * 0.55, 0, z + t * 0.4, '#6b5a3a');
    k.box(1.3, 0.8, 1.0, x, 0.5, z, '#c9b07a');
    k.gable(1.5, 1.2, 0.6, x, 1.3, z, '#8a7a4a', 0, 0.1);
    k.win(0.3, 0.3, x, 0.7, z + 0.51, 0, '#ffcf7a', true);
  }
  const ground = new People(
    [
      ...people,
      // monks on their morning round along the track
      ...Array.from({ length: 8 }, (_, i) => ({ x: 0, z: 0, path: path([[-12, 12], [-6, 4.6], [0, 1.2], [8, -0.8], [18, -2]], false), u: i * 0.03, speed: 0.01, cloth: '#b4532a', skin: '#c98e66', fade: true }) as Person),
    ],
    ctx.mats.solid,
    k.rand,
  );

  // ---------------------------------------------------------------- moving things: balloons, a horse cart, a river boat
  const traffic = new Traffic();
  const dyn: THREE.Object3D[] = [];
  const balloonCols = [['#e3342f', '#f0b429'], ['#f0b429', '#e3342f'], ['#3a7bd5', '#f4f1ea'], ['#2f9e5b', '#f0b429'], ['#e3342f', '#f4f1ea'], ['#f0b429', '#2f9e5b']];
  balloonCols.forEach(([a, b], i) => {
    const bk = new Kit(200 + i);
    bk.jitter = 0;
    const prof: [number, number][] = [[0.0, 0], [0.25, 0.1], [0.55, 0.45], [0.85, 1.0], [0.95, 1.5], [0.85, 2.0], [0.55, 2.35], [0.0, 2.5]];
    for (let j = 0; j < 8; j++) {
      const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(Math.max(0.001, r), h)), 2, (j / 8) * Math.PI * 2, Math.PI / 4);
      bk.add(g, j % 2 ? a : b, { y: 0.6 }, 'solid', true);
    }
    for (let j = 0; j < 4; j++) rod(bk, [Math.cos(j * 1.57) * 0.2, 0.62, Math.sin(j * 1.57) * 0.2], [Math.cos(j * 1.57) * 0.2, 0.28, Math.sin(j * 1.57) * 0.2], 0.012, '#3a3a3a');
    bk.box(0.45, 0.28, 0.45, 0, 0, 0, '#7b5234');
    bk.lamp(0.06, 0, 0.7, 0, '#ffb347', 1.2);
    const g = group(bk, ctx);
    const r0 = 6 + (i % 3) * 3.2, h = 9 + (i % 3) * 2.2;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j < 10; j++) {
      const t = (j / 10) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(t + i) * r0 + Math.sin(t * 2) * 1.5, h + Math.sin(t * 3 + i) * 0.8, Math.sin(t + i) * r0 * 0.8));
    }
    dyn.push(traffic.add(g, new THREE.CatmullRomCurve3(pts, true), i / 6, 0.0045, false, 0.15));
  });
  // horse cart
  {
    const ck = new Kit(301);
    ck.jitter = 0;
    ck.box(0.7, 0.35, 1.0, 0, 0.35, -0.4, '#7b5234');
    ck.gable(0.8, 1.0, 0.35, 0, 0.7, -0.4, '#c9b07a', Math.PI / 2, 0.05);
    for (const s of [-1, 1]) ck.cyl(0.3, 0.3, 0.06, 10, s * 0.4, 0.05, -0.4, '#5e3f28', { rz: Math.PI / 2 });
    ck.box(0.28, 0.32, 0.8, 0, 0.42, 0.7, '#8a5a32');
    for (const [lx, lz] of [[-0.1, 0.4], [0.1, 0.4], [-0.1, 1.0], [0.1, 1.0]]) ck.box(0.06, 0.42, 0.06, lx, 0, lz, '#6b4428');
    ck.box(0.14, 0.3, 0.3, 0, 0.7, 1.15, '#8a5a32', { rx: -0.6 });
    const g = group(ck, ctx);
    dyn.push(traffic.add(g, path([[-12, -6], [-6, -4.2], [-2, -1], [2, 4], [4, 12], [3, 19]], false), 0, 0.012, true));
  }
  {
    const bk = vehicle('longtail', '#7b5234', 302);
    bk.box(0.5, 0.35, 0.9, 0, 0.2, -0.1, '#e9dcc0');
    const g = group(bk, ctx);
    g.scale.setScalar(1.4);
    dyn.push(traffic.add(g, path([[rx - 3, -17], [rx - 3.4, 0], [rx - 3, 17]], false, 0.06), 0, 0.01, true));
  }

  return {
    kit: k,
    signs,
    dynamic: [ground.group, ...dyn],
    update: (t, _dt, near) => {
      traffic.update(t);
      if (near) ground.update(t);
    },
    festival: {},
    place: {
      ananda: new THREE.Vector3(AN.x, 3.4, AN.z),
      shwezigon: new THREE.Vector3(SZ.x, 2.8, SZ.z),
      shwesandaw: new THREE.Vector3(SS.x, 2.6, SS.z),
    },
    food: {},
    water,
    particles: [{ kind: 'smoke', n: 60, r: 14, h: 4, x: 2, z: 0, palette: ['#f1e3c8', '#e9d6b4'] }],
    yaw: -0.15,
  };
}

export const MYANMAR: CountryDef = {
  toXZ,
  origin: { lon: 96.0, lat: 19.5, cos: Math.cos((19.5 * Math.PI) / 180), k: 30 },
  mode: 'sphere',
  map: buildMyanmar,
  cities: { yangon, bagan },
  view: { x: 5, z: 10, dist: 860 },
};
