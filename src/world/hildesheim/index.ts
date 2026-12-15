/**
 * Hildesheim's Marktplatz on a December evening: blue hour, snow lying and falling, the Christmas
 * market lit among the half-timbered guild houses, the town hall's arcade glowing, the tree by the
 * fountain, and St Andreas' spire down the street to the south-west.
 *
 * The square runs x -25..25, z -21..21. Streets leave it at the north-east corner (northwards) and at
 * the south-west corner (southwards, towards the church).
 */
import * as THREE from 'three';
import { Builder, mbox } from '../core/builder';
import { rng } from '../core/noise';
import type { PBRSet } from '../core/textures';
import type { Place } from '../core/types';
import { stoneHouse, timberHouse, plane, type TimberSpec, type StoneSpec } from './houses';
import { bulbMesh, christmasTree, fountain, garland, lantern, signAtlas, snowfall, stall, STALL_NAMES, type Bulbs } from './market';
import { ashlar, clockFace, cobbleSnow, driftMap, frieze, limePlaster, roofSnow, stallFront, windowTex } from './textures';

function repeat(set: PBRSet, rx: number, ry = rx) {
  for (const t of [set.map, set.normalMap, set.roughnessMap]) t.repeat.set(rx, ry);
  return set;
}

const SQ = { x0: -25, x1: 25, z0: -21, z1: 21 };
/** The street north out of the square's north-east corner, and south out of its south-west corner. */
const NORTH_ST = { x0: 17, x1: 25, z: -60 };
const SOUTH_ST = { x0: -25, x1: -17, z: 60 };

const PLASTERS = ['#efe6d2', '#e9dcc0', '#f1e9dc', '#e6d3b4', '#e3dccd', '#ead8c8'];
const TIMBERS = ['#3a2416', '#4a2a1a', '#2e1e14', '#5a3020', '#6a2a22'];

type Row = { origin: [number, number]; rot: number; houses: ({ kind: 'timber'; w: number; s?: Partial<TimberSpec> } | { kind: 'stone'; w: number; s: Partial<StoneSpec> })[] };

/** A gradient sky for blue hour: deep blue overhead, a last cold glow low in the south-west, faint stars. */
function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#071027') },
      uMid: { value: new THREE.Color('#1a2c56') },
      uHorizon: { value: new THREE.Color('#4a5f8e') },
      uGlow: { value: new THREE.Color('#8b7aa0') },
      uGlowDir: { value: new THREE.Vector2(-0.6, 0.8).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith, uMid, uHorizon, uGlow; uniform vec2 uGlowDir; varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, -0.02);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, y));
        col = mix(col, uZenith, smoothstep(0.2, 0.85, y));
        float g = max(dot(normalize(d.xz + 1e-5), uGlowDir), 0.0);
        col += uGlow * pow(g, 4.0) * (1.0 - smoothstep(0.0, 0.3, y)) * 0.6;
        vec3 cell = floor(d * 380.0);
        float s = hash(cell);
        col += vec3(0.9, 0.95, 1.0) * step(0.9975, s) * smoothstep(0.25, 0.6, y) * 0.7;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  m.name = 'sky';
  return m;
}

