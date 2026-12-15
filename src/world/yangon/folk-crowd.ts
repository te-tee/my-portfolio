/**
 * The street's crowd drawn with the realistic people from `folk.ts`: one instanced, posed body mesh
 * per body type, plus what people carry (parasols, shoulder bags, monks' bowls, a cup of tea).
 * Clicks land on invisible stand-ins, since a posed body isn't where its rest shape would be.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { folkMaterial, type Folk } from './folk';
import type { Person } from './people';

/** The layer the posed bodies are also on, for drawing their own normals in the ambient-occlusion pass. */
export const FOLK_LAYER = 7;

const ROBE = new THREE.Color('#7a1f14');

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

/** A cheap hash of a person, steady from frame to frame. */
const hash = (p: Person) => {
  const s = Math.sin(p.phase * 12.9898 + p.longyi.r * 78.233 + p.skin.g * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

type State = { t: number; clip: string; scale: number };

export function makeFolkCrowd(F: Folk, capacity: number) {
  const group = new THREE.Group();
  group.name = 'crowd';
  const N = capacity;
  const people: Person[] = [];
  const std = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });

  // --- the bodies: men and women (or one body for everyone)
  const kinds = [false, true].map((female) => {
    const body = F.bodies.find((b) => b.female === female) ?? F.bodies[0];
    const geo = body.geo.clone();
    const row = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    const pal = [0, 1, 2].map(() => new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4));
    for (const a of [row, ...pal]) a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aRow', row);
    pal.forEach((a, i) => geo.setAttribute(`aPal${i}`, a));
    const mesh = new THREE.InstancedMesh(geo, folkMaterial(new THREE.MeshStandardMaterial({ roughness: 0.72 }), body), N);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.layers.enable(FOLK_LAYER);
    // the ambient-occlusion pass draws these with their own posed normals
    mesh.userData.aoMaterial = folkMaterial(new THREE.MeshNormalMaterial(), body, false);
    group.add(mesh);
    return { mesh, row, pal, n: 0, body };
  });

  // only the people in view are posed and drawn
  const frustum = new THREE.Frustum();
  const viewProj = new THREE.Matrix4();
  const ball = new THREE.Sphere();

  // --- what people carry, and their soft shadows
  type Part = { mesh: THREE.InstancedMesh; n: number };
  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, pick?: string): Part => {
    const mesh = new THREE.InstancedMesh(geo, mat, N);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color());
    if (pick) mesh.userData.pick = pick;
    group.add(mesh);
    return { mesh, n: 0 };
  };
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const P = {
    parasol: part(
      mergeGeometries([new THREE.ConeGeometry(0.52, 0.26, 14, 1, true).translate(0, 0.82, 0), new THREE.CylinderGeometry(0.009, 0.009, 0.95, 5).translate(0, 0.4, 0)])!,
      std({ roughness: 0.8, side: THREE.DoubleSide }),
    ),
    bag: part(new THREE.BoxGeometry(0.22, 0.26, 0.06), std({ roughness: 0.9 })),
    bowl: part(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), std({ color: '#151210', roughness: 0.3, metalness: 0.1 }), 'info:monks'),
    cup: part(new THREE.CylinderGeometry(0.032, 0.026, 0.065, 10), std({ color: '#f5f2ec', roughness: 0.3 }), 'info:tea'),
    blob: part(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false })),
    // stand-ins for clicks
    body: part(new THREE.CapsuleGeometry(0.22, 0.9, 2, 8).translate(0, 0.72, 0), hidden, 'info:longyi'),
    monk: part(new THREE.CapsuleGeometry(0.22, 0.9, 2, 8).translate(0, 0.72, 0), hidden, 'info:monks'),
    face: part(new THREE.SphereGeometry(0.14, 8, 6), hidden, 'info:thanaka'),
  };
  P.blob.mesh.renderOrder = 1;
  P.blob.mesh.receiveShadow = false;

  const state = new WeakMap<Person, State>();
  const M = new THREE.Matrix4();
  const L = new THREE.Matrix4();
  const H = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Color();
  const white = new THREE.Color('#ffffff');
  let last = -1;

  const put = (p: Part, m: THREE.Matrix4, color = white) => {
    if (p.n >= N) return;
    p.mesh.setMatrixAt(p.n, m);
    p.mesh.setColorAt(p.n, color);
    p.n++;
  };
  /** A point of a baked bone, in the street, for a person placed by M. */
  const boneAt = (arr: Float32Array, row: number, out: THREE.Vector3) => out.set(arr[row * 16 + 12], arr[row * 16 + 13], arr[row * 16 + 14]);

  function clipFor(h: Person, k: number) {
    if (h.pose === 'walk') return h.monk ? 'Walk_Formal_Loop' : 'Walk_Loop';
    if (h.pose === 'sit') return k < 0.45 ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop';
    if (h.pose === 'ride') return 'Driving_Loop';
    return k < 0.35 ? 'Idle_Talking_Loop' : 'Idle_Loop';
  }

  /** Pose and draw everyone; with a camera, only those it can see. */
  function draw(t: number, cam?: THREE.Camera) {
    const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last));
    last = t;
    for (const k of kinds) k.n = 0;
    for (const p of Object.values(P)) p.n = 0;
    if (cam) frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const h of people) {
      if (h.hidden) continue;
      const k = hash(h);
      let st = state.get(h);
      if (!st) {
        // Burmese heights: most men 1.62 to 1.74 m, most women 1.5 to 1.62 m
        const tall = h.female ? 1.5 + k * 0.12 : 1.62 + ((k * 7.3) % 1) * 0.12;
        st = { t: k * 10, clip: '', scale: tall / kinds[h.female ? 1 : 0].body.height };
        state.set(h, st);
      }
      const name = clipFor(h, k);
      const clip = F.clips[name] ?? F.clips.Idle_Loop;
      if (st.clip !== name) st.clip = name;
      // walking cadence follows speed; shorter people take quicker steps
      const kind = kinds[h.female ? 1 : 0];
      const hold = kind.body.hold;
      const rate = h.pose === 'walk' ? h.speed / (kind.body.walkSpeed * st.scale) : 1;
      st.t += dt * rate;
      // a little room, since the camera may have moved since it was read
      if (cam && !frustum.intersectsSphere(ball.set(v.set(h.x, h.y + 0.9, h.z), 1.6))) continue;
      const f = Math.floor(((st.t / clip.dur) % 1) * clip.frames);
      const row = clip.row + f;
      const sc = st.scale;
      // where the body stands: the stool or saddle under the hips for those sitting or riding
      let ox = 0;
      let oz = 0;
      let oy = 0;
      if (h.pose === 'sit' || h.pose === 'ride') {
        boneAt(hold.pelvis, row, v);
        ox = -v.x * sc;
        oz = -v.z * sc + (h.pose === 'sit' ? 0.04 : -0.08);
        oy = h.pose === 'sit' ? 0.05 : 0.92 - v.y * sc;
      }
      q.setFromAxisAngle(UP, h.yaw);
      v.set(ox, 0, oz).applyQuaternion(q);
      M.compose(v.set(h.x + v.x, h.y + oy, h.z + v.z), q, s.set(sc, sc, sc));
      const i = kind.n++;
      kind.mesh.setMatrixAt(i, M);
      kind.row.setX(i, row);
      const robe = h.monk;
      kind.pal[0].setXYZW(i, h.skin.r, h.skin.g, h.skin.b, h.thanaka ? 1 : 0);
      const shirt = robe ? ROBE : h.shirt;
      kind.pal[1].setXYZW(i, shirt.r, shirt.g, shirt.b, robe || h.sleeves ? 1 : 0);
      const lg = robe ? ROBE : h.longyi;
      kind.pal[2].setXYZW(i, lg.r, lg.g, lg.b, robe ? 2 : (k * 13.7) % 1 < (h.female ? 0.35 : 0.65) ? 0 : 1);

      // what they carry
      if (h.parasol && h.pose === 'walk') {
        boneAt(hold.handR, row, v);
        // held up and steady, a little ahead of the swing of the hand
        L.makeTranslation(v.x * 0.6 + 0.04, v.y + 0.2, v.z * 0.25 - 0.08);
        put(P.parasol, H.multiplyMatrices(M, L), tmp.copy(h.longyi).lerp(white, 0.35));
      }
      if (h.bag && h.pose === 'walk') {
        boneAt(hold.pelvis, row, v);
        L.makeTranslation(-0.19, v.y - 0.02, v.z + 0.02);
        put(P.bag, H.multiplyMatrices(M, L), tmp.copy(h.longyi).offsetHSL(0.3, 0, 0.1));
      }
      if (robe) {
        // the alms bowl, carried in both hands in front
        boneAt(hold.handR, row, v);
        const hx = v.x;
        const hy = v.y;
        const hz = v.z;
        boneAt(hold.handL, row, v);
        L.makeTranslation((hx + v.x) / 2, Math.max(0.95, (hy + v.y) / 2 + 0.06), Math.min(-0.2, (hz + v.z) / 2 - 0.12));
        put(P.bowl, H.multiplyMatrices(M, L));
      }
      if (h.pose === 'sit' && h.drinks && name === 'Sitting_Idle_Loop') {
        boneAt(hold.handR, row, v);
        L.makeTranslation(v.x, v.y + 0.04, v.z - 0.03);
        put(P.cup, H.multiplyMatrices(M, L));
      }
      // stand-ins for clicks, a soft shadow
      L.makeScale(1, h.pose === 'sit' ? 0.62 : h.pose === 'ride' ? 0.7 : 1, 1);
      put(robe ? P.monk : P.body, H.multiplyMatrices(M, L));
      if (h.thanaka) {
        boneAt(hold.head, row, v);
        L.makeTranslation(v.x, v.y + 0.08, v.z - 0.04);
        put(P.face, H.multiplyMatrices(M, L));
      }
      if (h.pose !== 'ride') {
        M.compose(v.set(h.x, h.y + 0.012, h.z), q.identity(), s.set(1, 1, 1));
        put(P.blob, M);
      }
    }
    for (const k of kinds) {
      k.mesh.count = k.n;
      k.mesh.instanceMatrix.needsUpdate = true;
      k.row.needsUpdate = true;
      for (const a of k.pal) a.needsUpdate = true;
    }
    for (const p of Object.values(P)) {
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
    pickables: [P.body.mesh, P.monk.mesh, P.face.mesh, P.bowl.mesh, P.cup.mesh],
    dispose() {
      for (const k of kinds) k.mesh.geometry.dispose();
    },
  };
}
