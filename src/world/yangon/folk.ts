/**
 * Realistic people for the street. A small glTF pack holds a man and a woman (each a skinned body
 * with eyes, brows and two hairstyles, on its own skeleton), one texture atlas with their skin and
 * hair, and a handful of motion-captured clips on a bare skeleton (walking, standing, talking,
 * sitting, riding).
 *
 * At load the clips are put on each body's skeleton and baked into a texture of bone matrices, thirty
 * rows a second. Every person on the street is then one instance of one body mesh, and the vertex
 * shader poses it by reading its row from that texture. So a hundred and forty people cost two draw
 * calls and no per-person skeletons.
 *
 * Their clothes are made here, on the body itself: a shirt or blouse coloured onto the torso and arms,
 * a longyi as a skinned tube from waist to ankle that follows both legs, and sandals. Skin keeps the
 * painted detail of the atlas (lips, eyes, knuckles) recoloured to each person's own tone, with
 * thanaka on the cheeks for some. Colours, sleeves and hairstyle come per person from instance
 * attributes.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** Baked frames per second. */
const FPS = 30;

export const REGION = { skin: 0, hair: 1, shirt: 2, forearm: 3, longyi: 4, sandal: 5, eye: 7, brow: 8 } as const;

export type FolkClip = { row: number; frames: number; dur: number };
export type FolkHold = Record<'handR' | 'handL' | 'pelvis' | 'head', Float32Array>;
export type FolkBody = {
  geo: THREE.BufferGeometry;
  female: boolean;
  /** Standing height, m (top of the head, without hair). */
  height: number;
  /** Bone matrices, one row per baked frame. */
  tex: THREE.DataTexture;
  /** World matrices (body space, facing -z, feet at y=0) of a few bones for every baked row. */
  hold: FolkHold;
  /** Walking speed of the walk clip on this body, m/s. */
  walkSpeed: number;
  /** Skin and hair atlas, and the mean colour of its skin and brightness of its hair. */
  map: THREE.Texture | null;
  skinMean: THREE.Color;
  hairMean: number;
};
export type Folk = {
  clips: Record<string, FolkClip>;
  bodies: FolkBody[];
};

let pending: Promise<Folk | null> | null = null;
let loaded: Folk | null = null;

/** The baked people, once `loadFolk` has finished (null before, or if the pack failed to load). */
export function folk() {
  return loaded;
}

/** Load and bake the people pack. Safe to call more than once; resolves to null on failure. */
export function loadFolk(url: string): Promise<Folk | null> {
  pending ??= new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(url)
    .then((g) => (loaded = bake(g)))
    .catch((e) => {
      console.warn('people pack', e);
      return null;
    });
  return pending;
}

const RY = new THREE.Matrix4().makeRotationY(Math.PI);
const RYI = RY.clone().invert();
/** How much lower than a chair the stools are, in the clips' own size. */
const SIT_DROP = 0.17;

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _t = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _wq = new THREE.Quaternion();

/** Turn a bone by a rotation given in world space. */
function turn(bone: THREE.Object3D, r: THREE.Quaternion) {
  bone.parent!.getWorldQuaternion(_pq);
  bone.getWorldQuaternion(_wq);
  bone.quaternion.copy(_pq.invert().multiply(r).multiply(_wq));
  bone.updateMatrixWorld(true);
}

/** Lower the hips by `drop` and bend each leg so its foot stays planted (two-bone IK). */
function sitLower(bones: THREE.Bone[], find: (n: string) => number, drop: number) {
  const pelvis = bones[find('pelvis')];
  const legs = (['l', 'r'] as const).map((s) => [bones[find(`thigh_${s}`)], bones[find(`calf_${s}`)], bones[find(`foot_${s}`)]] as const);
  const feet = legs.map(([, , foot]) => foot.getWorldPosition(new THREE.Vector3()));
  // move the hips down in world space
  const down = new THREE.Vector3(0, -drop, 0);
  const inv = new THREE.Matrix4().copy(pelvis.parent!.matrixWorld).invert();
  const p0 = pelvis.getWorldPosition(new THREE.Vector3());
  pelvis.position.copy(p0.add(down).applyMatrix4(inv));
  pelvis.updateMatrixWorld(true);
  legs.forEach(([thigh, calf, foot], i) => {
    const T = feet[i];
    thigh.getWorldPosition(_a);
    calf.getWorldPosition(_b);
    foot.getWorldPosition(_c);
    const la = _a.distanceTo(_b);
    const lb = _b.distanceTo(_c);
    const lc = Math.min(_a.distanceTo(T), la + lb - 1e-4);
    // bend the knee to the angle that spans the hip-to-foot distance
    const cur = _t.subVectors(_a, _b).angleTo(new THREE.Vector3().subVectors(_c, _b));
    const want = Math.acos(THREE.MathUtils.clamp((la * la + lb * lb - lc * lc) / (2 * la * lb), -1, 1));
    const axis = new THREE.Vector3().subVectors(_a, _b).cross(new THREE.Vector3().subVectors(_c, _b)).normalize();
    if (axis.lengthSq() > 0.5) {
      turn(calf, _q.setFromAxisAngle(axis, want - cur));
      // swing the thigh so the foot lands back on its spot
      foot.getWorldPosition(_c);
      turn(thigh, _q.setFromUnitVectors(_t.subVectors(_c, _a).normalize(), new THREE.Vector3().subVectors(T, _a).normalize()));
    }
  });
}


