/**
 * Thailand: the map and Bangkok on the Chao Phraya, with Wat Arun on the Thonburi bank, the
 * Grand Palace across the water, a Songkran street, and krathongs floating down the river.
 */
import * as THREE from 'three';
import { Kit } from './kit';
import { lampPost, place, plinth, R } from './parts';
import { People, Signs, stall, type Person } from './detail';
import { group, type CityBuild, type Ctx } from './cities';
import { inside, projection, ribbon, slab, type Avoid, type CountryDef, type MapBuild } from './map';
import { Traffic, block, lanterns, palm, path, prang, road, rod, shadeTree, shophouse, stupa, thaiRoof, vehicle } from './asia';

const toXZ = projection(101.0, 13.0, 30);

const BORDER: [number, number][] = [
  [99.9, 20.45], [100.1, 20.4], [100.55, 20.15], [100.4, 19.5], [101.2, 19.5], [101.1, 18.4], [102.1, 18.2], [103.0, 18.0], [103.4, 18.4],
  [104.0, 17.6], [104.8, 17.0], [104.75, 16.0], [105.6, 15.7], [105.5, 14.4], [104.3, 14.4], [103.0, 14.3], [102.5, 13.6], [102.3, 12.7],
  [102.8, 12.0], [102.3, 12.2], [101.8, 12.6], [100.95, 12.65], [100.95, 13.4], [100.5, 13.5], [100.05, 13.4], [99.95, 12.6], [99.2, 11.0],
  [99.25, 10.4], [99.9, 9.2], [100.4, 8.4], [100.3, 7.6], [101.0, 6.9], [101.6, 6.8], [102.1, 6.2], [101.8, 5.75], [101.1, 5.7], [100.4, 6.5],
  [100.1, 6.5], [99.6, 7.4], [98.4, 7.9], [98.3, 8.9], [98.6, 9.9], [98.75, 10.35], [99.65, 11.8], [99.1, 12.6], [99.15, 13.8], [98.6, 14.2],
  [98.4, 15.3], [98.55, 16.1], [98.5, 16.95], [97.65, 17.9], [97.35, 18.55], [97.75, 18.55], [98.9, 19.75], [99.5, 20.15],
];

const RIVERS: { w: number; pts: [number, number][] }[] = [
  // Ping into the Chao Phraya, down to the Gulf
  { w: 1.4, pts: [[98.98, 18.8], [99.3, 17.6], [99.5, 17.0], [99.9, 16.2], [100.1, 15.7], [100.2, 15.0], [100.55, 14.35], [100.5, 13.75], [100.58, 13.5]] },
  // Nan
  { w: 0.9, pts: [[100.78, 18.8], [100.6, 17.6], [100.25, 16.8], [100.1, 15.7]] },
  // Mun, across the northeast to the Mekong
  { w: 0.9, pts: [[102.1, 14.9], [103.0, 15.2], [104.0, 15.25], [104.9, 15.3], [105.5, 15.32]] },
  // the Mekong along the border
  { w: 1.5, pts: [[100.1, 20.38], [100.55, 20.15], [101.2, 19.5], [101.1, 18.4], [102.1, 18.2], [103.0, 18.0], [103.4, 18.4], [104.0, 17.6], [104.8, 17.0], [104.75, 16.0], [105.6, 15.7]] },
];