export function buildHildesheim() {
  const root = new THREE.Group();
  root.name = 'hildesheim';
  const r = rng(1999);

  // --- materials
  const pl = repeat(limePlaster(256), 1 / 2.5);
  const plasterMat = new THREE.MeshStandardMaterial({ map: pl.map, normalMap: pl.normalMap, roughnessMap: pl.roughnessMap, vertexColors: true });
  plasterMat.normalScale.set(0.5, 0.5);
  const as = repeat(ashlar(512), 1 / 2.4);
  const stoneMat = new THREE.MeshStandardMaterial({ map: as.map, normalMap: as.normalMap, roughnessMap: as.roughnessMap, vertexColors: true, color: '#f2e6cc' });
  const rs = repeat(roofSnow(256), 1 / 1.6);
  const roofMat = new THREE.MeshStandardMaterial({ map: rs.map, normalMap: rs.normalMap, roughnessMap: rs.roughnessMap, vertexColors: true, color: '#e8eef8' });
  const timberMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#eef3fb', roughness: 0.9 });
  const fr = frieze();
  const friezeMat = new THREE.MeshStandardMaterial({ map: fr, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 });
  const winOn = windowTex(true, 4);
  const winLitMat = new THREE.MeshStandardMaterial({ map: winOn, emissive: '#ffffff', emissiveMap: winOn, emissiveIntensity: 1.6, roughness: 0.3 });
  const winOff = windowTex(false, 5);
  const winDarkMat = new THREE.MeshStandardMaterial({ map: winOff, roughness: 0.15, metalness: 0.2, envMapIntensity: 1.2 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#3a2216', roughness: 0.7 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#2a2018', emissive: '#ffbe6e', emissiveIntensity: 4 });
  const hallMat = new THREE.MeshStandardMaterial({ color: '#5a3c26', emissive: '#c98448', emissiveIntensity: 0.55, roughness: 0.9 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#4f8f7c', roughness: 0.55, metalness: 0.4 });
  const clockTex = clockFace();
  const clockMat = new THREE.MeshStandardMaterial({ map: clockTex, emissive: '#ffffff', emissiveMap: clockTex, emissiveIntensity: 0.35, roughness: 0.5 });
  const sf = stallFront(8);
  const stallLitMat = new THREE.MeshStandardMaterial({ map: sf, emissive: '#ffffff', emissiveMap: sf, emissiveIntensity: 1.3, roughness: 0.8 });
  const goodsMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  const atlas = signAtlas();
  const signMat = new THREE.MeshStandardMaterial({ map: atlas.tex, emissive: '#ffffff', emissiveMap: atlas.tex, emissiveIntensity: 0.45, roughness: 0.6 });
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#1d3a27', roughness: 0.9, flatShading: true });
  const goldOrnMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffbe55', emissiveIntensity: 3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d8a845', roughness: 0.3, metalness: 1 });
  const iceMat = new THREE.MeshStandardMaterial({ color: '#b9cde6', roughness: 0.12, metalness: 0.1, envMapIntensity: 1.4 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e2024', roughness: 0.5, metalness: 0.7 });

  const b = new Builder()
    .material('plaster', plasterMat)
    .material('stone', stoneMat)
    .material('roof', roofMat)
    .material('timber', timberMat)
    .material('snow', snowMat)
    .material('frieze', friezeMat)
    .material('winLit', winLitMat)
    .material('winDark', winDarkMat)
    .material('door', doorMat)
    .material('lamp', lampMat)
    .material('hall', hallMat)
    .material('copper', copperMat)
    .material('clock', clockMat)
    .material('stallLit', stallLitMat)
    .material('goods', goodsMat)
    .material('sign', signMat)
    .material('tree', treeMat)
    .material('goldOrn', goldOrnMat)
    .material('gold', goldMat)
    .material('ice', iceMat)
    .material('iron', ironMat);

  // --- the ground: snowy cobbles everywhere
  const cs = repeat(cobbleSnow(512), 1 / 2.5);
  const groundMat = new THREE.MeshStandardMaterial({ map: cs.map, normalMap: cs.normalMap, roughnessMap: cs.roughnessMap, envMapIntensity: 0.8 });
  // drifts at the scale of the square, so the cobble tile never shows as a pattern
  const drift = driftMap();
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.uDrift = { value: drift };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDrift;\nfloat gDrift;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 wuv = vMapUv * 2.5;
        float dn = texture2D(uDrift, wuv / 48.0).r * 0.7 + texture2D(uDrift, wuv / 11.0 + 0.37).r * 0.3;
        gDrift = smoothstep(0.38, 0.6, dn);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.95), gDrift * 0.92);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, gDrift);');
  };
  const gg = new THREE.PlaneGeometry(260, 260);
  const guv = gg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < guv.count; i++) guv.setXY(i, guv.getX(i) * 260, guv.getY(i) * 260);
  const ground = new THREE.Mesh(gg, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'cobbles';
  root.add(ground);

  // --- the houses round the square
  const T = (w: number, s: Partial<TimberSpec> = {}) => ({ kind: 'timber' as const, w, s });
  const S = (w: number, s: Partial<StoneSpec>) => ({ kind: 'stone' as const, w, s });
  const rows: Row[] = [
    // west side, facing east: the Bäckeramtshaus and the Knochenhauer-Amtshaus, the butchers' guild hall
    { origin: [SQ.x0, SQ.z1], rot: Math.PI / 2, houses: [T(8, { floors: 4, roof: 'gable' }), T(9, { floors: 4, roof: 'gable', ornate: true, jetty: 0.4 }), T(16, { floors: 5, roof: 'eaves', groundH: 3.4, fh: 2.6, jetty: 0.45, ornate: true, dormers: 3, d: 14, plaster: '#efe4cc', timber: '#3a2014' }), T(9, { floors: 4, roof: 'gable' })] },
    // east side, facing west: the town hall between two narrow houses
    { origin: [SQ.x1, SQ.z0], rot: -Math.PI / 2, houses: [T(9, { floors: 4, roof: 'gable' }), S(24, { d: 16, H: 13, floors: 3, arcade: 6, clock: true, ridgeTurret: true }), T(9, { floors: 3, roof: 'gable', ornate: true })] },
    // north side, facing south, open at the north-east corner
    { origin: [SQ.x0, SQ.z0], rot: 0, houses: [T(10, { floors: 4, roof: 'eaves', dormers: 1 }), T(9, { floors: 4, roof: 'gable', ornate: true }), T(8, { floors: 3, roof: 'gable' }), T(7, { floors: 4, roof: 'gable' }), T(8, { floors: 4, roof: 'eaves', dormers: 1, ground: 'stone' })] },
    // south side, facing north: the Tempelhaus, the Wedekindhaus, the Lüntzelhaus and the Rolandhaus
    { origin: [SQ.x1, SQ.z1], rot: Math.PI, houses: [S(12, { d: 12, H: 12, floors: 3, gable: true, turrets: true }), T(11, { floors: 4, roof: 'gable', ornate: true, jetty: 0.45, plaster: '#f2ead8', timber: '#4a2416' }), T(9, { floors: 4, roof: 'gable', ornate: true }), T(10, { floors: 3, roof: 'gable', ground: 'stone' })] },
    // the street north: houses on both sides and one across its end
    { origin: [NORTH_ST.x0, SQ.z0 - 10], rot: Math.PI / 2, houses: [T(10, { floors: 3, roof: 'eaves', dormers: 1 }), T(9, { floors: 4, roof: 'gable' }), T(10, { floors: 3, roof: 'gable' })] },
    { origin: [NORTH_ST.x1, NORTH_ST.z + 0.5], rot: -Math.PI / 2, houses: [T(10, { floors: 3, roof: 'gable' }), T(9, { floors: 4, roof: 'eaves', dormers: 1 }), T(10, { floors: 3, roof: 'gable', ornate: true }), T(9.5, { floors: 3, roof: 'gable' })] },
    { origin: [NORTH_ST.x0 - 1, NORTH_ST.z], rot: 0, houses: [T(10, { floors: 4, roof: 'gable', ornate: true })] },
    // the street south towards St Andreas
    { origin: [SOUTH_ST.x1, SQ.z1 + 10], rot: -Math.PI / 2, houses: [T(10, { floors: 3, roof: 'gable' }), T(9, { floors: 4, roof: 'eaves', dormers: 1 }), T(10, { floors: 3, roof: 'gable' })] },
    { origin: [SOUTH_ST.x0, SOUTH_ST.z], rot: Math.PI / 2, houses: [T(10, { floors: 3, roof: 'gable' }), T(10, { floors: 4, roof: 'gable', ornate: true }), T(9.5, { floors: 3, roof: 'eaves', dormers: 1 }), T(9.5, { floors: 3, roof: 'gable' })] },
  ];
  let seed = 10;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  for (const row of rows) {
    let along = 0;
    for (const h of row.houses) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), row.rot);
      // walk along the row in the row's local +x
      const off = new THREE.Vector3(along, 0, 0).applyQuaternion(q);
      m.compose(new THREE.Vector3(row.origin[0] + off.x, 0, row.origin[1] + off.z), q, one);
      b.parent = m.clone();
      seed++;
      if (h.kind === 'timber') {
        timberHouse(b, {
          w: h.w,
          d: 10,
          floors: 4,
          plaster: PLASTERS[Math.floor(r() * PLASTERS.length)],
          timber: TIMBERS[Math.floor(r() * TIMBERS.length)],
          roof: 'gable',
          seed,
          lit: 0.5 + r() * 0.25,
          ...h.s,
        });
      } else {
        stoneHouse(b, { w: h.w, d: 12, H: 12, floors: 3, seed, lit: 0.7, ...h.s });
      }
      along += h.w;
    }
  }
  b.parent = new THREE.Matrix4();

  // St Andreas, closing the view south: a tall sandstone tower with a green copper spire, and its nave
  const ch = { x: -21, z: 92 };
  b.put('stone', mbox(14, 74, 14), ch.x, 37, ch.z, 0, '#ffffff');
  b.put('stone', mbox(15, 0.8, 15), ch.x, 74, ch.z, 0, '#efe3c6');
  b.put('copper', new THREE.ConeGeometry(7.4, 40, 8), ch.x, 94, ch.z, Math.PI / 8, '#ffffff');
  b.put('gold', new THREE.SphereGeometry(0.8, 10, 8), ch.x, 114.5, ch.z, 0, '#ffffff');
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    b.put('winDark', plane(2.4, 9), ch.x + Math.sin(a) * 7.02, 58, ch.z + Math.cos(a) * 7.02, a);
  }
  b.put('winLit', plane(3, 6), ch.x, 20, ch.z - 7.02, Math.PI);
  b.put('stone', mbox(26, 26, 60), ch.x, 13, ch.z + 37, 0, '#ffffff');
  b.put('roof', mbox(30, 0.4, 22), ch.x - 7.6, 33, ch.z + 37, 0, '#ffffff', 0, 0.95);
  b.put('roof', mbox(30, 0.4, 22), ch.x + 7.6, 33, ch.z + 37, 0, '#ffffff', 0, -0.95);

  // --- the market
  const bulbs: Bulbs = { pos: [], col: [] };
  const stallAt = (x: number, z: number, ry: number) => {
    const sm = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), one);
    stall(b, bulbs, sm, Math.floor(r() * STALL_NAMES.length), atlas.rows, seed++);
  };
  const blockers: { x0: number; x1: number; z0: number; z1: number }[] = [];
  // north row of stalls facing south
  for (const x of [-13, -9.4, -5.8, -2.2, 1.4, 5]) {
    stallAt(x, -13, 0);
    blockers.push({ x0: x - 1.7, x1: x + 1.7, z0: -14.3, z1: -11.7 });
  }
  // south row facing north, with an aisle in the middle onto the fountain
  for (const x of [-13.2, -9.6, -6, 6, 9.6]) {
    stallAt(x, 12.5, Math.PI);
    blockers.push({ x0: x - 1.7, x1: x + 1.7, z0: 11.2, z1: 13.8 });
  }
  // a short row along the west side facing east
  for (const z of [-6, -2.4, 1.2, 4.8]) {
    stallAt(-18.5, z, Math.PI / 2);
    blockers.push({ x0: -19.8, x1: -17.2, z0: z - 1.7, z1: z + 1.7 });
  }
  fountain(b, 0, 0);
  const tree = { x: 14, z: -11.5 };
  christmasTree(b, bulbs, tree.x, tree.z, 15);
  const lanterns: [number, number][] = [
    [-22.5, -17],
    [-22.5, 17],
    [21.5, -17],
    [21.5, 17],
    [-8, 17],
    [8, -18],
    [21, NORTH_ST.z + 20],
    [-21, SOUTH_ST.z - 20],
  ];
  for (const [x, z] of lanterns) lantern(b, x, z);

  // strings of lights across the square, from the fountain column out to the facades
  const wires: number[] = [];
  const hub = new THREE.Vector3(0, 5.2, 0);
  for (const [x, y, z] of [
    [-24.4, 7.5, -10],
    [-24.4, 7.5, 10],
    [24.4, 7.5, -12],
    [24.4, 7.5, 12],
    [-12, 7.5, -20.4],
    [10, 7.5, -20.4],
    [-12, 7.5, 20.4],
    [12, 7.5, 20.4],
  ] as [number, number, number][])
    garland(bulbs, hub, new THREE.Vector3(x, y, z), 1.4, 0.55, wires);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  root.add(new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: '#141210' })));

  b.build(root, { castShadow: (k) => !['winLit', 'winDark', 'frieze', 'sign', 'stallLit', 'hall', 'clock', 'lamp', 'goldOrn', 'snow'].includes(k) });
  root.add(bulbMesh(bulbs));
  // the minimap's photo from above leaves out the sky and the falling snow
  const dome = skyDome();
  dome.userData.noMap = true;
  root.add(dome);

  // --- lights: the warm glow of the market against the cold evening
  root.add(new THREE.HemisphereLight('#4a5f8f', '#2a2a30', 0.55));
  const warm: [number, number, number, number, number][] = [
    [tree.x, 6, tree.z, 30, 22],
    [-4, 3.2, -11, 30, 14],
    [8, 3.2, 10.6, 26, 12],
    [-9, 3.2, 10.6, 22, 12],
    [-16.6, 3.2, 0, 22, 12],
    [SQ.x1 - 2, 3, 0, 24, 14],
    [0, 6, 0, 18, 16],
  ];
  for (const [x, y, z, i, d] of warm) {
    const p = new THREE.PointLight('#ffb067', i, d, 1.6);
    p.position.set(x, y, z);
    root.add(p);
  }

  const snow = snowfall(9000);
  snow.points.userData.noMap = true;
  root.add(snow.points);

  const shots = [
    { name: 'square', pos: [0, 4, 19] as [number, number, number], look: [0, 3, -10] as [number, number, number] },
    { name: 'rathaus', pos: [-10, 3, 2] as [number, number, number], look: [25, 8, 0] as [number, number, number] },
    { name: 'guild', pos: [8, 3, -2] as [number, number, number], look: [-25, 9, -2] as [number, number, number] },
    { name: 'church', pos: [-21, 2, 18] as [number, number, number], look: [-21, 40, 92] as [number, number, number] },
  ];
  return { root, shots, blockers, tree, snow };
}