const FINGER = /^(index|middle|pinky|ring|thumb)_|leaf/;
type Part = { role: string; pos: number[]; nrm: number[]; uv: number[]; bi: number[]; bw: number[]; idx: number[] };

function bake(g: GLTF): Folk {
  g.scene.updateMatrixWorld(true);
  // the clips drive a bare skeleton: the nodes their tracks name
  const src = new Map<string, THREE.Object3D>();
  const targets = new Set(g.animations.flatMap((a) => a.tracks.map((t) => THREE.PropertyBinding.parseTrackName(t.name).nodeName)));
  g.scene.traverse((o) => {
    if (targets.has(o.name) && !src.has(o.name)) src.set(o.name, o);
  });
  const base = (n: string) => {
    const m = /^[A-Za-z]+_(.+)$/.exec(n);
    return m && src.has(m[1]) ? m[1] : n;
  };
  const srcRest = new Map([...src].map(([n, o]) => [n, o.position.clone()]));

  // --- the bodies: the skinned meshes under one node are one body
  const groups = new Map<THREE.Object3D, THREE.SkinnedMesh[]>();
  g.scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    const key = m.parent ?? g.scene;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  });
  if (!groups.size) throw new Error('no skinned body');

  // --- the clips' rows, the same for every body
  const clips: Folk['clips'] = {};
  let H = 0;
  for (const a of g.animations) {
    const frames = Math.max(2, Math.round(a.duration * FPS));
    clips[a.name] = { row: H, frames, dur: a.duration };
    H += frames;
  }

  type Rig = {
    bones: THREE.Bone[];
    find: (n: string) => number;
    from: (THREE.Object3D | undefined)[];
    restInv: THREE.Matrix4[];
    hipScale: number;
    data: Float32Array;
    hold: FolkHold;
    holdBones: Record<keyof FolkHold, number>;
  };
  const rigs: Rig[] = [];
  const bodies: FolkBody[] = [];
  const parts = new Map<Rig, Part[]>();
  for (const [group, meshes] of groups) {
    const bones = meshes[0].skeleton.bones;
    const index = new Map(bones.map((b, i) => [base(b.name), i]));
    const find = (n: string) => {
      const i = index.get(n);
      if (i === undefined) throw new Error(`no bone ${n}`);
      return i;
    };
    const B = bones.length;
    const hipsSrc = srcRest.get('pelvis');
    const hips = bones[find('pelvis')].position;
    const rig: Rig = {
      bones,
      find,
      from: bones.map((b) => (FINGER.test(base(b.name)) ? undefined : src.get(base(b.name)))),
      restInv: bones.map((b) => b.matrixWorld.clone().invert()),
      hipScale: hipsSrc && hipsSrc.length() > 0 ? hips.length() / hipsSrc.length() : 1,
      data: new Float32Array(B * 4 * H * 4),
      hold: { handR: new Float32Array(H * 16), handL: new Float32Array(H * 16), pelvis: new Float32Array(H * 16), head: new Float32Array(H * 16) },
      holdBones: { handR: find('hand_r'), handL: find('hand_l'), pelvis: find('pelvis'), head: find('Head') },
    };
    rigs.push(rig);
    // every part as it stands in its rest pose, turned to face -z
    const boneIdx = new Map(bones.map((b, i) => [b, i]));
    const list: Part[] = [];
    for (const m of meshes) {
      const geo = m.geometry;
      const P = geo.attributes.position;
      const N = geo.attributes.normal;
      const UV = geo.attributes.uv;
      const SI = geo.attributes.skinIndex;
      const SW = geo.attributes.skinWeight;
      const K = m.skeleton.bones.map((bn, j) => new THREE.Matrix4().multiplyMatrices(RY, bn.matrixWorld).multiply(m.skeleton.boneInverses[j]).multiply(m.bindMatrix));
      const remap = m.skeleton.bones.map((bn) => boneIdx.get(bn) ?? 0);
      const p: Part = { role: m.name.replace(/^[A-Za-z]_/, '').replace(/_\d+$/, ''), pos: [], nrm: [], uv: [], bi: [], bw: [], idx: [] };
      const v = new THREE.Vector3();
      const acc = new THREE.Vector3();
      const nacc = new THREE.Vector3();
      const tmp = new THREE.Vector3();
      const nm = new THREE.Matrix3();
      for (let i = 0; i < P.count; i++) {
        const w = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)];
        const sum = w.reduce((s, x) => s + x, 0) || 1;
        const js = [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)];
        acc.set(0, 0, 0);
        nacc.set(0, 0, 0);
        v.fromBufferAttribute(P, i);
        tmp.fromBufferAttribute(N, i);
        for (let k = 0; k < 4; k++) {
          if (!w[k]) continue;
          acc.addScaledVector(v.clone().applyMatrix4(K[js[k]]), w[k] / sum);
          nacc.addScaledVector(tmp.clone().applyMatrix3(nm.getNormalMatrix(K[js[k]])), w[k]);
        }
        nacc.normalize();
        p.pos.push(acc.x, acc.y, acc.z);
        p.nrm.push(nacc.x, nacc.y, nacc.z);
        p.uv.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0);
        for (let k = 0; k < 4; k++) p.bi.push(remap[js[k]]);
        for (let k = 0; k < 4; k++) p.bw.push(w[k] / sum);
      }
      const I = geo.index;
      if (I) for (let i = 0; i < I.count; i++) p.idx.push(I.getX(i));
      else for (let i = 0; i < P.count; i++) p.idx.push(i);
      list.push(p);
    }
    parts.set(rig, list);
    const ud = group.userData as { female?: boolean; skinMean?: number[]; hairMean?: number };
    const mat = meshes[0].material as THREE.MeshStandardMaterial;
    const female = ud.female ?? /(^|_|\b)(F|Female|Woman)(_|\b|\d)/i.test(group.name);
    const sm = ud.skinMean ?? [0.66, 0.46, 0.32];
    bodies.push({
      geo: new THREE.BufferGeometry(),
      female,
      height: 0,
      tex: new THREE.DataTexture(rig.data, B * 4, H, THREE.RGBAFormat, THREE.FloatType),
      hold: rig.hold,
      walkSpeed: ((g.parser.json.extras?.walkSpeed as number | undefined) ?? 0.97) * rig.hipScale,
      map: mat.map ?? null,
      skinMean: new THREE.Color().setRGB(sm[0], sm[1], sm[2], THREE.SRGBColorSpace),
      hairMean: ud.hairMean ?? 0.55,
    });
  }

  // --- the clips, put on every body and baked
  const mixer = new THREE.AnimationMixer(g.scene);
  const M = new THREE.Matrix4();
  for (const a of g.animations) {
    const c = clips[a.name];
    const act = mixer.clipAction(a);
    act.play();
    for (let f = 0; f < c.frames; f++) {
      mixer.setTime((f / c.frames) * a.duration);
      const row = c.row + f;
      for (const rig of rigs) {
        const { bones } = rig;
        bones.forEach((bn, i) => {
          const s = rig.from[i];
          if (!s) return;
          bn.quaternion.copy(s.quaternion);
          // the hips move as the clip has them, in this body's size
          if (s.name === 'pelvis' || s.name === 'root') bn.position.copy(s.position).multiplyScalar(rig.hipScale);
        });
        (bones[0].parent ?? bones[0]).updateMatrixWorld(true);
        // Yangon's tea-shop stools are tiny: sit lower, knees up, feet where they were
        if (/^Sitting/.test(a.name)) sitLower(bones, rig.find, SIT_DROP * rig.hipScale);
        for (let b = 0; b < bones.length; b++) {
          // body space: the glTF scene turned to face -z
          M.multiplyMatrices(RY, bones[b].matrixWorld).multiply(rig.restInv[b]).multiply(RYI);
          M.toArray(rig.data, (row * bones.length + b) * 16);
        }
        for (const k of Object.keys(rig.holdBones) as (keyof FolkHold)[]) {
          M.multiplyMatrices(RY, bones[rig.holdBones[k]].matrixWorld).toArray(rig.hold[k], row * 16);
        }
      }
    }
    act.stop();
    mixer.uncacheAction(a);
  }

  // --- dressed in the rest pose the parts were read in
  rigs.forEach((rig, i) => {
    const b = bodies[i];
    b.tex.needsUpdate = true;
    const list = parts.get(rig)!;
    const body = list.find((p) => p.role === 'Body') ?? list[0];
    for (let k = 1; k < body.pos.length; k += 3) b.height = Math.max(b.height, body.pos[k]);
    const bone = (n: string) => {
      try {
        return rig.find(n);
      } catch {
        return undefined;
      }
    };
    // where a joint is in the rest pose, in body space
    const joint = (n: string) => {
      const j = bone(n);
      return j === undefined ? undefined : new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(RY, rig.restInv[j].clone().invert()));
    };
    tailor(body, bone, joint, b.female);
    b.geo = dress(list, bone, joint, b.female);
  });
  return { clips, bodies };
}

