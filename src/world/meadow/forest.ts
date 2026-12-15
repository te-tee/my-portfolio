/**
 * Painted woods for the meadow: trees and bushes built from clusters of soft leaf cards, shaded like
 * an anime background (cool blue-green shadow side, warm glowing rim where the low sun comes
 * through), the reflective pond, and shafts of light falling through the trees.
 */
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { rng } from '../core/noise';
import { HAZE, NOISE } from './shaders';
import { hazeUniforms, heightAt, pondE, POND, POND_LEVEL, riverDist, riverWidth, SUN } from './land';

type Cluster = { c: THREE.Vector3; r: number; squash: number; pal: number };

// palettes: [shadow, mid, lit] per foliage kind (broadleaf, dark fir, young bush, blossom bush)
const PALETTES: [string, string, string][] = [
  ['#132c33', '#2e5e48', '#8cbc58'],
  ['#0f2429', '#22493f', '#6c9c4e'],
  ['#1a3a36', '#3c7448', '#a8cc62'],
  ['#1f3d38', '#4a7f4e', '#c8dc98'],
];

/** A sheet of painted leaf dabs: grey values are shading detail, alpha is the silhouette. */
function leafSheet() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const r = rng(77);
  g.clearRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * S * 0.3;
    const x = S / 2 + Math.cos(a) * d;
    const y = S / 2 + Math.sin(a) * d;
    const l = 150 + r() * 105 - (d / (S * 0.3)) * 60;
    g.fillStyle = `rgb(${l | 0},${l | 0},${l | 0})`;
    g.save();
    g.translate(x, y);
    g.rotate(r() * Math.PI);
    g.beginPath();
    g.ellipse(0, 0, 18 + r() * 22, 10 + r() * 12, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * All foliage in one draw: camera-facing leaf cards placed inside clusters. Each card takes its
 * normal from the cluster centre, so a cluster lights like a soft painted ball rather than flat paper.
 */
function foliage(clusters: Cluster[], time: { value: number }, density = 1) {
  const r = rng(5);
  const pos: number[] = [];
  const ctr: number[] = [];
  const info: number[] = [];
  for (const cl of clusters) {
    const n = Math.max(5, Math.round(cl.r * cl.r * 3.2 * density));
    for (let i = 0; i < n; i++) {
      // more cards near the surface of the cluster, a few inside to fill gaps
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const rad = cl.r * (0.55 + 0.45 * Math.pow(r(), 0.4));
      pos.push(cl.c.x + Math.cos(a) * s * rad, cl.c.y + u * rad * cl.squash, cl.c.z + Math.sin(a) * s * rad);
      ctr.push(cl.c.x, cl.c.y, cl.c.z);
      info.push(cl.r * (0.85 + r() * 0.55), r() * Math.PI * 2, cl.pal, r());
    }
  }
  const count = pos.length / 3;
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.attributes.position = quad.attributes.position;
  g.attributes.uv = quad.attributes.uv;
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aCtr', new THREE.InstancedBufferAttribute(new Float32Array(ctr), 3));
  g.setAttribute('aInfo', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  g.instanceCount = count;

  const pal = (k: number) => PALETTES.map((p) => new THREE.Color(p[k]));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...hazeUniforms(),
      uTime: time,
      uMap: { value: leafSheet() },
      uShadow: { value: pal(0) },
      uMid: { value: pal(1) },
      uLit: { value: pal(2) },
      uRim: { value: new THREE.Color('#ffd38a') },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aPos; attribute vec3 aCtr; attribute vec4 aInfo;
      uniform float uTime;
      varying vec2 vUv; varying vec3 vN; varying vec3 vPos; varying float vPal; varying float vVar;
      void main() {
        vUv = uv;
        vPal = aInfo.z; vVar = aInfo.w;
        vec3 p = aPos;
        // wind: whole clusters lean softly, single cards flutter
        float sway = sin(uTime * 0.9 + aCtr.x * 0.07 + aCtr.z * 0.05);
        p.x += sway * 0.12 * (p.y - aCtr.y + 2.0) * 0.12 + sin(uTime * 3.1 + aInfo.w * 30.0) * 0.03;
        vec3 n = p - aCtr;
        vN = normalize(n + vec3(0.0, 0.35 * length(n) + 1e-4, 0.0));
        vPos = (modelMatrix * vec4(p, 1.0)).xyz;
        vec4 mv = viewMatrix * vec4(vPos, 1.0);
        float c = cos(aInfo.y), s = sin(aInfo.y);
        vec2 corner = mat2(c, -s, s, c) * position.xy * aInfo.x;
        mv.xy += corner;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${HAZE}
      uniform sampler2D uMap; uniform vec3 uShadow[4]; uniform vec3 uMid[4]; uniform vec3 uLit[4]; uniform vec3 uRim;
      varying vec2 vUv; varying vec3 vN; varying vec3 vPos; varying float vPal; varying float vVar;
      void main() {
        vec4 t = texture2D(uMap, vUv);
        if (t.a < 0.5) discard;
        int k = int(vPal + 0.5);
        vec3 sh = uShadow[0], md = uMid[0], lt = uLit[0];
        if (k == 1) { sh = uShadow[1]; md = uMid[1]; lt = uLit[1]; }
        else if (k == 2) { sh = uShadow[2]; md = uMid[2]; lt = uLit[2]; }
        else if (k == 3) { sh = uShadow[3]; md = uMid[3]; lt = uLit[3]; }
        vec3 n = normalize(vN);
        // sky light from above, sun from the low west: painted in two soft steps
        float sky = smoothstep(-0.3, 0.8, n.y);
        float sun = smoothstep(0.05, 0.35, dot(n, uSunDir) + (t.r - 0.6) * 0.35);
        vec3 col = mix(sh, md, sky * 0.7 + (t.r - 0.6) * 0.6);
        col = mix(col, lt, sun * 0.7 * sky);
        // warm rim where the sun shines through the edge of the crown towards the viewer
        vec3 v = normalize(vPos - cameraPosition);
        float toward = pow(max(dot(v, uSunDir), 0.0), 3.0);
        float edge = 1.0 - abs(dot(n, -v));
        col += uRim * toward * smoothstep(0.35, 0.95, edge) * 0.55;
        // blossom bushes carry small white flowers
        if (k == 3 && t.r > 0.93 && vVar > 0.4) col = mix(col, vec3(0.97, 0.95, 0.92), 0.85);
        col *= 0.92 + vVar * 0.16;
        gl_FragColor = vec4(haze(col, vPos), 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

/** Bark: cool shadowed trunks with a warm streak on the sun side. */
function barkMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...hazeUniforms(), uSun: { value: new THREE.Color('#ffbe7a') } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vPos;
      void main() { vPos = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${HAZE}
      uniform vec3 uSun;
      varying vec3 vN; varying vec3 vPos;
      void main() {
        vec3 n = normalize(vN);
        float streak = vn(vec2(atan(n.z, n.x) * 3.0, vPos.y * 0.6));
        vec3 col = mix(vec3(0.09, 0.1, 0.12), vec3(0.27, 0.23, 0.2), 0.35 + streak * 0.4);
        float lit = smoothstep(0.0, 0.3, dot(n, uSunDir));
        col = mix(col, col * 1.4 + uSun * 0.25, lit * 0.8);
        gl_FragColor = vec4(haze(col, vPos), 1.0);
      }
    `,
  });
}

type TreeOpts = { x: number; z: number; h: number; fir?: boolean; seed: number; lean?: number };

function addTree(o: TreeOpts, clusters: Cluster[], trunks: THREE.BufferGeometry[]) {
  const r = rng(o.seed);
  const y0 = heightAt(o.x, o.z) - 0.4;
  const lean = (o.lean ?? 0.04) * (r() - 0.5) * 2;
  const top = new THREE.Vector3(o.x + lean * o.h, y0 + o.h, o.z + (r() - 0.5) * 0.06 * o.h);
  const mid = new THREE.Vector3((o.x + top.x) / 2 + (r() - 0.5) * 0.4, y0 + o.h * 0.5, (o.z + top.z) / 2);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(o.x, y0, o.z), mid, top]);
  const radius = o.h * (o.fir ? 0.022 : 0.03);
  const tube = new THREE.TubeGeometry(curve, 6, radius, 7, false);
  // taper the trunk towards the top
  const p = tube.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - y0) / o.h;
    const k = 1 - t * 0.6;
    const c = curve.getPoint(Math.min(1, Math.max(0, t)));
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, p.getY(i), c.z + (p.getZ(i) - c.z) * k);
  }
  trunks.push(tube);
  if (o.fir) {
    // a fir: stacked, flattened tiers getting smaller towards the tip
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const t = 0.35 + (i / tiers) * 0.62;
      const c = curve.getPoint(t);
      clusters.push({ c, r: o.h * 0.16 * (1 - t * 0.75) + 0.6, squash: 0.5, pal: 1 });
    }
    return;
  }
  // a broadleaf: a few big lobes around the top of the trunk and along its upper half
  const lobes = 5 + Math.floor(r() * 4);
  for (let i = 0; i < lobes; i++) {
    const a = r() * Math.PI * 2;
    const t = 0.55 + r() * 0.45;
    const c = curve.getPoint(t);
    const spread = o.h * 0.18 * (1.1 - t * 0.5);
    c.x += Math.cos(a) * spread;
    c.z += Math.sin(a) * spread;
    c.y += o.h * 0.08;
    clusters.push({ c, r: o.h * (0.13 + r() * 0.07), squash: 0.78, pal: 0 });
  }
  clusters.push({ c: top.clone().add(new THREE.Vector3(0, o.h * 0.06, 0)), r: o.h * 0.17, squash: 0.8, pal: 0 });
}

function clear(x: number, z: number, margin: number) {
  return riverDist(x, z) > riverWidth(z) + margin && pondE(x, z) > 1.25 + margin * 0.05;
}

/** Woods framing the clearing, a hero tree on the hill, bushes along the edges, far tree lines. */
export function woods(time: { value: number }) {
  const root = new THREE.Group();
  const r = rng(2024);
  const clusters: Cluster[] = [];
  const trunks: THREE.BufferGeometry[] = [];
  let seed = 1;

  // hero tree on the hill where the lone tree stood
  addTree({ x: -60, z: -72, h: 17, seed: 999, lean: 0.02 }, clusters, trunks);

  // two flanks and the woods behind the bench, leaving the view to the mountains open
  const place = (n: number, test: (x: number, z: number) => boolean, area: () => [number, number], hMin: number, hMax: number, firChance: number) => {
    let made = 0;
    let tries = 0;
    while (made < n && tries < n * 20) {
      tries++;
      const [x, z] = area();
      if (!test(x, z) || !clear(x, z, 3)) continue;
      addTree({ x, z, h: hMin + r() * (hMax - hMin), fir: r() < firChance, seed: seed++ }, clusters, trunks);
      made++;
    }
  };
  // left flank: denser near the bench, thinning ahead
  place(
    46,
    (x, z) => x < -16 - Math.max(0, -z) * 0.12,
    () => [-18 - r() * 70, 40 - r() * 150],
    8,
    15,
    0.3,
  );
  // right flank
  place(
    40,
    (x, z) => x > 18 + Math.max(0, -z) * 0.15,
    () => [18 + r() * 75, 40 - r() * 140],
    8,
    15,
    0.35,
  );
  // behind the bench, so turning around shows a wood edge
  place(
    34,
    (x, z) => z > 24 && Math.hypot(x, z - 6) > 20,
    () => [(r() - 0.5) * 120, 24 + r() * 50],
    9,
    16,
    0.3,
  );
  // far tree lines, bluer with distance: these give the valley its depth
  place(
    40,
    (x, z) => Math.abs(x - (z * -0.05)) > 14,
    () => [(r() - 0.5) * 360, -150 - r() * 260],
    10,
    18,
    0.45,
  );

  // bushes along the wood edges and around the pond, some with white blossom
  for (let i = 0; i < 70; i++) {
    let x: number;
    let z: number;
    if (i < 22) {
      // only on the far side of the pond, so the water stays in view from the bench
      const a = Math.PI + r() * Math.PI;
      const e = 1.35 + r() * 0.5;
      x = POND.x + Math.cos(a) * POND.rx * e;
      z = POND.z + Math.sin(a) * POND.rz * e;
      if (Math.hypot(x, z - 6) < 5) continue;
    } else {
      x = (r() < 0.5 ? -1 : 1) * (14 + r() * 16);
      z = 30 - r() * 80;
    }
    if (!clear(x, z, 0.5)) continue;
    const y = heightAt(x, z);
    const s = 0.9 + r() * 1.1;
    const pal = r() < 0.4 ? 3 : 2;
    for (let k = 0; k < 3; k++) clusters.push({ c: new THREE.Vector3(x + (r() - 0.5) * s * 1.6, y + s * 0.55, z + (r() - 0.5) * s * 1.6), r: s * (0.7 + r() * 0.4), squash: 0.7, pal });
  }

  root.add(foliage(clusters, time));
  const merged = new THREE.Group();
  const bark = barkMaterial();
  for (const t of trunks) merged.add(new THREE.Mesh(t, bark));
  root.add(merged);
  return root;
}

/** The pond: a real planar reflection where the device can afford it, a painted one otherwise. */
export function pond(time: { value: number }, reflect: boolean) {
  const geo = new THREE.CircleGeometry(1, 64);
  geo.scale(POND.rx * 1.02, POND.rz * 1.02, 1);
  const common = /* glsl */ `
    ${NOISE}
    ${HAZE}
    uniform float uTime;
    vec2 ripple(vec2 p) {
      return vec2(vn(p * 0.9 + vec2(uTime * 0.25, 0.0)), vn(p * 0.9 + vec2(0.0, uTime * 0.2) + 7.0)) - 0.5;
    }
    vec3 waterTint(vec3 refl, vec3 wp, vec2 local) {
      vec3 v = normalize(wp - cameraPosition);
      float fres = 0.12 + 0.88 * pow(1.0 - max(-v.y, 0.0), 4.0);
      // shallow, clear edges where the bottom shows; deep teal in the middle
      float e = length(local);
      vec3 deep = vec3(0.02, 0.11, 0.15);
      vec3 shallow = vec3(0.1, 0.3, 0.27);
      vec3 body = mix(deep, shallow, smoothstep(0.35, 0.8, e));
      vec3 col = mix(body, refl, 0.25 + fres * 0.6);
      // soft light streaks across the surface
      float streak = smoothstep(0.62, 0.7, vn(vec2(wp.x * 0.25 + wp.z * 0.6, uTime * 0.15)));
      col += vec3(0.7, 0.85, 0.9) * streak * 0.08;
      float sp = pow(max(dot(reflect(v, vec3(0.0, 1.0, 0.0)), uSunDir), 0.0), 120.0);
      col += vec3(1.0, 0.85, 0.6) * sp * 2.0;
      return haze(col, wp);
    }
  `;
  const uniforms = { ...hazeUniforms(), uTime: time, uScale: { value: new THREE.Vector2(POND.rx, POND.rz) } };
  let mesh: THREE.Mesh;
  if (reflect) {
    const w = Math.round(Math.min(1024, window.innerWidth * 0.5));
    const h = Math.round(Math.min(1024, window.innerHeight * 0.5));
    mesh = new Reflector(geo, {
      textureWidth: w,
      textureHeight: h,
      clipBias: 0.02,
      shader: {
        name: 'PondShader',
        uniforms: { ...uniforms, color: { value: new THREE.Color(0xffffff) }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: /* glsl */ `
          uniform mat4 textureMatrix;
          varying vec4 vUvR; varying vec3 vPos; varying vec2 vLocal;
          void main() {
            vUvR = textureMatrix * vec4(position, 1.0);
            vLocal = position.xy;
            vPos = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D tDiffuse; uniform vec3 color; uniform vec2 uScale;
          ${common}
          varying vec4 vUvR; varying vec3 vPos; varying vec2 vLocal;
          void main() {
            vec2 d = ripple(vPos.xz) * 0.035;
            vec4 uv = vUvR; uv.xy += d * uv.w;
            vec3 refl = texture2DProj(tDiffuse, uv).rgb * 0.92;
            gl_FragColor = vec4(waterTint(refl, vPos, vLocal / uScale), 1.0);
          }
        `,
      },
    });
  } else {
    mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vPos; varying vec2 vLocal;
          void main() { vLocal = position.xy; vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform vec2 uScale;
          ${common}
          varying vec3 vPos; varying vec2 vLocal;
          void main() {
            vec3 v = normalize(vPos - cameraPosition);
            vec3 r = reflect(v, vec3(0.0, 1.0, 0.0));
            vec3 refl = mix(vec3(0.95, 0.78, 0.62), vec3(0.42, 0.62, 0.85), smoothstep(0.0, 0.4, r.y));
            refl = mix(refl, vec3(0.12, 0.25, 0.2), 0.55); // the woods around it, painted in
            gl_FragColor = vec4(waterTint(refl, vPos, vLocal / uScale), 1.0);
          }
        `,
      }),
    );
  }
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = -POND.angle;
  mesh.position.set(POND.x, POND_LEVEL, POND.z);
  return mesh;
}

/** Long soft beams of late light slanting through the edges of the woods. */
export function lightShafts(time: { value: number }) {
  const r = rng(31);
  const beams: [number, number, number, number][] = []; // x, z, width, strength
  for (let i = 0; i < 9; i++) {
    const left = i % 2 === 0;
    beams.push([(left ? -1 : 1) * (16 + r() * 22), -10 - r() * 70, 2 + r() * 4, 0.5 + r() * 0.5]);
  }
  // the light travels away from the sun; steeper than the real low sun so the beams read as shafts
  const axis = new THREE.Vector3(-SUN.x, -0.55, -SUN.z).normalize();
  const pos: number[] = [];
  const uv: number[] = [];
  const ctr: number[] = [];
  const idx: number[] = [];
  beams.forEach(([x, z, w, s], i) => {
    const len = 40;
    const ground = new THREE.Vector3(x, heightAt(x, z), z);
    // the beam's middle sits halfway up its path from the canopy to the ground
    const c = ground.clone().addScaledVector(axis, -len / 2);
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ]) {
      pos.push(u * w, (v - 0.5) * len, s);
      uv.push(u * 0.5 + 0.5, v);
      ctr.push(c.x, c.y, c.z);
    }
    const a = i * 4;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aCtr', new THREE.Float32BufferAttribute(ctr, 3));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uAxis: { value: axis }, uTime: time, uCol: { value: new THREE.Color('#ffe2b0') } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aCtr; uniform vec3 uAxis;
      varying vec2 vUv; varying float vS; varying float vFace;
      void main() {
        vUv = uv; vS = position.z;
        // turn each beam around its own axis to face the camera
        vec3 toCam = normalize(cameraPosition - aCtr);
        vec3 cr = cross(uAxis, toCam);
        vec3 side = cr / max(length(cr), 1e-4);
        vec3 p = aCtr + uAxis * -position.y + side * position.x;
        vFace = abs(dot(toCam, uAxis));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform vec3 uCol; uniform float uTime;
      varying vec2 vUv; varying float vS; varying float vFace;
      void main() {
        float across = clamp(1.0 - abs(vUv.x * 2.0 - 1.0), 0.0, 1.0);
        float rays = 0.55 + 0.45 * vn(vec2(vUv.x * 7.0 + uTime * 0.05, 0.5));
        float along = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float a = pow(across, 1.6) * rays * along * vS * 0.3 * (1.0 - vFace * 0.85);
        gl_FragColor = vec4(uCol * a, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}