function buildThailand(avoid: Avoid): MapBuild {
  const outline = BORDER.map(([lo, la]) => toXZ(lo, la));
  const land = slab(outline, '#a9c07c', '#71784e');
  const rivers = RIVERS.map((r) => ribbon(r.pts.map(([lo, la]) => new THREE.Vector2(...toXZ(lo, la))), r.w * 0.5, 0.06));
  const kit = new Kit(13);
  const free = (x: number, z: number, pad = 0) => inside(x, z, outline) && avoid.every((a) => Math.hypot(x - a.x, z - a.z) > a.r + pad);
  // the northern hills and the western ranges along the Myanmar border
  for (const [lo, la, rx, rz] of [[99.6, 18.9, 20, 18], [98.9, 15.6, 7, 22], [99.2, 9.5, 6, 14], [101.7, 16.6, 8, 8]] as [number, number, number, number][]) {
    const [hx, hz] = toXZ(lo, la);
    for (let i = 0; i < 190; i++) {
      const a = kit.r(0, Math.PI * 2), r = Math.sqrt(kit.rand());
      const x = hx + Math.cos(a) * r * rx * 2.5, z = hz + Math.sin(a) * r * rz * 2.5;
      if (!free(x, z, 3)) continue;
      const h = kit.r(3, 7) * (1.2 - r * 0.6);
      kit.cone(h * 0.9, h, 6, x, -0.3, z, kit.pick(['#7f9468', '#8aa070', '#6f8a5e']), { ry: kit.r(0, 3) });
      if (i % 3 === 0) kit.cone(0.7, 1.9, 5, x + 1, 0, z + 1, kit.pick(['#3f6b4d', '#4b7a52']));
    }
  }
  // rice fields across the central plain and the northeast
  for (let i = 0; i < 560; i++) {
    const [cx, cz] = i < 300 ? toXZ(kit.r(99.6, 101.2), kit.r(13.9, 16.4)) : toXZ(kit.r(101.8, 105), kit.r(14.6, 17.4));
    if (!free(cx, cz, 1)) continue;
    kit.box(kit.r(2, 4.5), 0.06, kit.r(1.6, 3.4), cx, 0, cz, kit.pick(['#a6c46a', '#b6cf76', '#9cbc60', '#c9cf7a']), { ry: kit.r(-0.25, 0.25) });
  }
  // palms down the peninsula, and golden chedis here and there
  for (let i = 0; i < 300; i++) {
    const [x, z] = i < 170 ? toXZ(kit.r(98.4, 101.6), kit.r(6.2, 12.2)) : toXZ(kit.r(99, 104.5), kit.r(13.5, 18.5));
    if (!free(x, z, 2)) continue;
    if (i % 7 === 0) stupa(kit, x, z, 0.45, '#e8b730', { terraces: 1, hti: false, seg: 8 });
    else palm(kit, x, z, kit.r(1.6, 2.4), 0.35);
  }
  // other cities: a spire each (Chiang Mai, Ayutthaya, Khon Kaen, Phuket)
  for (const [lo, la] of [[98.98, 18.79], [100.57, 14.35], [102.83, 16.43], [98.39, 7.88]] as [number, number][]) {
    const [x, z] = toXZ(lo, la);
    if (!free(x, z, 1)) continue;
    kit.cyl(1.5, 1.7, 0.3, 12, x, 0, z, '#e9e0cc');
    prang(kit, x, z, 0.35);
  }
  return { land, rivers, kit, outline };
}

const OUTFIT = ['#f4f1ea', '#3a7bd5', '#e8a0b0', '#f0b429', '#2f9e5b', '#e3342f', '#7a5a9a', '#2c3038', '#6ad0f0'];
const FLORAL = ['#2fa0d8', '#e84a8a', '#f0b429', '#4fc07a', '#f07a3a'];