/**
 * Fit the body for everyday clothes: the pack's bodies are athletes, so slim the arms and chest
 * towards their bones a little, and smooth the shirt so it hangs as cloth rather than painted muscle.
 */
function tailor(p: Part, bone: (n: string) => number | undefined, joint: (n: string) => THREE.Vector3 | undefined, female: boolean) {
  const n = p.pos.length / 3;
  const ids = (names: string[]) => new Set(names.map(bone).filter((i): i is number => i !== undefined));
  const sides = ['l', 'r'];
  const arm = sides.map((s) => ({
    set: ids([`upperarm_${s}`, `lowerarm_${s}`]),
    segs: [
      [joint(`upperarm_${s}`), joint(`lowerarm_${s}`)],
      [joint(`lowerarm_${s}`), joint(`hand_${s}`)],
    ].filter((x): x is [THREE.Vector3, THREE.Vector3] => !!x[0] && !!x[1]),
  }));
  const torso = ids(['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r']);
  const spine = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01'].map(joint).filter((x): x is THREE.Vector3 => !!x);
  const armK = female ? 0.94 : 0.84;
  const [tx, tz] = female ? [0.97, 0.97] : [0.9, 0.88];
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const seg = new THREE.Line3();
  const weightIn = (i: number, set: Set<number>) => {
    let w = 0;
    for (let k = 0; k < 4; k++) if (set.has(p.bi[i * 4 + k])) w += p.bw[i * 4 + k];
    return w;
  };
  for (let i = 0; i < n; i++) {
    v.fromArray(p.pos, i * 3);
    for (const a of arm) {
      const w = weightIn(i, a.set);
      if (w <= 0 || !a.segs.length) continue;
      // the nearest point on the arm's bones
      let best = Infinity;
      const near = new THREE.Vector3();
      for (const [s0, s1] of a.segs) {
        seg.set(s0, s1).closestPointToPoint(v, true, c);
        const d = c.distanceToSquared(v);
        if (d < best) {
          best = d;
          near.copy(c);
        }
      }
      v.sub(near).multiplyScalar(1 - w * (1 - armK)).add(near);
    }
    const wt = weightIn(i, torso);
    if (wt > 0 && spine.length > 1) {
      // the spine's line at this height
      let k = 0;
      while (k < spine.length - 2 && spine[k + 1].y < v.y) k++;
      const f = THREE.MathUtils.clamp((v.y - spine[k].y) / (spine[k + 1].y - spine[k].y || 1), 0, 1);
      c.lerpVectors(spine[k], spine[k + 1], f);
      v.x = c.x + (v.x - c.x) * (1 - wt * (1 - tx));
      v.z = c.z + (v.z - c.z) * (1 - wt * (1 - tz));
    }
    v.toArray(p.pos, i * 3);
  }

  // --- the shirt: weld the mesh's seams, smooth the cloth, then fresh normals for it
  const key = (i: number) => `${Math.round(p.pos[i * 3] * 2e3)},${Math.round(p.pos[i * 3 + 1] * 2e3)},${Math.round(p.pos[i * 3 + 2] * 2e3)}`;
  const canon = new Map<string, number>();
  const id = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = key(i);
    if (!canon.has(k)) canon.set(k, canon.size);
    id[i] = canon.get(k)!;
  }
  const C = canon.size;
  const cloth = new Uint8Array(C);
  const hipY = joint('pelvis')?.y ?? 0.9;
  const neckY = joint('neck_01')?.y ?? 1.45;
  const shirtBones = ids(['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'pelvis']);
  for (let i = 0; i < n; i++) {
    const y = p.pos[i * 3 + 1];
    if (weightIn(i, shirtBones) > 0.5 && y > hipY - 0.05 && y < neckY) cloth[id[i]] = 1;
  }
  const P = new Float32Array(C * 3);
  for (let i = 0; i < n; i++) P.set(p.pos.slice(i * 3, i * 3 + 3), id[i] * 3);
  const nb: Set<number>[] = Array.from({ length: C }, () => new Set());
  for (let t = 0; t < p.idx.length; t += 3) {
    const a = id[p.idx[t]];
    const b = id[p.idx[t + 1]];
    const d = id[p.idx[t + 2]];
    nb[a].add(b).add(d);
    nb[b].add(a).add(d);
    nb[d].add(a).add(b);
  }
  // the edge of the cloth stays where it is, so it meets the skin
  const free = cloth.map((x, i) => (x && [...nb[i]].every((j) => cloth[j]) ? 1 : 0));
  const Q = new Float32Array(C * 3);
  for (let it = 0; it < (female ? 5 : 8); it++) {
    Q.set(P);
    for (let i = 0; i < C; i++) {
      if (!free[i] || !nb[i].size) continue;
      let x = 0, y = 0, z = 0;
      for (const j of nb[i]) {
        x += Q[j * 3];
        y += Q[j * 3 + 1];
        z += Q[j * 3 + 2];
      }
      const m = nb[i].size;
      P[i * 3] += (x / m - Q[i * 3]) * 0.6;
      P[i * 3 + 1] += (y / m - Q[i * 3 + 1]) * 0.6;
      P[i * 3 + 2] += (z / m - Q[i * 3 + 2]) * 0.6;
    }
  }
  // normals of the smoothed cloth, shared across seams
  const Nn = new Float32Array(C * 3);
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fa = new THREE.Vector3();
  for (let t = 0; t < p.idx.length; t += 3) {
    const [a, b, d] = [id[p.idx[t]], id[p.idx[t + 1]], id[p.idx[t + 2]]];
    if (!cloth[a] && !cloth[b] && !cloth[d]) continue;
    fa.fromArray(P, a * 3);
    e1.fromArray(P, b * 3).sub(fa);
    e2.fromArray(P, d * 3).sub(fa);
    e1.cross(e2);
    for (const j of [a, b, d]) {
      Nn[j * 3] += e1.x;
      Nn[j * 3 + 1] += e1.y;
      Nn[j * 3 + 2] += e1.z;
    }
  }
  for (let i = 0; i < n; i++) {
    const j = id[i];
    if (!cloth[j]) continue;
    fa.fromArray(Nn, j * 3).normalize();
    // keep the mesh's own winding: face the way its normal did
    if (fa.dot(v.fromArray(p.nrm, i * 3)) < 0) fa.negate();
    p.nrm[i * 3] = fa.x;
    p.nrm[i * 3 + 1] = fa.y;
    p.nrm[i * 3 + 2] = fa.z;
    const lift = free[j] ? 0.004 : 0;
    p.pos[i * 3] = P[j * 3] + fa.x * lift;
    p.pos[i * 3 + 1] = P[j * 3 + 1] + fa.y * lift;
    p.pos[i * 3 + 2] = P[j * 3 + 2] + fa.z * lift;
  }
}

/**
 * Dress a body: label every vertex with what covers it (skin, shirt, longyi...), tag the hairstyles,
 * and add a longyi tube skinned to the same bones.
 */
function dress(list: Part[], bone: (n: string) => number | undefined, joint: (n: string) => THREE.Vector3 | undefined, female = false) {
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const bi: number[] = [];
  const bw: number[] = [];
  const idx: number[] = [];
  const region: number[] = [];
  const extra: number[] = [];
  // where the shirt ends, as a distance that the shader cuts at zero: short sleeves, long sleeves
  const cut: number[] = [];
  const names = new Map<number, string>();
  for (const k of ['Head', 'neck_01', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']) {
    const i = bone(k);
    if (i !== undefined) names.set(i, k);
  }
  const body = list.find((p) => p.role === 'Body') ?? list[0];
  const main = (p: Part, v: number) => {
    let best = 0;
    for (let k = 1; k < 4; k++) if (p.bw[v * 4 + k] > p.bw[v * 4 + best]) best = k;
    return names.get(p.bi[v * 4 + best]) ?? '';
  };
  const n = body.pos.length / 3;
  const v = new THREE.Vector3();
  // the head's middle and size, for thanaka; the hips, legs and ankles, for the longyi
  const head = new THREE.Box3();
  let hipY = 0;
  let footTop = 0;
  for (let i = 0; i < n; i++) {
    v.fromArray(body.pos, i * 3);
    const m = main(body, i);
    if (m === 'Head') head.expandByPoint(v);
    if (m === 'thigh_l' || m === 'thigh_r') hipY = Math.max(hipY, v.y);
    if (/^(foot|ball)/.test(m)) footTop = Math.max(footTop, v.y);
  }
  const hc = head.getCenter(new THREE.Vector3());
  const hs = head.getSize(new THREE.Vector3());
  const R = Math.max(hs.x, hs.z) / 2;
  const ankle = Math.max(0.06, footTop - 0.02);
  const legPts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    v.fromArray(body.pos, i * 3);
    if (/^(thigh|calf|pelvis)/.test(main(body, i)) && v.y < hipY + 0.05) legPts.push(v.clone());
  }

  const neck = joint('neck_01') ?? new THREE.Vector3(0, hc.y - hs.y * 0.62, hc.z);
  const arms = ['l', 'r'].map((sd) => [joint(`upperarm_${sd}`), joint(`lowerarm_${sd}`), joint(`hand_${sd}`)]);
  const seg = new THREE.Line3();
  /** how far along the arm from the shoulder, and which side's arm */
  const along = (q: THREE.Vector3, sd: number) => {
    const [s0, s1, s2] = arms[sd];
    if (!s0 || !s1 || !s2) return 0;
    seg.set(s0, s1);
    const t0 = seg.closestPointToPointParameter(q, false);
    if (t0 <= 1) return Math.max(0, t0) * s0.distanceTo(s1);
    seg.set(s1, s2);
    return s0.distanceTo(s1) + seg.closestPointToPointParameter(q, false) * s1.distanceTo(s2);
  };
  const shirtCut = (q: THREE.Vector3, m: string): [number, number] => {
    // a round neckline that dips a little at the front
    const fx = Math.max(0, 1 - Math.abs(q.x - neck.x) / 0.08);
    const front = q.z < neck.z ? fx * fx * (3 - 2 * fx) : 0;
    const c = neck.y + (female ? 0.03 : 0.045) - 0.05 * front - q.y;
    const arm = /_(l|r)$/.exec(m);
    if (!arm || !/^(upperarm|lowerarm|hand)/.test(m)) return [c, c];
    const sd = arm[1] === 'l' ? 0 : 1;
    const [s0, s1, s2] = arms[sd];
    if (!s0 || !s1 || !s2) return [c, c];
    const t = along(q, sd);
    const up = s0.distanceTo(s1);
    return [Math.min(c, up * 0.55 - t), Math.min(c, up + s1.distanceTo(s2) - 0.035 - t)];
  };

  for (const p of list) {
    const off = pos.length / 3;
    const count = p.pos.length / 3;
    pos.push(...p.pos);
    nrm.push(...p.nrm);
    uv.push(...p.uv);
    bi.push(...p.bi);
    bw.push(...p.bw);
    for (const i of p.idx) idx.push(off + i);
    const hair = /^Hair(\d+)$/.exec(p.role);
    for (let i = 0; i < count; i++) {
      if (p.role === 'Eyes' || p.role === 'Brows' || hair) cut.push(-1, -1);
      if (p.role === 'Eyes') {
        region.push(REGION.eye);
        extra.push(0);
      } else if (p.role === 'Brows') {
        region.push(REGION.brow);
        extra.push(0);
      } else if (hair) {
        region.push(REGION.hair);
        extra.push(Number(hair[1]));
      } else {
        v.fromArray(p.pos, i * 3);
        const m = main(p, i);
        let r: number = REGION.skin;
        let t = 0;
        const torso = /^(spine|clavicle|upperarm|lowerarm|hand|neck)/.test(m) || (m === 'pelvis' && v.y > hipY - 0.02);
        const [cs, cl] = torso ? shirtCut(v, m) : m === 'pelvis' ? [0.2, 0.2] : [-0.2, -0.2];
        cut.push(cs, cl);
        if (cs > 0) r = REGION.shirt;
        else if (cl > 0) r = REGION.forearm;
        else if (/^(foot|ball)/.test(m) && v.y < 0.03) r = REGION.sandal;
        else if (m === 'Head') {
          // thanaka: two soft patches on the cheeks
          const dx = Math.abs(v.x - hc.x) / R;
          const dy = (v.y - hc.y) / R;
          if (v.z < hc.z - R * 0.35) t = Math.max(0, 1 - Math.hypot((dx - 0.4) / 0.22, (dy + 0.2) / 0.24));
        }
        region.push(r);
        extra.push(Math.min(1, t * 1.6));
      }
    }
  }

  const add = (p: THREE.Vector3, nn: THREE.Vector3, w: [number, number][], reg: number, u = 0, vv = 0) => {
    pos.push(p.x, p.y, p.z);
    nrm.push(nn.x, nn.y, nn.z);
    const ws = [...w].sort((a, c) => c[1] - a[1]).slice(0, 4);
    while (ws.length < 4) ws.push([0, 0]);
    const sum = ws.reduce((s, x) => s + x[1], 0) || 1;
    for (const [i] of ws) bi.push(i);
    for (const [, x] of ws) bw.push(x / sum);
    region.push(reg);
    extra.push(0);
    cut.push(-1, -1);
    uv.push(u, vv);
    return pos.length / 3 - 1;
  };

  // --- the longyi: a tube from the waist to the ankle that follows both legs
  {
    const pelvis = bone('pelvis') ?? 0;
    const thighL = bone('thigh_l')!;
    const thighR = bone('thigh_r')!;
    const calfL = bone('calf_l')!;
    const calfR = bone('calf_r')!;
    // which side is the left leg on?
    let lx = 0;
    let rx = 0;
    for (let i = 0; i < n; i++) {
      const m = main(body, i);
      if (m === 'thigh_l') lx += body.pos[i * 3];
      if (m === 'thigh_r') rx += body.pos[i * 3];
    }
    const leftSign = Math.sign(lx - rx) || 1;
    let cx = 0;
    let cz = 0;
    for (const p of legPts) {
      cx += p.x;
      cz += p.z;
    }
    cx /= legPts.length || 1;
    cz /= legPts.length || 1;
    const top = hipY + 0.06;
    const knee = ankle + (top - ankle) * 0.48;
    const SEG = 28;
    const RINGS = 14;
    // how far the body reaches in each direction, from the hips down
    const reach = new Array(SEG).fill(0.12);
    for (let s = 0; s < SEG; s++) {
      const th = (s / SEG) * Math.PI * 2;
      const dx = Math.cos(th);
      const dz = Math.sin(th);
      let best = 0;
      for (const p of legPts) if (p.y < top) best = Math.max(best, (p.x - cx) * dx + (p.z - cz) * dz);
      reach[s] = best;
    }
    // smooth it, and give it room to move in
    const r0 = reach.map((_, s) => (reach[(s + SEG - 1) % SEG] + reach[s] * 2 + reach[(s + 1) % SEG]) / 4 + 0.025);
    const start = pos.length / 3;
    for (let k = 0; k <= RINGS; k++) {
      const f = k / RINGS;
      const y = top - (top - ankle) * f;
      // fitted at the waist, falling straight from the hips, a touch wider at the hem
      const fit = THREE.MathUtils.lerp(0.86, 1, THREE.MathUtils.smoothstep(f, 0, 0.25)) + f * 0.02;
      for (let s = 0; s <= SEG; s++) {
        const th = (s / SEG) * Math.PI * 2;
        const rr = r0[s % SEG] * fit;
        const p = new THREE.Vector3(cx + Math.cos(th) * rr, y, cz + Math.sin(th) * rr);
        const nn = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
        // left or right leg, softly across the middle
        const side = THREE.MathUtils.clamp(0.5 + ((p.x - cx) * leftSign) / (rr * 0.9), 0, 1);
        // pelvis -> legs; a woman's htamein is wrapped tight, so it follows a wide stance less
        const down = THREE.MathUtils.smoothstep(f, 0.02, 0.3) * (female ? 0.78 : 0.92);
        const shin = 1 - THREE.MathUtils.smoothstep(y, knee - 0.12, knee + 0.08); // thigh -> calf
        add(
          p,
          nn,
          [
            [pelvis, 1 - down],
            [thighL, down * side * (1 - shin)],
            [thighR, down * (1 - side) * (1 - shin)],
            [calfL, down * side * shin],
            [calfR, down * (1 - side) * shin],
          ],
          REGION.longyi,
          s / SEG,
          1 - f,
        );
      }
    }
    const row = SEG + 1;
    for (let k = 0; k < RINGS; k++) {
      for (let s = 0; s < SEG; s++) {
        const a = start + k * row + s;
        idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aBoneI', new THREE.Float32BufferAttribute(bi, 4));
  geo.setAttribute('aBoneW', new THREE.Float32BufferAttribute(bw, 4));
  geo.setAttribute('aRegion', new THREE.Float32BufferAttribute(region.flatMap((r, i) => [r, extra[i]]), 2));
  if (cut.length !== region.length * 2) throw new Error('folk: cut and region out of step');
  geo.setAttribute('aCut', new THREE.Float32BufferAttribute(cut, 2));
  geo.setIndex(idx);
  return geo;
}

/**
 * Teach a material to pose and dress folk: per instance, `aRow` (the baked frame), `aPal0` (skin,
 * thanaka), `aPal1` (shirt, long sleeves), `aPal2` (longyi, hairstyle: 0 or 1, 2 for a shaved head).
 * `dressed` false gives a plain (posed) material, for the ambient-occlusion pass's normals.
 */
export function folkMaterial<T extends THREE.Material>(mat: T, body: FolkBody, dressed = true): T {
  const mean = body.skinMean;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFolk = { value: body.tex };
    s.uniforms.uFolkMap = { value: body.map };
    s.uniforms.uSkinMean = { value: new THREE.Vector3(mean.r, mean.g, mean.b) };
    s.uniforms.uHairMean = { value: body.hairMean };
    s.uniforms.uFemale = { value: body.female ? 1 : 0 };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform highp sampler2D uFolk;
        uniform float uFemale;
        attribute vec4 aBoneI;
        attribute vec4 aBoneW;
        attribute vec2 aRegion;
        attribute vec2 aCut;
        attribute float aRow;
        attribute vec4 aPal0;
        attribute vec4 aPal1;
        attribute vec4 aPal2;
        varying vec3 vFolkCol;
        varying vec4 vFolkKind;
        varying vec3 vFolkSkin;
        varying vec3 vFolkCloth;
        varying vec2 vFolkCut;
        mat4 folkBone(float b) {
          int x = int(b + 0.5) * 4;
          int y = int(aRow + 0.5);
          return mat4(texelFetch(uFolk, ivec2(x, y), 0), texelFetch(uFolk, ivec2(x + 1, y), 0), texelFetch(uFolk, ivec2(x + 2, y), 0), texelFetch(uFolk, ivec2(x + 3, y), 0));
        }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        mat4 folkM = aBoneW.x * folkBone(aBoneI.x) + aBoneW.y * folkBone(aBoneI.y) + aBoneW.z * folkBone(aBoneI.z) + aBoneW.w * folkBone(aBoneI.w);
        vec3 objectNormal = normalize(mat3(folkM) * normal);
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec3 transformed = (folkM * vec4(position, 1.0)).xyz;
        float rg = aRegion.x;
        float style = aPal2.w;
        // only the hairstyle this person wears; none for a shaved head
        if (abs(rg - 1.0) < 0.5 && abs(aRegion.y - style) > 0.5) transformed = vec3(0.0);
        // a monk shaves his brows too
        if (rg > 7.5 && style > 1.5) transformed = vec3(0.0);
        vec3 skin = aPal0.rgb;
        vec3 hairC = vec3(0.03, 0.024, 0.021);
        // kind: 0 plain cloth, 1 skin, 2 hair, 3 eye, 4 a man's longyi, 5 a woman's
        float kind = 1.0;
        float thanaka = 0.0;
        vec3 col = skin;
        if (rg < 0.5) thanaka = aPal0.w * aRegion.y;
        else if (rg < 1.5) { col = hairC; kind = 2.0; }
        else if (rg < 2.5) { col = aPal1.rgb; kind = 0.0; }
        else if (rg < 3.5) { if (aPal1.w > 0.5) { col = aPal1.rgb; kind = 0.0; } }
        else if (rg < 4.5) { col = aPal2.rgb; kind = 4.0 + uFemale; }
        else if (rg < 5.5) { col = vec3(0.17, 0.1, 0.06); kind = 0.0; }
        else if (rg < 7.5) { col = vec3(1.0); kind = 3.0; }
        else { col = style > 1.5 ? skin * 0.8 : hairC * 1.4; kind = style > 1.5 ? 1.0 : 2.0; }
        vFolkCol = col;
        vFolkKind = vec4(kind, uv, thanaka);
        // for a crisp edge where skin meets cloth: both colours, and which side this vertex is on
        // x: the distance to where the shirt ends (cloth above zero); y: 1 on the skin and shirt of the body
        bool sc = rg < 0.5 || (rg > 1.5 && rg < 3.5);
        vFolkCut = vec2(aPal1.w > 0.5 ? aCut.y : aCut.x, sc ? 1.0 : 0.0);
        vFolkSkin = skin;
        vFolkCloth = aPal1.rgb;`,
      );
    if (dressed) {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `#include <common>
          uniform sampler2D uFolkMap;
          uniform vec3 uSkinMean;
          uniform float uHairMean;
          varying vec3 vFolkCol;
          varying vec4 vFolkKind;
          varying vec3 vFolkSkin;
          varying vec3 vFolkCloth;
          varying vec2 vFolkCut;`,
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `#include <color_fragment>
          vec3 fc = vFolkCol;
          float kind = vFolkKind.x;
          vec2 fuv = vFolkKind.yz;
          if (vFolkCut.y > 0.999) {
            // the shirt ends on a clean line through the triangles, not on their edges
            bool cloth = vFolkCut.x > 0.0;
            kind = cloth ? 0.0 : 1.0;
            fc = cloth ? vFolkCloth : vFolkSkin;
          }
          if (kind > 0.5 && kind < 1.5) {
            // the painted skin, recoloured to this person's tone
            vec3 t = texture2D(uFolkMap, fuv).rgb;
            vec3 r = clamp(t / uSkinMean, 0.2, 1.6);
            fc *= r;
            fc = mix(fc, vec3(0.8, 0.67, 0.42) * (0.65 + 0.35 * dot(r, vec3(0.333))), 0.7 * smoothstep(0.0, 0.6, vFolkKind.w));
          } else if (kind > 1.5 && kind < 2.5) {
            float l = dot(texture2D(uFolkMap, fuv).rgb, vec3(0.333));
            fc *= clamp(0.25 + 1.5 * l / uHairMean, 0.2, 2.4);
          } else if (kind > 2.5 && kind < 3.5) {
            // the eye: a dark brown iris and pupil on a soft white
            float d = length(fract(fuv) - 0.5);
            fc = d < 0.045 ? vec3(0.01) : d < 0.11 ? vec3(0.09, 0.04, 0.015) : vec3(0.62, 0.58, 0.54);
          } else if (kind > 4.5) {
            // a woman's htamein: a fine weave with a band at the hem
            float hem = smoothstep(0.16, 0.13, fuv.y) - smoothstep(0.07, 0.04, fuv.y);
            float fine = 0.5 + 0.5 * sin(fuv.x * 6.2831 * 22.0);
            fc *= mix(0.92 + 0.08 * fine, 1.35, hem);
          } else if (kind > 3.5) {
            // a man's paso: a check
            vec2 g = fract(vec2(fuv.x * 14.0, fuv.y * 9.0));
            float band = step(g.x, 0.3) + step(g.y, 0.3);
            float thin = step(abs(g.x - 0.65), 0.04) + step(abs(g.y - 0.65), 0.04);
            fc *= 1.0 - 0.22 * band + 0.25 * thin;
          }
          diffuseColor.rgb *= fc;`,
        );
    }
  };
  mat.customProgramCacheKey = () => (dressed ? 'folk3' : 'folk3-plain');
  return mat;
}
