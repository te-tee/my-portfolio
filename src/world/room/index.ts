/**
 * Phyo's room: the top floor of an old colonial building in downtown Yangon. Teak floorboards,
 * lime-washed walls, two tall arched windows onto the street, the low sun streaming across the floor.
 * Phyo naps on the couch; the résumé lies on the desk beside an open laptop; the painting on the
 * back wall leads to the hidden meadow.
 */
import * as THREE from 'three';
import { Builder, mbox } from '../core/builder';
import { fbm, fbm2, rng, smooth } from '../core/noise';
import { makePBR } from '../core/textures';
import type { Place } from '../core/types';
import { makeWalker } from '../core/walker';
import { fallbackView, laptopScreen, meadowPainting, resumePage } from './art';

/** Interior half sizes and height. The window wall is +x (the street), the back wall is -z. */
export const ROOM = { hx: 3.5, hz: 2.75, h: 3.4, t: 0.3 };

/** Painting, desk and door positions: points of interest for the visitor. */
const PAINTING = { x: -0.6, y: 1.72, w: 1.5, h: 1.06 };
const DESK = { x0: 0.85, x1: 2.55, d: 0.72, h: 0.76 };
const DOOR = { z: 1.95, w: 1.0, h: 2.35 };
const WINDOWS = [-0.85, 1.95];
const WIN = { w: 1.2, sill: 0.55, h: 2.45 };
/** Golden hour, low: the same sun as the street, a touch lower, so its patch finds the painting. */
const SUN = new THREE.Vector3(0.62, 0.14, 0.72).normalize();

function teakBoards() {
  // 8 boards across the tile, each with its own tone, grain running along v
  return makePBR(512, (u, v) => {
    const boards = 8;
    const bi = Math.floor(u * boards);
    const bu = (u * boards) % 1;
    const shift = (bi * 0.37) % 1;
    const vv = (v + shift) % 1;
    const tone = 0.82 + ((bi * 7919) % 13) / 13 * 0.3;
    const grain = fbm2(u * 4 + bi, vv, 2, 60, 4, 3 + bi);
    const knot = smooth(0.78, 0.86, fbm(u, vv, 10, 3, 9 + bi)) * 0.25;
    const seam = smooth(0.0, 0.04, bu) * smooth(0.0, 0.04, 1 - bu);
    const endJoint = smooth(0, 0.01, Math.abs(((vv * 2) % 1) - 0.5) - 0.0);
    const l = tone * (0.75 + grain * 0.35 - knot) * (0.55 + 0.45 * seam);
    return { r: 0.5 * l, g: 0.3 * l, b: 0.16 * l, h: seam * 0.6 + grain * 0.15 + endJoint * 0.02, rough: 0.42 + grain * 0.2 + (1 - seam) * 0.3 };
  }, 3);
}

/** Lime-washed plaster: soft clouds of tone and a faint trowel texture, no weather stains indoors. */
function limewash() {
  return makePBR(512, (u, v) => {
    const m = fbm(u, v, 3, 5, 3);
    const f = fbm(u, v, 36, 3, 9);
    const trowel = fbm2(u, v, 10, 4, 3, 17);
    const l = 0.9 + (m - 0.5) * 0.12 + (f - 0.5) * 0.04 + (trowel - 0.5) * 0.04;
    return { r: l, g: l * 0.965, b: l * 0.9, h: m * 0.25 + f * 0.25 + trowel * 0.2, rough: 0.88 + f * 0.1 };
  }, 1.5);
}

/** A wall slab along local x 0..L facing +z (inside), thickness behind, with holes. */
function wallSlab(L: number, H: number, t: number, holes: THREE.Path[]) {
  // the slab starts below the floorboards, so the floor's edge is buried in it and never catches the sun
  const s = new THREE.Shape();
  s.moveTo(0, -0.2);
  s.lineTo(L, -0.2);
  s.lineTo(L, H);
  s.lineTo(0, H);
  s.lineTo(0, -0.2);
  s.holes.push(...holes);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 12 });
  g.translate(0, 0, -t);
  // metre UVs on the inside face come from the shape's x/y already
  return g;
}

function archPath(x: number, y: number, w: number, h: number) {
  const p = new THREE.Path();
  const r = w / 2;
  p.moveTo(x, y);
  p.lineTo(x + w, y);
  p.lineTo(x + w, y + h - r);
  p.absarc(x + r, y + h - r, r, 0, Math.PI, false);
  p.lineTo(x, y);
  return p;
}