/* ============================================================== Bangkok */
function bangkok(ctx: Ctx): CityBuild {
  const k = new Kit(91);
  const signs = new Signs();
  plinth(k, '#d6cfbf', '#8f8676', '#efe8da');
  const folk: Person[] = [];
  const crowd = (n: number, x: number, z: number, r: number, o: Partial<Person> = {}) => {
    for (let i = 0; i < n; i++) {
      const a = k.r(0, Math.PI * 2), rr = Math.sqrt(k.rand()) * r;
      folk.push({ x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr, ry: k.r(0, 6.28), cloth: k.pick(OUTFIT), ...o });
    }
  };

  // ---------------------------------------------------------------- the Chao Phraya
  const centre: [number, number][] = [[-1.5, -22], [-2.4, -12], [-1.6, -3], [0.2, 6], [1.2, 13], [0.4, 22]];
  const curve = new THREE.CatmullRomCurve3(centre.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const W = 2.9;
  const left: THREE.Vector2[] = [], right: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    left.push(new THREE.Vector2(p.x - t.z * W, -(p.z + t.x * W)));
    right.push(new THREE.Vector2(p.x + t.z * W, -(p.z - t.x * W)));
  }
  const river = new THREE.Shape([...left, ...right.reverse()]);
  const water = new THREE.ShapeGeometry(river);
  water.rotateX(-Math.PI / 2);
  water.translate(0, 0.06, 0);
  // embankments
  for (let i = 0; i < 40; i += 2) {
    const u = i / 40, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    for (const s of [-1, 1]) k.box(0.3, 0.3, 1.3, p.x + s * t.z * (W + 0.15), 0, p.z - s * t.x * (W + 0.15), '#b7afa1', { ry: Math.atan2(t.x, t.z) });
  }

  // ---------------------------------------------------------------- Wat Arun on the Thonburi bank
  const WA = { x: -10.4, z: -3.6 };
  {
    const { x, z } = WA;
    k.box(9.4, 0.3, 9.4, x, 0, z, '#e9e1cf');
    prang(k, x, z, 1.55);
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) prang(k, x + cx * 3.5, z + cz * 3.5, 0.55);
    // the riverside pier and its pavilion
    k.box(2.6, 0.2, 1.6, -5.2, 0, z, '#9a7450');
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.1, 1.3, 0.1, -5.2 + s * 1.1, 0.2, z + t * 0.6, '#f1e9d8');
    thaiRoof(k, -5.2, 1.5, z, 0, 2.8, 1.8, 0.9, { tiers: 2 });
    for (let i = 0; i < 8; i++) k.lamp(0.07, x - 4.4 + i * 1.25, 0.5, z + 4.6, '#ffd27a', 0.9);
    crowd(10, x + 2.4, z + 5.4, 1.6);
  }
  // Thonburi: wooden houses, temples and trees
  for (const [x, z, ry] of [[-13.4, 6.4, 0.1], [-10.2, 7.6, -0.1], [-15.8, 9.8, 0.2], [-8.4, 11.4, 0], [-12.6, 13.2, 0.1], [-6.8, 15.6, -0.15], [-14.2, -11.4, 0], [-10.4, -13.6, 0.2]] as [number, number, number][]) {
    k.box(2.2, 1.2, 1.8, x, 0, z, k.pick(['#c9a072', '#b88a5a', '#e0c49a']), { ry });
    k.gable(2.5, 2.1, 1.0, x, 1.2, z, k.pick(['#8a4a2a', '#5a6a4a', '#b6553a']), ry, 0.15);
    const [wx, wz] = place(x, z, ry, 0, 0.92);
    k.win(0.4, 0.4, wx, 0.45, wz, ry, '#ffd28a', k.rand() < 0.7);
  }
  {
    // a smaller temple hall on the west bank
    const x = -14.4, z = -6.4;
    k.box(3.4, 1.4, 2.2, x - 2.6, 0, z + 9.6, '#f4efe4');
    thaiRoof(k, x - 2.6, 1.4, z + 9.6, Math.PI / 2, 2.6, 3.8, 1.4, { tiers: 3 });
  }
  for (const [x, z] of [[-17.6, 2.2], [-6.4, 8.8], [-16.8, -2.4], [-7.0, -10.2], [-11.4, 17.2], [-4.8, 19.2], [-17.8, 13.6]] as [number, number][]) {
    if (k.rand() < 0.6) palm(k, x, z, k.r(2.4, 3.2), 0.5);
    else shadeTree(k, x, z, k.r(0.85, 1.05), k.pick(['#4f8a45', '#5e9a4a']));
  }

  // ---------------------------------------------------------------- the Grand Palace across the river
  const GP = { x: 9.8, z: -9.4 };
  {
    const { x, z } = GP;
    // white crenellated walls
    for (const [dx, dz, w, d] of [[0, -4.6, 10.4, 0.35], [0, 4.6, 10.4, 0.35], [-5.2, 0, 0.35, 9.6], [5.2, 0, 0.35, 9.6]] as [number, number, number, number][]) {
      k.box(w, 0.9, d, x + dx, 0, z + dz, '#f6f2e8');
      const n = Math.round(Math.max(w, d) / 0.6);
      for (let i = 0; i < n; i++) k.box(w > d ? 0.22 : 0.4, 0.22, w > d ? 0.4 : 0.22, x + dx + (w > d ? -w / 2 + (i + 0.5) * (w / n) : 0), 0.9, z + dz + (w > d ? 0 : -d / 2 + (i + 0.5) * (d / n)), '#f6f2e8');
    }
    k.box(10, 0.05, 9, x, 0, z, '#e4dccb');
    // the Emerald Buddha hall: orange and green tiered roof, gold trim
    k.box(2.6, 1.6, 4.6, x - 2.4, 0, z + 0.6, '#f4efe4');
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.14, 1.6, 0.14, x - 2.4 + s * 1.38, 0, z - 1.4 + i * 1.0, '#e8b730');
    thaiRoof(k, x - 2.4, 1.6, z + 0.6, Math.PI / 2, 5.0, 3.0, 1.8, { tiers: 3 });
    // Phra Si Rattana, the golden chedi
    stupa(k, x + 1.6, z - 2.4, 1.15, '#e8b730', { terraces: 2, base: '#f4efe4', seg: 18 });
    // Chakri Maha Prasat: a Western hall under three Thai spires
    k.box(5.0, 1.8, 2.0, x + 1.8, 0, z + 2.6, '#f6f2e8');
    for (let i = 0; i < 7; i++) k.win(0.3, 0.6, x - 0.6 + i * 0.75, 0.6, z + 3.62, 0, '#ffd28a', true);
    for (const dx of [-1.8, 0, 1.8]) {
      thaiRoof(k, x + 1.8 + dx, 1.8, z + 2.6, Math.PI / 2, 1.8, 1.6, 0.9, { tiers: 2 });
      k.cone(0.22, 2.0, 6, x + 1.8 + dx, 2.9, z + 2.6, '#e8b730');
    }
    // the gate and its guards
    k.box(1.6, 1.6, 0.6, x - 1.6, 0, z + 4.6, '#f6f2e8');
    k.cone(0.4, 1.3, 4, x - 1.6, 1.6, z + 4.6, '#e8b730');
    crowd(14, x + 0.8, z + 0.2, 2.2);
    crowd(8, x - 1.6, z + 6, 1.2);
  }

  // ---------------------------------------------------------------- Songkran on a street of shophouses
  road(k, [[3.4, 6.2], [21, 6.2]], 2.4, '#77726b');
  road(k, [[3.4, 15.2], [3.4, -21]], 1.8, '#77726b');
  const names = ['Guesthouse', 'Massage', 'Coffee', 'Mango', 'Tailor', 'Noodles', 'Books', 'Silk'];
  for (let i = 0; i < 5; i++) {
    shophouse(k, signs, 5.8 + i * 2.2, 3.0, 0, 2.1, 2.8, { floors: 3, wall: k.pick(['#f3c6a5', '#f7efe0', '#bfe0d0', '#f6dfa0', '#c9d8f0']), shutter: k.pick(['#3a6fa8', '#8a3a2a', '#2f6b4f']), sign: names[i], signBg: '#1f5f8b', signFg: '#fff6dc' });
    shophouse(k, signs, 6.4 + i * 2.2, 9.4, Math.PI, 2.1, 2.8, { floors: 2, wall: k.pick(['#f3c6a5', '#f7efe0', '#bfe0d0', '#f6dfa0']), shutter: k.pick(['#3a6fa8', '#8a3a2a', '#2f6b4f']), sign: names[(i + 5) % names.length], signBg: '#8a1f1a', signFg: '#fff6dc' });
  }
  // the water fight: people lining the street with buckets and water guns, barrels on the kerb
  for (let i = 0; i < 46; i++) {
    const x = k.r(4.6, 18), z = k.r(4.8, 7.6);
    folk.push({ x, z, ry: k.r(0, 6.28), cloth: k.pick(FLORAL), hat: k.rand() < 0.25 ? '#f4f1ea' : null });
  }
  for (let i = 0; i < 6; i++) {
    k.cyl(0.24, 0.22, 0.55, 10, 5.2 + i * 2.4, 0, 4.7, '#3a7bd5');
    k.cyl(0.22, 0.22, 0.02, 10, 5.2 + i * 2.4, 0.55, 4.7, '#9fd0f0');
  }
  // flags and bunting across the street
  for (let i = 0; i < 5; i++) {
    const x = 6 + i * 2.6;
    k.lights({ x, y: 2.8, z: 4.4 }, { x: x + 0.4, y: 2.8, z: 8.0 }, 8, 0.3, ['#e3342f', '#f4f1ea', '#1f5f8b', '#f0b429'], 0.4, 0.06);
  }

  // ---------------------------------------------------------------- food: a pad thai wok cart and a tom yum kitchen
  const pt = stall(k, signs, 7.0, 14.0, 0, { sign: 'Pad Thai', w: 2.6, wood: '#c9473a', roof: '#3a7bd5', awning: ['#3a7bd5', '#f4f1ea'], signBg: '#c9473a', signFg: '#fff6dc', goods: ['#d9a066', '#f4f1e4', '#9cc84a', '#e8b05a'] });
  {
    // the wok on its burner, flames licking up
    const [wx, wz] = place(7.0, 14.0, 0, 0.8, 0.6);
    k.cyl(0.22, 0.14, 0.4, 8, wx, 0.98, wz, '#2c3038');
    k.add(new THREE.SphereGeometry(0.34, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#3a3a3a', { x: wx, y: 1.55, z: wz }, 'solid', true);
    k.cone(0.12, 0.3, 6, wx, 1.22, wz, '#ff8a3a', {}, 'lamp');
    k.halo(wx, 1.4, wz, '#ff8a3a', 1.6);
  }
  const ty = stall(k, signs, 13.2, 14.4, -0.2, { sign: 'Tom Yum', w: 2.8, wood: '#e9e3d6', roof: '#2f6b4f', awning: ['#2f9e5b', '#f4f1ea'], signBg: '#2f6b4f', signFg: '#fff6dc', goods: ['#d9622e', '#f07a4a', '#d8dca0', '#3f7a2a'] });
  {
    const [px, pz] = place(13.2, 14.4, -0.2, -0.85, 0.6);
    k.cyl(0.22, 0.2, 0.3, 10, px, 1.0, pz, '#b8b8b8');
    k.cyl(0.2, 0.2, 0.02, 10, px, 1.3, pz, '#d9622e');
  }
  // plastic stools and steel tables on the pavement
  for (const [tx, tz] of [[10.2, 16.6], [16.0, 16.0]] as [number, number][]) {
    k.box(0.8, 0.6, 0.6, tx, 0, tz, '#c9cdd0');
    for (const [sx, sz] of [[-0.6, 0], [0.6, 0], [0, 0.55]]) {
      k.cyl(0.14, 0.12, 0.36, 8, tx + sx, 0, tz + sz, k.pick(['#e3342f', '#3a7bd5', '#2f9e5b']));
      folk.push({ x: tx + sx, z: tz + sz, ry: Math.atan2(-sx, -sz), cloth: k.pick(OUTFIT), sit: true });
    }
  }
  for (const st of [pt, ty]) {
    folk.push({ ...st.vendor, cloth: '#f4f1ea' });
    for (let i = 0; i < 3; i++) {
      const [px, pz] = st.customer(i);
      folk.push({ x: px, z: pz, ry: st.ry + Math.PI, cloth: k.pick(OUTFIT) });
    }
  }
  // shrine with garlands at the corner (every Bangkok street has one)
  {
    const x = 18.6, z = 9.8;
    k.box(0.4, 1.0, 0.4, x, 0, z, '#f4efe4');
    k.box(0.8, 0.5, 0.6, x, 1.0, z, '#e8b730');
    thaiRoof(k, x, 1.5, z, 0, 0.9, 0.7, 0.4, { tiers: 2 });
    for (let i = 0; i < 6; i++) k.sphere(0.08, x - 0.3 + i * 0.12, 0.95, z + 0.33, '#f2c21b', 0);
  }

  // ---------------------------------------------------------------- the skytrain on the east edge, towers behind
  const BX = 16.8;
  for (let i = 0; i < 7; i++) {
    const z = -14 + i * 4.4;
    if (Math.hypot(BX, z) > R - 1.2) continue;
    k.box(0.5, 3.2, 0.5, BX, 0, z, '#bcc2c6');
  }
  k.box(1.4, 0.35, 26, BX, 3.2, -1, '#d9dde0');
  for (const [x, z, h, c] of [[11.6, -16.6, 9, '#bcd2e0'], [19.0, -5.4, 7, '#d0d6da'], [19.2, 1.4, 6, '#9fb4c4']] as [number, number, number, string][]) {
    if (Math.hypot(x, z) < R - 1) block(k, x, z, 0, 2.2, 2.2, h, { wall: c, glass: true, lit: 0.55, floor: 0.6, roof: '#9aa4aa' });
  }
  for (let i = 0; i < 6; i++) lampPost(k, 4.6, -16 + i * 6, 1.9, '#fff1c4');
  for (const [x, z] of [[4.6, -13.4], [4.8, 0.8], [5.2, 11.6], [19.4, 6.2], [9.4, 17.6]] as [number, number][]) palm(k, x, z, k.r(2.6, 3.4), 0.4);

  // ---------------------------------------------------------------- Loy Krathong on the river
  for (let i = 0; i < 26; i++) {
    const u = k.r(0.05, 0.95), p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const off = k.r(-W * 0.85, W * 0.85);
    const x = p.x + t.z * off, z = p.z - t.x * off;
    if (i % 3) continue;
    k.lamp(0.05, x, 0.18, z, '#ffb347', 0.6);
  }
  // people on the steps with their floats, ready to let go
  crowd(12, 3.8, 9.8, 0.9, { cloth: '#f4f1ea' });
  crowd(10, -4.6, 2.2, 1.0);
  const lanternsAt: [number, number][] = [[-5.6, -0.4], [4.0, 0.8]];
  for (const [x, z] of lanternsAt) lanterns(k, [x, 2.2, z - 3], [x, 2.2, z + 3], 6, 0.35, ['#ffcf5a', '#ff9a3a']);

  const folkMesh = new People(folk, ctx.mats.solid, k.rand);

  // ---------------------------------------------------------------- moving things
  const traffic = new Traffic();
  const dyn: THREE.Object3D[] = [];
  // krathongs: banana-leaf lotus floats with a candle and incense, drifting down
  for (let i = 0; i < 14; i++) {
    const fk = new Kit(800 + i);
    fk.jitter = 0;
    fk.cyl(0.22, 0.18, 0.1, 10, 0, 0, 0, '#d9c49a');
    for (let j = 0; j < 8; j++) fk.cone(0.07, 0.2, 4, Math.cos(j * 0.785) * 0.17, 0.06, Math.sin(j * 0.785) * 0.17, '#4f8a3c', { rx: Math.sin(j * 0.785) * 0.6, rz: -Math.cos(j * 0.785) * 0.6 });
    fk.sphere(0.07, 0, 0.14, 0, k.pick(['#f2c21b', '#e84a8a', '#f4f1ea']), 0);
    fk.lamp(0.035, 0, 0.26, 0, '#ffc25a', 0.9);
    const off = ((i % 5) - 2) * 0.9;
    const pts = centre.map(([x, z]) => [x + off, z] as [number, number]);
    dyn.push(traffic.add(group(fk, ctx), path(pts, false, 0.06), i / 14, 0.006, true, 0.02));
  }
  // long-tail boats and a river express boat
  const up = path(centre.map(([x, z]) => [x - 1.4, z] as [number, number]).reverse(), false, 0.06);
  const down = path(centre.map(([x, z]) => [x + 1.4, z] as [number, number]), false, 0.06);
  ([[up, '#2f6b8a', 0.1], [down, '#c9473a', 0.45], [up, '#e8b730', 0.7]] as [THREE.Curve<THREE.Vector3>, string, number][]).forEach(([p, c, u], i) => {
    dyn.push(traffic.add(group(vehicle('longtail', c, 900 + i), ctx), p, u, 0.022, true, 0.03));
  });
  {
    const ek = new Kit(950);
    ek.jitter = 0;
    ek.box(1.0, 0.4, 4.0, 0, 0, 0, '#f4f1ea');
    ek.cone(0.5, 0.8, 4, 0, 0, 2.3, '#f4f1ea', { rx: Math.PI / 2, ry: Math.PI / 4 });
    ek.box(0.9, 0.5, 3.0, 0, 0.4, -0.3, '#e8f0f4');
    ek.box(1.02, 0.1, 4.02, 0, 0.3, 0, '#e07b2a');
    ek.box(0.95, 0.06, 3.1, 0, 0.9, -0.3, '#e07b2a');
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) ek.win(0.04, 0.25, s * 0.46, 0.55, -1.6 + j * 0.5, s * Math.PI / 2, '#ffe2a6', true);
    dyn.push(traffic.add(group(ek, ctx), down, 0.2, 0.015, true, 0.02));
  }
  // tuk-tuks and taxis
  const streetE = path([[3, 5.6], [22, 5.6]], false), streetW = path([[22, 6.8], [3.8, 6.8], [4.0, -22]], false), avenue = path([[2.9, -22], [2.9, 15]], false);
  ([[streetE, 'tuktuk', '#2f6b8a', 0], [streetE, 'taxi', '#e84a8a', 0.5], [streetW, 'tuktuk', '#e8b730', 0.2], [avenue, 'taxi', '#2f9e5b', 0.1], [avenue, 'tuktuk', '#c9473a', 0.55], [streetW, 'pickup', '#f4f1ea', 0.7]] as [THREE.Curve<THREE.Vector3>, 'tuktuk' | 'taxi' | 'pickup', string, number][]).forEach(([p, kind, c, u], i) => {
    dyn.push(traffic.add(group(vehicle(kind, c, 960 + i), ctx), p, u, 0.02, true));
  });
  // the skytrain gliding along its viaduct
  const train = (() => {
    const tk = new Kit(990);
    tk.jitter = 0;
    for (let i = 0; i < 3; i++) {
      tk.box(1.0, 0.8, 2.4, 0, 0, -2.5 + i * 2.5, '#f4f6f6');
      tk.box(1.02, 0.15, 2.42, 0, 0.1, -2.5 + i * 2.5, '#2f9e5b');
      for (const s of [-1, 1]) tk.win(0.04, 0.35, s * 0.5, 0.35, -2.5 + i * 2.5, s * Math.PI / 2, '#ffe2a6', true);
    }
    return group(tk, ctx);
  })();
  const trainPath = path([[BX, -13.5], [BX, 11.5]], false, 3.55);
  dyn.push(traffic.add(train, trainPath, 0, 0.02, true));
  rod(k, [BX, 3.55, -13.4], [BX, 3.55, 11.4], 0.02, '#888', 3);

  return {
    kit: k,
    signs,
    dynamic: [folkMesh.group, ...dyn],
    update: (t, _dt, near) => {
      traffic.update(t);
      if (near) folkMesh.update(t);
    },
    festival: {
      songkran: new THREE.Vector3(11.6, 2.2, 6.2),
      loykrathong: new THREE.Vector3(0.2, 1.0, 5.6),
    },
    food: { padthai: { pos: pt.food, ry: pt.ry }, tomyum: { pos: ty.food, ry: ty.ry } },
    water,
    particles: [
      { kind: 'spray', n: 900, r: 6.5, h: 2.4, x: 11.4, z: 6.2, palette: ['#cfe8ff', '#ffffff', '#9fd0f0'] },
      { kind: 'lanterns', n: 60, r: 5, h: 15, x: 0, z: 3, palette: ['#ffcf5a', '#ff9a3a', '#ffe9a8'] },
    ],
    yaw: 0.12,
  };
}

export const THAILAND: CountryDef = {
  toXZ,
  origin: { lon: 101.0, lat: 13.0, cos: Math.cos((13 * Math.PI) / 180), k: 30 },
  mode: 'sphere',
  map: buildThailand,
  cities: { bangkok },
  view: { x: 10, z: 0, dist: 720 },
};