/** Hildesheim, reached through the laptop in Phyo's room. */
export function hildesheimPlace(): Place {
  const { root, shots, blockers, tree, snow } = buildHildesheim();
  const moon = new THREE.Vector3(0.35, 0.75, 0.55).normalize();
  const inset = 0.7;
  return {
    id: 'hildesheim',
    root,
    shots,
    sunDir: moon,
    sunColor: '#9db6e6',
    sunIntensity: 0.9,
    shadow: { center: new THREE.Vector3(0, 0, 0), half: 60, far: 300, mapSize: 2048, bias: -0.0004, normalBias: 0.05 },
    background: new THREE.Color('#152345'),
    fog: { color: '#2d3d62', density: 0.0075 },
    exposure: 1.05,
    toneMapping: THREE.AgXToneMapping,
    probe: new THREE.Vector3(0, 3, 6),
    envIntensity: 0.6,
    ao: { radius: 0.6, intensity: 0.9 },
    bloom: { strength: 0.55, radius: 0.5, threshold: 0.8 },
    grade: { contrast: 1.08, saturation: 1.05, shadows: [0.0, 0.01, 0.04], highlights: [0.03, 0.01, -0.02], vignette: 0.45, grain: 0.03 },
    eye: 1.65,
    map: { bounds: [SQ.x0 - 10, NORTH_ST.z, SQ.x1 + 10, SOUTH_ST.z], radius: 30, base: '#1c2436', ppm: 7, exposure: 1.4 },
    diorama: {
      // by the fountain, looking north across the market
      start: [0, 9.5],
      distance: 18,
      pitch: 28,
      yaw: 0,
      tilt: 0.6,
      // keep the camera over the open square, clear of the jettied upper floors
      clamp: (cam) => {
        cam.x = THREE.MathUtils.clamp(cam.x, SQ.x0 + 2.2, SQ.x1 - 2.2);
        cam.z = THREE.MathUtils.clamp(cam.z, SQ.z0 + 2, SQ.z1 - 1.8);
      },
    },
    ground: (x, z) => {
      const inSquare = x > SQ.x0 + inset && x < SQ.x1 - inset && z > SQ.z0 + inset && z < SQ.z1 - inset;
      const inNorth = x > NORTH_ST.x0 + inset && x < NORTH_ST.x1 - inset && z <= SQ.z0 + inset && z > NORTH_ST.z + inset;
      const inSouth = x > SOUTH_ST.x0 + inset && x < SOUTH_ST.x1 - inset && z >= SQ.z1 - inset && z < SOUTH_ST.z - 1;
      if (!inSquare && !inNorth && !inSouth) return null;
      if (Math.hypot(x, z) < 3.9) return null;
      if (Math.hypot(x - tree.x, z - tree.z) < 2.0) return null;
      for (const k of blockers) if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1) return null;
      return 0;
    },
    update: (_t, dt, camera) => {
      snow.mat.uniforms.uTime.value += dt;
      snow.mat.uniforms.uCam.value.copy(camera.position);
    },
  };
}