function rectPath(x: number, y: number, w: number, h: number) {
  const p = new THREE.Path();
  p.moveTo(x, y);
  p.lineTo(x + w, y);
  p.lineTo(x + w, y + h);
  p.lineTo(x, y + h);
  p.lineTo(x, y);
  return p;
}

export type RoomOptions = {
  /** Photo of the street from the window (from the engine's capture), linear HDR. */
  view?: THREE.Texture | null;
  /** Arriving from the meadow (in front of the painting) or back from Hildesheim (at the desk), instead of at the door. */
  from?: 'door' | 'painting' | 'laptop';
};

export function roomPlace(opts: RoomOptions = {}): Place {
  const root = new THREE.Group();
  root.name = 'room';
  const r = rng(1718);
  const { hx, hz, h, t } = ROOM;

  // --- materials
  const pl = limewash();
  for (const tx of [pl.map, pl.normalMap, pl.roughnessMap]) tx.repeat.set(1 / 3, 1 / 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: pl.map, normalMap: pl.normalMap, roughnessMap: pl.roughnessMap, color: '#f1e6d2', roughness: 1 });
  wallMat.normalScale.set(0.35, 0.35);
  const tk = teakBoards();
  for (const tx of [tk.map, tk.normalMap, tk.roughnessMap]) tx.repeat.set(1 / 1.6, 1 / 2.4);
  const floorMat = new THREE.MeshStandardMaterial({ map: tk.map, normalMap: tk.normalMap, roughnessMap: tk.roughnessMap, envMapIntensity: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const fabricMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.85 });
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
  const potMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#d9e4ea', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false });
  const capMat = new THREE.MeshBasicMaterial({ color: '#2a1c13' });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffc27a', emissiveIntensity: 2.2, roughness: 0.6, side: THREE.DoubleSide });

  const b = new Builder()
    .material('wood', woodMat)
    .material('fabric', fabricMat)
    .material('metal', metalMat)
    .material('plant', plantMat)
    .material('pot', potMat)
    .material('lamp', lampMat);

  // --- floor and ceiling
  // a plane, not a slab: a slab's edges would catch the sun wherever a wall is cut away
  const floorGeo = new THREE.PlaneGeometry(2 * hx, 2 * hz).rotateX(-Math.PI / 2);
  const fuv = floorGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 2 * hx, fuv.getY(i) * 2 * hz);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  root.add(floor);

  const ceiling = new THREE.Group();
  ceiling.name = 'ceiling';
  const cb = new Builder().material('wall', wallMat).material('wood', woodMat);
  cb.put('wall', mbox(2 * (hx + t), 0.2, 2 * (hz + t)), 0, h + 0.1, 0, 0, '#ffffff');
  for (let i = -2; i <= 2; i++) cb.put('wood', mbox(0.18, 0.24, 2 * hz), i * 1.45, h - 0.12, 0, 0, '#5a3418');
  root.add(ceiling);

  // plaster beads in the corners hide the seams between the walls
  for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]])
    cb.put('wall', mbox(0.08, h, 0.08), x - Math.sign(x) * 0.02, h / 2, z - Math.sign(z) * 0.02, 0, '#ffffff');
  cb.build(ceiling, { castShadow: () => true });

  // --- walls: each its own group so the diorama view can cut away the ones facing the camera
  type Wall = { group: THREE.Group; outside: (c: THREE.Vector3) => boolean };
  const walls: Wall[] = [];
  const makeWall = (L: number, holes: THREE.Path[], pos: THREE.Vector3, ry: number, dress?: (wb: Builder) => void) => {
    const group = new THREE.Group();
    const wb = new Builder().material('cap', capMat).material('wall', wallMat).material('wood', woodMat).material('metal', metalMat).material('glass', glassMat);
    wb.put('wall', wallSlab(L, h, t, holes), 0, 0, 0, 0, '#ffffff');
    // teak skirting and a picture rail
    wb.put('wood', mbox(L, 0.16, 0.03), L / 2, 0.08, 0.015, 0, '#4b2a14');
    wb.put('wood', mbox(L, 0.05, 0.04), L / 2, 2.62, 0.02, 0, '#4b2a14');
    // a teak cornice where wall meets ceiling: covers the seam, where sunlight could leak through
    wb.put('wood', mbox(L, 0.12, 0.07), L / 2, h - 0.06, 0.035, 0, '#4b2a14');
    // a dark cap on the cut top, seen only from above when the ceiling is lifted away
    wb.put('cap', mbox(L, 0.02, t + 0.02), L / 2, h + 0.011, -t / 2, 0, '#ffffff');
    // and on its ends, which face the sun once the wall beside them is lifted away
    for (const x of [-0.011, L + 0.011]) wb.put('cap', mbox(0.02, h + 0.22, t + 0.02), x, (h - 0.2) / 2, -t / 2, 0, '#ffffff');
    dress?.(wb);
    wb.build(group, { castShadow: (k) => k !== 'glass' && k !== 'cap' });
    group.position.copy(pos);
    group.rotation.y = ry;
    root.add(group);
    return group;
  };
  // back wall (z = -hz), facing +z
  walls.push({ group: makeWall(2 * (hx + t), [], new THREE.Vector3(-hx - t, 0, -hz), 0), outside: (c) => c.z < -hz + 0.05 });
  // front wall (z = +hz), facing -z
  walls.push({ group: makeWall(2 * (hx + t), [], new THREE.Vector3(hx + t, 0, hz), Math.PI), outside: (c) => c.z > hz - 0.05 });
  // left wall (x = -hx) with the door, facing +x; its local x runs from z = +hz to -hz
  const doorX = hz - DOOR.z;
  const leftWall = makeWall(2 * hz, [rectPath(doorX - DOOR.w / 2, 0.015, DOOR.w, DOOR.h - 0.015)], new THREE.Vector3(-hx, 0, hz), Math.PI / 2, (wb) => {
    // door casing, the door leaf standing open against the wall
    for (const sx of [-1, 1]) wb.put('wood', mbox(0.1, DOOR.h + 0.05, 0.06), doorX + sx * (DOOR.w / 2 + 0.05), DOOR.h / 2, 0.03, 0, '#5a3418');
    wb.put('wood', mbox(DOOR.w + 0.3, 0.12, 0.06), doorX, DOOR.h + 0.06, 0.03, 0, '#5a3418');
    const leaf = mbox(DOOR.w - 0.04, DOOR.h - 0.04, 0.05);
    leaf.translate((DOOR.w - 0.04) / 2, 0, 0);
    wb.put('wood', leaf, doorX + DOOR.w / 2 - 0.02, DOOR.h / 2, 0.05, -1.9, '#6e3f1d');
  });
  walls.push({ group: leftWall, outside: (c) => c.x < -hx + 0.05 });
  // window wall (x = +hx), facing -x; its local x runs from z = -hz to +hz
  const winHoles = WINDOWS.map((zc) => archPath(zc + hz - WIN.w / 2, WIN.sill, WIN.w, WIN.h));
  const windowWall = makeWall(2 * hz, winHoles, new THREE.Vector3(hx, 0, -hz), -Math.PI / 2, (wb) => {
    for (const zc of WINDOWS) {
      const cx = zc + hz;
      // deep teak frame, a sill board, glazed leaves folded open into the room, a fanlight
      wb.put('wood', mbox(WIN.w + 0.24, 0.06, 0.34), cx, WIN.sill - 0.02, 0.06, 0, '#5a3418');
      const straight = WIN.h - WIN.w / 2;
      for (const sx of [-1, 1]) {
        wb.put('wood', mbox(0.08, straight, t + 0.02), cx + sx * (WIN.w / 2 - 0.04), WIN.sill + straight / 2, -t / 2, 0, '#5a3418');
        const leafW = WIN.w / 2 - 0.06;
        const leaf = new THREE.BoxGeometry(leafW, straight - 0.1, 0.04);
        leaf.translate((-sx * leafW) / 2, 0, 0);
        // folded right back against the reveal, so they never stand in the low sun's way
        wb.put('wood', leaf, cx + sx * (WIN.w / 2 + 0.02), WIN.sill + straight / 2, 0.04, sx * (Math.PI - 0.12), '#6e3f1d');
      }
      wb.put('wood', mbox(WIN.w, 0.06, 0.08), cx, WIN.sill + straight, -t / 2, 0, '#5a3418');
      wb.put('glass', new THREE.CircleGeometry(WIN.w / 2 - 0.04, 20, 0, Math.PI), cx, WIN.sill + straight, -t / 2, 0, '#ffffff');
      // the iron guard rail outside
      wb.put('metal', mbox(WIN.w, 0.03, 0.03), cx, WIN.sill + 0.9, -t - 0.08, 0, '#24201c');
      for (let k = 0; k <= 6; k++) wb.put('metal', mbox(0.02, 0.9, 0.02), cx - WIN.w / 2 + (k * WIN.w) / 6, WIN.sill + 0.45, -t - 0.08, 0, '#24201c');
    }
  });

  // the street beyond the windows: the photo taken from the window, projected back onto a big dome
  // around the room exactly as it was taken, so every glance out of a window finds the street,
  // looking down to the pavement included (a flat card left a black gap below its bottom edge)
  const view = opts.view ?? fallbackView();
  const VIEW = viewFrame();
  const viewMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uView: { value: view },
      uProj: { value: VIEW.viewProj },
      uSrgb: { value: opts.view ? 0 : 1 },
      uDark: { value: new THREE.Color('#15100c') },
    },
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uView; uniform mat4 uProj; uniform float uSrgb; uniform vec3 uDark; varying vec3 vW;
      void main(){
        vec4 c = uProj * vec4(vW, 1.0);
        vec2 uv = c.w > 0.0 ? c.xy / c.w * 0.5 + 0.5 : vec2(0.5, 1.0);
        // past the photo's edges, carry its edge on (sky above, street below) instead of going black
        vec3 col = texture2D(uView, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
        if (uSrgb > 0.5) col = pow(col, vec3(2.2));
        // only the window side looks out on the street; the stair side stays dim
        col = mix(uDark, col, smoothstep(${(ROOM.hx - 1).toFixed(2)}, ${(ROOM.hx + 0.5).toFixed(2)}, vW.x));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const surround = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), viewMat);
  surround.position.copy(VIEW.eye);
  surround.frustumCulled = false;
  surround.renderOrder = -1;
  surround.name = 'view';
  root.add(surround);
  walls.push({ group: windowWall, outside: (c) => c.x > hx - 0.05 });

  // --- the painting of the meadow, in a gilt frame, catching the low sun
  const paint = meadowPainting();
  const paintingMat = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.55, emissive: '#ffffff', emissiveMap: paint, emissiveIntensity: 0.12 });
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(PAINTING.w, PAINTING.h), paintingMat);
  painting.position.set(PAINTING.x, PAINTING.y, -hz + 0.07);
  painting.receiveShadow = true;
  root.add(painting);
  const fw = 0.09;
  for (const [w, hh, x, y] of [
    [PAINTING.w + 2 * fw, fw, 0, (PAINTING.h + fw) / 2],
    [PAINTING.w + 2 * fw, fw, 0, -(PAINTING.h + fw) / 2],
    [fw, PAINTING.h, (PAINTING.w + fw) / 2, 0],
    [fw, PAINTING.h, -(PAINTING.w + fw) / 2, 0],
  ] as const)
    b.put('metal', mbox(w, hh, 0.07), PAINTING.x + x, PAINTING.y + y, -hz + 0.045, 0, '#c9a052');

  // --- desk under the right window's light: teak top, drawers, chair, laptop, résumé, lamp, mug
  const dx = (DESK.x0 + DESK.x1) / 2;
  const dw = DESK.x1 - DESK.x0;
  const dz = -hz + DESK.d / 2 + 0.02;
  b.put('wood', mbox(dw, 0.05, DESK.d), dx, DESK.h - 0.025, dz, 0, '#7a4622');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.put('wood', mbox(0.05, DESK.h - 0.05, 0.05), dx + sx * (dw / 2 - 0.06), (DESK.h - 0.05) / 2, dz + sz * (DESK.d / 2 - 0.06), 0, '#5a3418');
  b.put('wood', mbox(0.5, 0.16, DESK.d - 0.1), DESK.x1 - 0.32, DESK.h - 0.13, dz, 0, '#6a3c1c');
  // chair, pulled out a little
  const chx = dx - 0.1;
  const chz = dz + 0.68;
  b.put('wood', mbox(0.46, 0.04, 0.44), chx, 0.46, chz, 0.12, '#6e3f1d');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.put('wood', mbox(0.035, 0.46, 0.035), chx + sx * 0.19, 0.23, chz + sz * 0.18, 0.12, '#5a3418');
  b.put('wood', mbox(0.44, 0.5, 0.03), chx + 0.03, 0.72, chz + 0.21, 0.12, '#6e3f1d', -0.12);
  // laptop: base and an open screen leaning back, screen glowing
  const lx = dx - 0.25;
  const lz = dz + 0.02;
  b.put('metal', mbox(0.34, 0.015, 0.24), lx, DESK.h + 0.008, lz, -0.12, '#8d9196');
  const lid = new THREE.Group();
  lid.position.set(lx, DESK.h + 0.015, lz - 0.12);
  lid.rotation.set(-0.3, -0.12, 0, 'YXZ');
  const lidBack = new THREE.Mesh(mbox(0.34, 0.23, 0.01), new THREE.MeshStandardMaterial({ color: '#8d9196', roughness: 0.35, metalness: 0.85 }));
  lidBack.position.set(0, 0.115, -0.006);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.195), new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: laptopScreen(), emissiveIntensity: 1.4, roughness: 0.2 }));
  screen.position.set(0, 0.118, 0.0);
  lid.add(lidBack, screen);
  // click the laptop to go to Hildesheim
  lid.userData.pick = 'laptop';
  lidBack.castShadow = true;
  root.add(lid);
  // the résumé: two sheets, page two half under page one; click the top one to read it
  const papers = new THREE.Group();
  papers.userData.pick = 'resume';
  const page = (tex: THREE.Texture, x: number, y: number, z: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    papers.add(m);
  };
  page(resumePage(2), dx + 0.31, DESK.h + 0.002, dz + 0.04, -0.12);
  page(resumePage(1), dx + 0.24, DESK.h + 0.004, dz + 0.1, 0.18);
  root.add(papers);
  // mug and a brass desk lamp with a glowing shade
  b.put('pot', new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), dx + 0.6, DESK.h + 0.05, dz - 0.1, 0, '#2f5d7c');
  b.put('metal', new THREE.CylinderGeometry(0.07, 0.08, 0.02, 14), DESK.x0 + 0.15, DESK.h + 0.01, dz - 0.18, 0, '#c9a052');
  b.put('metal', new THREE.CylinderGeometry(0.01, 0.01, 0.4, 6), DESK.x0 + 0.15, DESK.h + 0.2, dz - 0.18, 0, '#c9a052');
  b.put('lamp', new THREE.ConeGeometry(0.12, 0.14, 16, 1, true), DESK.x0 + 0.15, DESK.h + 0.42, dz - 0.18, 0, '#ffffff');
  // books on the desk
  for (let k = 0; k < 4; k++) b.put('fabric', mbox(0.22, 0.035, 0.16), DESK.x1 - 0.22, DESK.h + 0.02 + k * 0.036, dz - 0.15, (r() - 0.5) * 0.3, ['#7a2e2a', '#2b4a6a', '#3f5a32', '#c8a052'][k]);

  // --- couch along the left wall, Phyo lying on it, a cushion and a throw
  const cz0 = -1.95;
  const cz1 = 0.55;
  const cl = cz1 - cz0;
  const ccx = -hx + 0.48;
  b.put('fabric', mbox(0.86, 0.3, cl), ccx, 0.25, (cz0 + cz1) / 2, 0, '#3f5f55');
  b.put('fabric', mbox(0.22, 0.55, cl), -hx + 0.13, 0.62, (cz0 + cz1) / 2, 0, '#3a574e');
  for (const z of [cz0 + 0.1, cz1 - 0.1]) b.put('fabric', mbox(0.86, 0.6, 0.2), ccx, 0.4, z, 0, '#365048');
  for (const z of [cz0 + 0.1, cz1 - 0.1]) for (const x of [ccx - 0.35, ccx + 0.35]) b.put('wood', mbox(0.06, 0.1, 0.06), x, 0.05, z, 0, '#3a2414');
  b.put('fabric', mbox(0.4, 0.14, 0.32), ccx + 0.05, 0.47, cz1 - 0.38, 0.2, '#d9a441', 0, 0.3);
  b.put('fabric', mbox(0.7, 0.03, 0.9), ccx + 0.05, 0.42, cz0 + 0.75, 0.05, '#b5563b');
  const phyo = makeWalker({ shirt: '#33526e', legs: '#6a3f2e', pack: false });
  phyo.rotation.set(Math.PI / 2, 0, 0);
  phyo.position.set(ccx + 0.02, 0.55, cz0 + 0.42);
  phyo.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (m.geometry.type === 'PlaneGeometry') m.visible = false; // the walker's blob shadow
    m.castShadow = true;
  });
  root.add(phyo);

  // coffee table on a rug in front of the couch
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
  rug.position.set(-1.65, 0.006, -0.55);
  rug.receiveShadow = true;
  root.add(rug);
  b.put('wood', mbox(0.95, 0.05, 0.55), -2.05, 0.42, -0.65, 0, '#7a4622');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.put('wood', mbox(0.05, 0.4, 0.05), -2.05 + sx * 0.4, 0.2, -0.65 + sz * 0.2, 0, '#5a3418');
  b.put('pot', new THREE.CylinderGeometry(0.05, 0.04, 0.09, 12), -1.85, 0.49, -0.6, 0, '#e8e3d8');
  b.put('fabric', mbox(0.2, 0.03, 0.14), -2.25, 0.46, -0.7, 0.4, '#2b4a6a');

  // bookshelf in the back left corner
  const sx0 = -hx + 0.05;
  const shz = -hz + 0.18;
  b.put('wood', mbox(0.9, 0.03, 0.34), sx0 + 0.45, 0.015 + 2.08, shz, 0, '#5a3418');
  b.put('wood', mbox(0.9, 2.1, 0.02), sx0 + 0.45, 1.05, -hz + 0.02, 0, '#4b2a14');
  for (const x of [sx0 + 0.02, sx0 + 0.88]) b.put('wood', mbox(0.04, 2.1, 0.34), x, 1.05, shz, 0, '#5a3418');
  for (let row = 0; row < 5; row++) b.put('wood', mbox(0.84, 0.03, 0.32), sx0 + 0.45, 0.1 + row * 0.4, shz, 0, '#5a3418');
  for (let row = 0; row < 5; row++) {
    const y = 0.12 + row * 0.4;
    let x = sx0 + 0.07;
    while (x < sx0 + 0.82) {
      const bw = 0.03 + r() * 0.04;
      const bh = 0.22 + r() * 0.12;
      b.put('fabric', mbox(bw, bh, 0.22), x + bw / 2, y + bh / 2 + 0.02, -hz + 0.2, 0, `hsl(${Math.floor(r() * 360)},${25 + r() * 30}%,${25 + r() * 30}%)`);
      x += bw + 0.005;
      if (r() < 0.06) x += 0.12;
    }
  }

  // plants: a big leafy one by the left window, a small one on the sill of the right
  const plant = (x: number, z: number, s: number) => {
    b.put('pot', new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.4 * s, 14), x, 0.2 * s, z, 0, '#a2502c');
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI * 2;
      const lean = 0.3 + r() * 0.6;
      const len = (0.5 + r() * 0.5) * s;
      const leaf = new THREE.PlaneGeometry(0.22 * s, len);
      leaf.translate(0, len / 2, 0);
      b.put('plant', leaf, x, 0.38 * s, z, a, new THREE.Color('#3f7a34').multiplyScalar(0.7 + r() * 0.5), lean);
    }
  };
  plant(hx - 0.45, 0.45, 1.6);
  plant(hx - 0.35, -2.35, 1.0);

  // floor lamp by the couch
  b.put('metal', new THREE.CylinderGeometry(0.15, 0.17, 0.03, 16), -hx + 0.35, 0.015, 1.05, 0, '#2a2622');
  b.put('metal', new THREE.CylinderGeometry(0.014, 0.014, 1.55, 6), -hx + 0.35, 0.8, 1.05, 0, '#2a2622');
  b.put('lamp', new THREE.CylinderGeometry(0.17, 0.24, 0.28, 18, 1, true), -hx + 0.35, 1.62, 1.05, 0, '#ffffff');

  b.build(root, { castShadow: (k) => k !== 'lamp' });

  // ceiling fan, turning slowly (not a shadow caster: the sun's map is drawn once)
  const fan = new THREE.Group();
  fan.position.set(-0.4, h - 0.55, -0.2);
  const fanMat = new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 0.6 });
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6).translate(0, 0.3, 0), fanMat));
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 14), fanMat));
  const blades = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const bl = new THREE.Mesh(mbox(0.62, 0.012, 0.13).translate(0.4, 0, 0), new THREE.MeshStandardMaterial({ color: '#6e3f1d', roughness: 0.5 }));
    bl.rotation.y = (k / 4) * Math.PI * 2;
    bl.rotation.x = 0.12;
    blades.add(bl);
  }
  fan.add(blades);
  ceiling.add(fan);

  // warm lamp light by the couch and a soft fill, so shade under the furniture is never black
  const lampLight = new THREE.PointLight('#ffb978', 2.2, 7, 2);
  lampLight.position.set(-hx + 0.4, 1.55, 1.05);
  root.add(lampLight);
  const fill = new THREE.HemisphereLight('#ffe2c0', '#4a3020', 0.55);
  root.add(fill);

  // sunbeams as light in the air, not as sheets: a box filling the room, marched through per pixel,
  // adding a little warm haze wherever a point in the air can see the sun through a window
  const yA = WIN.sill + WIN.h - WIN.w / 2;
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    fog: false,
    uniforms: { uColor: { value: new THREE.Color('#ffc07a') }, uTime: { value: 0 }, uSun: { value: SUN.clone() } },
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTime; uniform vec3 uSun; varying vec3 vW;
      const float HX = ${hx.toFixed(3)}; const float H = ${h.toFixed(3)};
      const float Y0 = ${(WIN.sill + 0.05).toFixed(3)}; const float YA = ${yA.toFixed(3)}; const float R = ${(WIN.w / 2 - 0.05).toFixed(3)};
      float win(vec2 q, float zc){
        float dz = q.x - zc;
        float d = q.y < YA ? max(abs(dz) - R, Y0 - q.y) : length(vec2(dz, q.y - YA)) - R;
        return 1.0 - smoothstep(-0.08, 0.06, d);
      }
      float lit(vec3 p){
        if (p.y < 0.0 || p.y > H) return 0.0;
        float t = (HX - p.x) / uSun.x;
        if (t < 0.0) return 0.0;
        vec3 q = p + uSun * t;
        float w = ${WINDOWS.map((zc) => `win(q.zy, ${zc.toFixed(3)})`).join(' + ')};
        // the beam thins as it crosses the room, and moves a little with drifting dust
        return w * exp(-t * 0.35) * (0.8 + 0.2 * sin(p.y * 6.0 + p.z * 4.0 + uTime * 0.25));
      }
      void main(){
        vec3 ro = cameraPosition;
        vec3 rd = vW - ro;
        float L = length(rd);
        rd /= L;
        const int N = 28;
        float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        float sum = 0.0;
        for (int i = 0; i < N; i++) sum += lit(ro + rd * (L * (float(i) + j) / float(N)));
        float a = sum / float(N) * min(L, 7.0) * 0.045;
        gl_FragColor = vec4(uColor * a, 1.0);
      }
    `,
  });
  const shafts = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 - 0.04, h - 0.02, hz * 2 - 0.04), shaftMat);
  shafts.position.y = h / 2;
  shafts.renderOrder = 2;
  shafts.frustumCulled = false;
  root.add(shafts);

  // dust drifting in the light
  const nDust = 420;
  const dpos = new Float32Array(nDust * 3);
  for (let i = 0; i < nDust; i++) {
    const zc = WINDOWS[i % 2];
    const s = 0.3 + r() * 4.2;
    const p = new THREE.Vector3(hx - 0.05, WIN.sill + 0.2 + r() * (WIN.h - 0.6), zc + (r() - 0.5) * WIN.w * 0.9).addScaledVector(SUN, -s);
    dpos.set([p.x, p.y, p.z], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ color: '#ffe0b0', size: 0.012, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dustGeo, dustMat);
  root.add(dust);

  // --- walking: the floor, minus furniture
  const solid: [number, number, number, number][] = [
    [-hx, -hx + 0.95, cz0 - 0.05, cz1 + 0.05], // couch
    [-2.6, -1.5, -1.0, -0.3], // coffee table
    [-hx, -hx + 1.0, -hz, -hz + 0.45], // bookshelf
    [DESK.x0 - 0.1, DESK.x1 + 0.1, -hz, -hz + DESK.d + 0.1], // desk
    [chx - 0.3, chx + 0.3, chz - 0.3, chz + 0.3], // chair
    [hx - 0.8, hx, 0.05, 0.85], // big plant
    [hx - 0.65, hx, -hz, -2.0], // small plant
    [-hx, -hx + 0.7, 0.75, 1.35], // floor lamp
  ];
  const m = 0.28;
  const ground = (x: number, z: number) => {
    const inDoor = x < -hx + m && Math.abs(z - DOOR.z) < DOOR.w / 2 - 0.15 && x > -hx - 0.1;
    if (!inDoor && (x < -hx + m || x > hx - m || z < -hz + m || z > hz - m)) return null;
    for (const [x0, x1, z0, z1] of solid) if (x > x0 - 0.15 && x < x1 + 0.15 && z > z0 - 0.15 && z < z1 + 0.15) return null;
    return 0;
  };

  // arriving through the door, a step inside it, so the way back out is offered only once you turn to it
  const start: [number, number] = opts.from === 'painting' ? [PAINTING.x, -hz + 1.1] : opts.from === 'laptop' ? [dx - 0.1, chz + 0.55] : [-hx + 1.3, DOOR.z];
  const face = opts.from === 'painting' ? Math.PI : opts.from === 'laptop' ? 0 : -Math.PI / 2;
  return {
    id: 'room',
    root,
    shots: [
      { name: 'room', pos: [2.6, 1.6, 2.3], look: [-1.2, 1.2, -2.6], fov: 60 },
      { name: 'painting', pos: [0.6, 1.55, 0.6], look: [PAINTING.x, PAINTING.y - 0.1, -hz], fov: 55 },
      { name: 'desk', pos: [1.4, 1.5, 0.2], look: [dx, DESK.h, dz], fov: 55 },
    ],
    sunDir: SUN.clone(),
    sunColor: '#ffbf7a',
    sunIntensity: 11,
    shadow: { center: new THREE.Vector3(0, 1.5, 0), half: 7.5, far: 60, mapSize: 2048, bias: -0.0004, normalBias: 0.02 },
    background: new THREE.Color('#15100c'),
    exposure: 1.15,
    toneMapping: THREE.AgXToneMapping,
    probe: new THREE.Vector3(0, 1.5, 0),
    envIntensity: 1.1,
    ao: { radius: 0.35, intensity: 1 },
    bloom: { strength: 0.2, radius: 0.45, threshold: 0.9 },
    grade: { contrast: 1.08, saturation: 1.1, shadows: [0.01, -0.005, -0.015], highlights: [0.03, 0.012, -0.02], vignette: 0.45, grain: 0.035 },
    eye: 1.6,
    diorama: { start, distance: 8.6, pitch: 50, yaw: 0, tilt: 0.35, face },
    pickables: [papers, lid],
    ground,
    pois: [
      { id: 'door', x: -hx + 0.45, z: DOOR.z, r: 0.75 },
      { id: 'painting', x: PAINTING.x, z: -hz + 0.75, r: 1.1 },
      { id: 'desk', x: dx - 0.1, z: chz + 0.25, r: 0.85 },
    ],
    cutaway: (cam) => {
      ceiling.visible = !cam || cam.position.y < h - 0.02;
      // the haze is drawn from inside the room only
      shafts.visible = !!cam && cam.position.y < h - 0.02;
      // the street photo only works from inside the room
      surround.visible = !!cam && cam.position.y < h - 0.02;
      for (const w of walls) w.group.visible = !cam || !w.outside(cam.position);
    },
    update: (tt, dt) => {
      blades.rotation.y += dt * 1.1;
      shaftMat.uniforms.uTime.value = tt;
      // the painting breathes a little light, like a window
      paintingMat.emissiveIntensity = 0.12 + 0.05 * Math.sin(tt * 1.3);
      // dust rises and drifts slowly
      const pa = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < nDust; i++) {
        let y = pa.getY(i) + dt * 0.02 * (0.5 + ((i * 37) % 10) / 10);
        if (y > WIN.sill + WIN.h) y = WIN.sill;
        pa.setY(i, y);
        pa.setX(i, pa.getX(i) + Math.sin(tt * 0.4 + i) * dt * 0.01);
      }
      pa.needsUpdate = true;
    },
    dispose: () => {
      // the window photo belongs to whoever took it
      if (opts.view) viewMat.uniforms.uView.value = null;
    },
  };
}

/** A woven rug: rust field, indigo border, a pale lozenge in the middle. */
function rugTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 360;
  const g = c.getContext('2d')!;
  const r = rng(31);
  g.fillStyle = '#8a3b26';
  g.fillRect(0, 0, 512, 360);
  g.fillStyle = '#23324a';
  g.fillRect(0, 0, 512, 36);
  g.fillRect(0, 324, 512, 36);
  g.fillRect(0, 0, 36, 360);
  g.fillRect(476, 0, 36, 360);
  g.strokeStyle = '#d9b26a';
  g.lineWidth = 5;
  g.strokeRect(46, 46, 420, 268);
  g.fillStyle = '#e4cfa2';
  g.beginPath();
  g.moveTo(256, 90);
  g.lineTo(370, 180);
  g.lineTo(256, 270);
  g.lineTo(142, 180);
  g.closePath();
  g.fill();
  g.fillStyle = '#8a3b26';
  g.beginPath();
  g.moveTo(256, 130);
  g.lineTo(320, 180);
  g.lineTo(256, 230);
  g.lineTo(192, 180);
  g.closePath();
  g.fill();
  const img = g.getImageData(0, 0, 512, 360);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 26 + ((i / 4) % 2 ? 6 : -6);
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Where the window photo is taken from: just outside the middle of the window wall, looking across
 * and down into the street, wide enough that the dome around the room is covered from the windows.
 */
export const VIEW_SHOT = { fov: 90, aspect: 16 / 9, yaw: -0.25, pitch: -0.38 };

function viewFrame() {
  const eye = new THREE.Vector3(ROOM.hx + 0.3, 1.7, 0.55);
  const dir = new THREE.Vector3(Math.cos(VIEW_SHOT.yaw) * Math.cos(VIEW_SHOT.pitch), Math.sin(VIEW_SHOT.pitch), Math.sin(VIEW_SHOT.yaw) * Math.cos(VIEW_SHOT.pitch));
  const cam = new THREE.PerspectiveCamera(VIEW_SHOT.fov, VIEW_SHOT.aspect, 0.25, 6000);
  cam.position.copy(eye);
  cam.lookAt(eye.clone().add(dir));
  cam.updateMatrixWorld(true);
  const viewProj = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  return { eye, viewProj };
}
