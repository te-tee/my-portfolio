/**
 * The first corner of Yangon: a downtown street of colonial shophouses at golden hour, a cross street,
 * tangled overhead wires, tea-shop stools on the pavement, and Shwedagon glowing at the far end.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, mbox } from '../core/builder';
import { rng } from '../core/noise';
import { asphalt, bark, concrete, corrugated, interior, leafCard, louvre, paving, plaster, type PBRSet } from '../core/textures';
import { shophouse, PLASTER_COLORS, HOME_DOOR_W } from './buildings';
import { pagoda } from './pagoda';
import { signAtlas } from './signs';
import type { Shopfront, TeaTable } from './goods';

function repeat(set: PBRSet, rx: number, ry = rx) {
  for (const t of [set.map, set.normalMap, set.roughnessMap]) t.repeat.set(rx, ry);
  return set;
}

export type ShotSpec = { name: string; pos: [number, number, number]; look: [number, number, number]; fov?: number };

export const STREET = { halfRoad: 5, walk: 3.6, crossZ0: -66, crossZ1: -79, end: -246 };

export function buildYangon() {
  const root = new THREE.Group();
  root.name = 'yangon';
  const r = rng(2026);

  // --- materials
  const pl = repeat(plaster(512), 1 / 3.2);
  const plasterMat = new THREE.MeshStandardMaterial({ map: pl.map, normalMap: pl.normalMap, roughnessMap: pl.roughnessMap, vertexColors: true, roughness: 1 });
  plasterMat.normalScale.set(0.8, 0.8);
  const lv = louvre(256);
  const shutterMat = new THREE.MeshStandardMaterial({ map: lv.map, normalMap: lv.normalMap, roughnessMap: lv.roughnessMap, vertexColors: true });
  const cg = repeat(corrugated(256), 0.6, 0.6);
  const sheetMat = new THREE.MeshStandardMaterial({ map: cg.map, normalMap: cg.normalMap, roughnessMap: cg.roughnessMap, vertexColors: true, metalness: 0.55, side: THREE.DoubleSide });
  const cc = repeat(concrete(256), 0.5);
  const concreteMat = new THREE.MeshStandardMaterial({ map: cc.map, normalMap: cc.normalMap, roughnessMap: cc.roughnessMap, vertexColors: true });
  const room = interior(512);
  room.repeat.set(1 / 3, 1 / 3);
  const interiorMat = new THREE.MeshStandardMaterial({ map: room, vertexColors: true, roughness: 1, side: THREE.BackSide, envMapIntensity: 0.2 });
  const interiorLit = new THREE.MeshStandardMaterial({ map: room, color: '#6a5440', emissive: '#ffb36b', emissiveMap: room, emissiveIntensity: 0.55, roughness: 1, side: THREE.BackSide });
  const woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1d2226', roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const ironMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.6 });
  const plasticMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
  const fabricMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const clothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const foliageMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  const atlas = signAtlas();
  const signMat = new THREE.MeshStandardMaterial({ map: atlas.tex, roughness: 0.6, vertexColors: true });

  const b = new Builder()
    .material('plaster', plasterMat)
    .material('shutter', shutterMat)
    .material('metalSheet', sheetMat)
    .material('concrete', concreteMat)
    .material('interior', interiorMat)
    .material('interiorLit', interiorLit)
    .material('wood', woodMat)
    .material('glass', glassMat)
    .material('iron', ironMat)
    .material('plastic', plasticMat)
    .material('fabric', fabricMat)
    .material('cloth', clothMat)
    .material('foliage', foliageMat)
    .material('sign', signMat);

  // --- ground: road, pavements, curbs, markings
  const { halfRoad: hr, walk, crossZ0, crossZ1, end } = STREET;
  const as = repeat(asphalt(1024), 1 / 9);
  const roadMat = new THREE.MeshStandardMaterial({ map: as.map, normalMap: as.normalMap, roughnessMap: as.roughnessMap, envMapIntensity: 1.2 });
  const roadLen = 60 - end + 40;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, roadLen).rotateX(-Math.PI / 2), roadMat);
  // the plane spans the whole block so the cross street shares it
  const uv = road.geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * roadLen, uv.getY(i) * roadLen);
  road.position.set(0, 0, 60 - roadLen / 2);
  road.receiveShadow = true;
  root.add(road);

  const pv = repeat(paving(512), 1 / 2.4);
  const pavingMat = new THREE.MeshStandardMaterial({ map: pv.map, normalMap: pv.normalMap, roughnessMap: pv.roughnessMap, vertexColors: true });
  b.material('paving', pavingMat);
  const curbH = 0.17;
  const segs: [number, number][] = [
    [60, crossZ0],
    [crossZ1, end],
  ];
  for (const side of [-1, 1]) {
    for (const [z0, z1] of segs) {
      const len = z0 - z1;
      // paving, curb and gutter sit side by side without sharing a face, so nothing flickers at a distance
      const cw = 0.22;
      b.put('paving', mbox(walk - cw, curbH, len), side * (hr + cw + (walk - cw) / 2), curbH / 2, (z0 + z1) / 2, 0, '#d8d2c8');
      b.put('concrete', mbox(cw, curbH + 0.03, len), side * (hr + cw / 2), (curbH + 0.03) / 2, (z0 + z1) / 2, 0, '#bdb7ad');
      b.put('concrete', mbox(0.3, 0.01, len - 0.02), side * (hr - 0.16), 0.007, (z0 + z1) / 2, 0, '#2a2826');
    }
  }
  // cross street pavements
  for (const sz of [crossZ0 - walk / 2, crossZ1 + walk / 2]) {
    for (const side of [-1, 1]) {
      b.put('paving', mbox(140, curbH, walk), side * (hr + 70), curbH / 2, sz, 0, '#d8d2c8');
    }
  }
  // faded centre line and a zebra crossing before the junction
  for (let z = 40; z > end; z -= 6) {
    if (z < crossZ0 + 12 && z > crossZ1 - 2) continue;
    b.put('paint', new THREE.PlaneGeometry(0.14, 2.8).rotateX(-Math.PI / 2), 0, 0.012, z, 0, '#e9e4d6');
  }
  for (let i = 0; i < 9; i++) b.put('paint', new THREE.PlaneGeometry(0.55, 3.2).rotateX(-Math.PI / 2), -hr + 0.9 + i * 1.1, 0.012, crossZ0 + 4.5, 0, '#ece7da');
  const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  b.material('paint', paintMat);

  // --- building rows
  const front = hr + walk;
  /** Phyo's building: the quest. Where its street door is, and how high its top floor sits. */
  let home: { doorX: number; doorZ: number; topY: number } | null = null;
  let shopI = 0;
  const shopfronts: Shopfront[] = [];
  let plaqueI = 0;
  const placeRow = (side: -1 | 1, z0: number, z1: number, corner: 'start' | 'end') => {
    let z = z0;
    let first = true;
    while (z - 3 > z1) {
      const rem = z - z1;
      let w = 6.5 + r() * 5;
      if (rem - w < 6.5) w = rem;
      const last = w === rem;
      const floors = r() < 0.15 ? 2 : r() < 0.7 ? 3 : 4;
      const atCorner = (corner === 'start' && first) || (corner === 'end' && last);
      // which local side faces the cross street (see placement rotations below)
      const sideFace: 'left' | 'right' | undefined = !atCorner ? undefined : corner === 'end' ? (side < 0 ? 'right' : 'left') : side < 0 ? 'left' : 'right';
      first = false;
      // the home is on the left, a short walk down from the start, just before the tea shop
      const isHome = !home && side < 0 && corner === 'end' && !atCorner && z < -26 && z - w > -60;
      const spec = {
        home: isHome,
        w,
        side: sideFace,
        d: atCorner ? 19 : 14 + r() * 5,
        floors,
        seed: Math.floor(r() * 1e6),
        shop: r() < 0.75 ? atlas.shops[shopI++ % atlas.shops.length] : undefined,
        plaque: atlas.plaques[plaqueI++ % atlas.plaques.length],
      };
      const m = new THREE.Matrix4();
      if (side < 0) m.compose(new THREE.Vector3(-front, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(1, 1, 1));
      else m.compose(new THREE.Vector3(front, 0, z - w), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), new THREE.Vector3(1, 1, 1));
      b.parent = m;
      const built = shophouse(b, spec);
      shopfronts.push({ side, z0: z, z1: z - w, home: isHome, shop: !!spec.shop });
      if (isHome) {
        // left side: local x runs towards -z, local +z faces the street (+x)
        home = { doorX: -front, doorZ: z - built.doorX, topY: built.gH + (floors - 1) * built.fh };
      }
      z -= w + 0.02;
    }
    b.parent = new THREE.Matrix4();
  };
  for (const side of [-1, 1] as const) {
    placeRow(side, 46, crossZ0, 'end');
    placeRow(side, crossZ1, end + 6, 'start');
  }
  // cross street rows (facing the cross street), a few deep so the junction reads as a city
  const placeCross = (side: -1 | 1, facing: -1 | 1, zFace: number) => {
    let x = front + 19.1;
    while (x < 95) {
      const w = 6.5 + r() * 5;
      const spec = { w, d: 13 + r() * 4, floors: r() < 0.6 ? 3 : 4, seed: Math.floor(r() * 1e6), shop: r() < 0.6 ? atlas.shops[shopI++ % atlas.shops.length] : undefined, plaque: atlas.plaques[plaqueI++ % atlas.plaques.length] };
      const m = new THREE.Matrix4();
      // facing +z (towards camera side) or -z
      const ang = facing > 0 ? 0 : Math.PI;
      const sx = side * x + (facing > 0 ? (side > 0 ? 0 : -w) : side > 0 ? w : 0);
      m.compose(new THREE.Vector3(sx, 0, zFace), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), new THREE.Vector3(1, 1, 1));
      b.parent = m;
      shophouse(b, spec);
      x += w + 0.02;
    }
    b.parent = new THREE.Matrix4();
  };
  for (const side of [-1, 1] as const) {
    placeCross(side, 1, crossZ1);
    placeCross(side, -1, crossZ0);
  }

  // --- street furniture: utility poles with tangled wires, lamps, tea-shop stools, umbrellas
  const poles: THREE.Vector3[][] = [[], []];
  for (const [i, side] of ([-1, 1] as const).entries()) {
    for (let z = 38; z > end + 10; z -= 26 + r() * 6) {
      if (z < crossZ0 + 2 && z > crossZ1 - 2) continue;
      const x = side * (hr + 0.55);
      b.put('concrete', new THREE.CylinderGeometry(0.11, 0.17, 9.5, 8), x, 4.75, z, 0, '#9d978d');
      b.put('iron', mbox(1.6, 0.08, 0.08), x, 8.6, z, 0, '#3a3a3a');
      b.put('iron', mbox(1.2, 0.08, 0.08), x, 7.9, z, 0, '#3a3a3a');
      // transformer box on some
      if (r() < 0.3) b.put('plastic', mbox(0.6, 0.9, 0.5), x - side * 0.4, 6.4, z, 0, '#7f8a85');
      poles[i].push(new THREE.Vector3(x, 8.6, z));
      // street lamp arm
      b.put('iron', new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6).rotateZ(Math.PI / 2), x - side * 0.9, 6.9, z, 0, '#2c2c2c');
      b.put('lamp', mbox(0.5, 0.12, 0.25), x - side * 1.75, 6.82, z, 0, '#ffffff');
    }
  }
  const wireMat = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.6 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#dddddd', emissive: '#ffd9a0', emissiveIntensity: 0.25 });
  b.material('lamp', lampMat);
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffad55', emissiveIntensity: 6, roughness: 0.4 });
  b.material('lantern', lanternMat);
  const wires: THREE.BufferGeometry[] = [];
  const sag = (a: THREE.Vector3, c: THREE.Vector3, droop: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const p = a.clone().lerp(c, t);
      p.y -= Math.sin(t * Math.PI) * droop;
      pts.push(p);
    }
    wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 4, false));
  };
  for (const row of poles) {
    for (let i = 0; i + 1 < row.length; i++) {
      for (let k = 0; k < 5; k++) {
        const off = new THREE.Vector3((k - 2) * 0.35, k % 2 ? -0.7 : 0, 0);
        sag(row[i].clone().add(off), row[i + 1].clone().add(off), 0.6 + r() * 0.9);
      }
      // service drops to the facades
      for (let k = 0; k < 3; k++) {
        const a = row[i].clone().add(new THREE.Vector3(0, -0.7, 0));
        const zz = row[i].z - 3 - r() * 18;
        const c = new THREE.Vector3(Math.sign(a.x) * front - Math.sign(a.x) * 0.1, 5 + r() * 4, zz);
        sag(a, c, 0.3 + r() * 0.6);
      }
    }
  }
  // a few wires straight across the street
  for (let i = 0; i < Math.min(poles[0].length, poles[1].length); i += 2) sag(poles[0][i], poles[1][i].clone().add(new THREE.Vector3(0, -0.3, -2)), 1.2);
  const wireGeo = mergeGeometries(wires);
  if (wireGeo) {
    const wm = new THREE.Mesh(wireGeo, wireMat);
    wm.castShadow = true;
    root.add(wm);
  }

  // tea shop at the corner before the junction: low tables and the famous tiny plastic stools
  const stoolCols = ['#d32f2f', '#1976d2', '#388e3c', '#f9a825'];
  const teaSpots: [number, number][] = [
    [-(hr + 1.9), crossZ0 + 7],
    [hr + 1.9, -24],
    [-(hr + 1.9), -118],
  ];
  const teaTables: TeaTable[] = [];
  for (const [tx, tz] of teaSpots) {
    for (let t = 0; t < 4; t++) {
      const cx = tx + (r() - 0.5) * 1.4;
      const cz = tz - t * 1.7 + (r() - 0.5) * 0.4;
      const tableRy = r() * 0.3;
      const table: TeaTable = { x: cx, z: cz, ry: tableRy, stools: [] };
      teaTables.push(table);
      b.put('plastic', mbox(0.7, 0.04, 0.55), cx, 0.42 + curbH, cz, tableRy, '#e8e3d8');
      for (const [lx, lz] of [
        [-0.3, -0.22],
        [0.3, -0.22],
        [-0.3, 0.22],
        [0.3, 0.22],
      ])
        b.put('plastic', mbox(0.035, 0.42, 0.035), cx + lx, 0.21 + curbH, cz + lz, 0, '#e8e3d8');
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + r();
        const sx = cx + Math.cos(a) * 0.62;
        const sz = cz + Math.sin(a) * 0.55;
        const col = stoolCols[Math.floor(r() * stoolCols.length)];
        b.put('plastic', new THREE.CylinderGeometry(0.15, 0.17, 0.035, 10), sx, 0.25 + curbH, sz, 0, col);
        b.put('plastic', new THREE.CylinderGeometry(0.13, 0.17, 0.23, 10, 1, true), sx, 0.12 + curbH, sz, 0, col);
        table.stools.push([sx, sz]);
      }
    }
    // vendor umbrella
    const ux = tx + Math.sign(tx) * -0.2;
    const uz = tz - 2.5;
    b.put('iron', new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), ux, 1.2 + curbH, uz, 0, '#555');
    const canopy = new THREE.ConeGeometry(1.5, 0.55, 8, 1, true);
    b.put('fabric', canopy, ux, 2.35 + curbH, uz, r(), ['#1565c0', '#c62828', '#2e7d32'][Math.floor(r() * 3)]);
  }

  // --- trees: big rain trees at the junction and in the park at the far end
  const leaves = leafCard(256, 4);
  const leafMat = new THREE.MeshStandardMaterial({ map: leaves, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.8 });
  const bk = repeat(bark(256), 1, 0.5);
  const barkMat = new THREE.MeshStandardMaterial({ map: bk.map, normalMap: bk.normalMap, roughnessMap: bk.roughnessMap, vertexColors: true });
  b.material('leaf', leafMat).material('bark', barkMat);
  const tree = (x: number, z: number, s: number) => {
    const h = 5 * s;
    b.put('bark', new THREE.CylinderGeometry(0.28 * s, 0.45 * s, h, 10), x, h / 2, z, 0, '#8a7a6a');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + r();
      const len = 3.2 * s;
      const limb = new THREE.CylinderGeometry(0.08 * s, 0.2 * s, len, 7);
      limb.translate(0, len / 2, 0);
      b.put('bark', limb, x, h - 0.3, z, a, '#8a7a6a', 0, 0.7 + r() * 0.3);
    }
    // canopy: clusters of crossed leaf cards forming a wide umbrella crown
    const crownR = 6.5 * s;
    for (let i = 0; i < 220; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * crownR;
      const y = h + 1.6 * s + (1 - (d / crownR) ** 2) * 2.4 * s + (r() - 0.5) * 1.2 * s;
      const card = new THREE.PlaneGeometry(2.4 * s, 2.4 * s);
      const tint = new THREE.Color('#7fa35a').multiplyScalar(0.55 + r() * 0.6);
      b.put('leaf', card, x + Math.cos(a) * d, y, z + Math.sin(a) * d, r() * Math.PI, tint, (r() - 0.5) * 1.2, (r() - 0.5) * 0.8);
    }
  };
  tree(-(hr + 2.2), crossZ1 - 6, 1.1);
  tree(hr + 2.4, crossZ0 + 9, 0.95);
  // park at the end of the street
  for (let i = 0; i < 14; i++) tree(-60 + r() * 120, end - 14 - r() * 40, 1.0 + r() * 0.6);
  b.put('concrete', mbox(40, 1.1, 0.5), 0, 0.55, end - 6, 0, '#cfc6b6');

  b.build(root, { castShadow: (k) => !['paint', 'interior', 'interiorLit', 'glass', 'lantern'].includes(k) });

  // --- the far city: hazy blocks, then the hill with Shwedagon
  const far = new Builder().material('plaster', plasterMat).material('glass', glassMat);
  for (let i = 0; i < 160; i++) {
    const zz = end - 70 - r() * 620;
    let xx = (r() - 0.5) * 900;
    if (Math.abs(xx) < 60 && zz < -560) xx += Math.sign(xx || 1) * 80; // keep the hill clear
    const w = 10 + r() * 30;
    const h = 6 + r() * (r() < 0.12 ? 55 : 18);
    far.put('plaster', mbox(w, h, 10 + r() * 20, 0.3), xx, h / 2, zz, r() * 0.6 - 0.3, new THREE.Color(PLASTER_COLORS[Math.floor(r() * PLASTER_COLORS.length)]).lerp(new THREE.Color('#e8dccb'), 0.4));
  }
  far.build(root, { castShadow: () => false });

  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffc451', metalness: 1, roughness: 0.25, envMapIntensity: 1.6 });
  goldMat.userData.skyEnv = true; // reflects the open sky, not the street canyon
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d8cbb3', roughness: 0.8 });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#33502c', roughness: 1 }));
  hill.scale.set(1.25, 0.2, 0.9);
  hill.position.set(0, -4, -960);
  root.add(hill);
  // tree blobs on the hill
  const blob = new THREE.IcosahedronGeometry(1, 1);
  const trees = new THREE.InstancedMesh(blob, new THREE.MeshStandardMaterial({ color: '#2f4a26', roughness: 1, flatShading: true }), 700);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 700; i++) {
    const a = r() * Math.PI * 2;
    const d = 90 + Math.sqrt(r()) * 230;
    const px = Math.cos(a) * d * 1.25;
    const pz = -960 + Math.sin(a) * d * 0.9;
    const t = Math.max(0, 1 - (d / 260) ** 2);
    const py = -4 + 52 * Math.sqrt(t);
    const s = 7 + r() * 9;
    m.compose(new THREE.Vector3(px, py + s * 0.4, pz), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.8, s));
    trees.setMatrixAt(i, m);
  }
  root.add(trees);
  const pg = pagoda(goldMat, stoneMat, 1.35);
  pg.position.set(0, 47, -900);
  pg.userData.pick = 'info:shwedagon';
  root.add(pg);

  const shots: ShotSpec[] = [
    { name: 'street', pos: [-1.6, 1.65, 26], look: [0.6, 7.5, -300], fov: 50 },
    { name: 'corner', pos: [3.2, 1.7, -46], look: [-8, 4.6, -73], fov: 55 },
    { name: 'balcony', pos: [-6.8, 9.5, 8], look: [2, 3.5, -120], fov: 50 },
  ];
  if (!home) throw new Error('Yangon: no building was chosen as the home');
  root.add(houseNumber(home as { doorX: number; doorZ: number }));
  const treeSpots = [
    { x: -(hr + 2.2), z: crossZ1 - 6, r: 3 },
    { x: hr + 2.4, z: crossZ0 + 9, r: 3 },
  ];
  return { root, shots, home: home as { doorX: number; doorZ: number; topY: number }, shopfronts, teaSpots, teaTables, treeSpots, pagoda: pg, curbH, front };
}

/** No. 33, engraved on the brass plate beside Phyo's door, in English and Burmese numerals. */
function houseNumber(home: { doorX: number; doorZ: number }) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c99a3f';
  g.fillRect(0, 0, 256, 160);
  g.strokeStyle = '#7a5418';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 236, 140);
  g.fillStyle = '#3a2610';
  g.textAlign = 'center';
  g.font = 'bold 76px Georgia, serif';
  g.fillText('No. 33', 128, 92);
  g.font = '700 34px WorldMyanmar, sans-serif';
  g.fillText('၃၃', 128, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.6 }));
  // the plate stands just left of the door (seen from the street), on the facade facing +x
  m.position.set(home.doorX + 0.024, 1.55, home.doorZ + HOME_DOOR_W / 2 + 0.225);
  m.rotation.y = Math.PI / 2;
  m.receiveShadow = true;
  m.name = 'house-number';
  return m;
}
