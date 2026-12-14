/**
 * The hidden meadow behind the painting: the only anime place. Wind through long grass, a lone tree,
 * a small river, far blue mountains with snow, painted clouds and a low sun. Nothing to do but sit.
 */
import * as THREE from 'three';
import { fbm, rng } from '../core/noise';
import type { Place } from '../core/types';
import { HAZE, NOISE } from './shaders';
import { clouds, skyDome } from './sky';

const SUN = new THREE.Vector3(0.22, 0.075, -0.97).normalize();
const HAZE_COL = new THREE.Color('#c9dcef');
const HAZE_SUN = new THREE.Color('#ffd2a1');

// --- river path (x, z), and distance to it
const RIVER = new THREE.CatmullRomCurve3(
  [
    [-70, 60],
    [-34, 16],
    [-15, -20],
    [6, -50],
    [-6, -92],
    [22, -160],
    [64, -260],
    [44, -420],
    [120, -700],
    [250, -1100],
    [330, -1500],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
);
const RIVER_PTS = RIVER.getSpacedPoints(600);

function riverDist(x: number, z: number) {
  let best = 1e9;
  for (let i = 0; i < RIVER_PTS.length; i++) {
    const p = RIVER_PTS[i];
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function riverWidth(z: number) {
  return z > -120 ? 4.2 + Math.max(0, (z + 120) / 180) * 1.2 : 5.4 + Math.min(1, (-120 - z) / 700) * 16;
}

/** Ground height before the river is carved. */
function land(x: number, z: number) {
  const u = x / 2400 + 0.5;
  const v = z / 2400 + 0.5;
  let h = (fbm(u, v, 9, 4, 5) - 0.5) * 26;
  h += 5.5 * Math.exp(-((x - 4) ** 2 + (z - 10) ** 2) / (26 * 26));
  h += 7 * Math.exp(-((x + 62) ** 2 + (z + 70) ** 2) / (30 * 30));
  // flatten the near-ground slightly so the grass reads as a field
  const near = Math.exp(-(x * x + z * z) / (90 * 90));
  return h * (1 - near * 0.55) + 1.5 * near;
}

export function heightAt(x: number, z: number) {
  const d = riverDist(x, z);
  const w = riverWidth(z);
  const carve = 1.3 * Math.exp(-((d / (w * 1.2)) ** 2));
  return land(x, z) - carve;
}

const hazeUniforms = () => ({
  uHaze: { value: HAZE_COL },
  uHazeSun: { value: HAZE_SUN },
  uSunDir: { value: SUN },
  uHazeDist: { value: 1400 },
});

/** Polar grid: dense under the viewer, coarse far away. */
function terrain(time: { value: number }) {
  const rings = 190;
  const segs = 300;
  const pos: number[] = [];
  const idx: number[] = [];
  pos.push(0, heightAt(0, 0), 0);
  for (let i = 1; i <= rings; i++) {
    const r = 0.6 * Math.pow(1.047, i) - 0.4;
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      pos.push(x, heightAt(x, z), z);
    }
  }
  for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
  for (let i = 1; i < rings; i++) {
    const a0 = 1 + (i - 1) * segs;
    const b0 = 1 + i * segs;
    for (let j = 0; j < segs; j++) {
      const j1 = (j + 1) % segs;
      idx.push(a0 + j, a0 + j1, b0 + j);
      idx.push(a0 + j1, b0 + j1, b0 + j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...hazeUniforms(), uSun: { value: new THREE.Color('#ffcf8a') }, uTime: time },
    vertexShader: /* glsl */ `
      varying vec3 vPos; varying vec3 vN;
      void main() { vPos = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${HAZE}
      uniform vec3 uSun;
      uniform float uTime;
      varying vec3 vPos; varying vec3 vN;
      float cloudShade(vec2 p) { return mix(0.62, 1.0, smoothstep(0.42, 0.56, fbm3(p * 0.006 + vec2(uTime * 0.004, 0.0)))); }
      void main() {
        vec3 n = normalize(vN);
        float patchN = fbm3(vPos.xz * 0.018);
        float fine = fbm3(vPos.xz * vec2(0.9, 0.25));
        vec3 deep = vec3(0.07, 0.2, 0.08);
        vec3 mid = vec3(0.2, 0.42, 0.1);
        vec3 lite = vec3(0.42, 0.6, 0.14);
        float ndl = dot(n, uSunDir);
        float band = smoothstep(-0.05, 0.12, ndl + (patchN - 0.5) * 0.15);
        vec3 col = mix(deep, mid, 0.45 + 0.55 * band);
        col = mix(col, lite, smoothstep(0.55, 0.85, patchN) * 0.6 * band);
        col *= 0.88 + fine * 0.24;
        col *= cloudShade(vPos.xz);
        // backlit glow across the field towards the sun
        vec3 v = normalize(vPos - cameraPosition);
        float toward = pow(max(dot(v, uSunDir), 0.0), 5.0);
        col += uSun * toward * 0.14 * (0.5 + band);
        // river banks: darker damp soil line
        gl_FragColor = vec4(haze(col, vPos), 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

/** Instanced grass blades with wind, glowing tips when backlit by the sun. */
function grass(count: number, time: { value: number }) {
  const segs = 4;
  const base = new THREE.BufferGeometry();
  const p: number[] = [];
  const t: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const y = i / segs;
    const w = 0.5 * (1 - y) ** 0.9;
    if (i < segs) {
      p.push(-w, y, 0, w, y, 0);
      t.push(y, y);
    } else {
      p.push(0, y, 0);
      t.push(y);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < segs - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const last = (segs - 1) * 2;
  idx.push(last, last + 1, last + 2);
  base.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  base.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  base.setIndex(idx);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.attributes.position = base.attributes.position;
  g.attributes.aT = base.attributes.aT;
  const off = new Float32Array(count * 4);
  const shape = new Float32Array(count * 4);
  const r = rng(99);
  let n = 0;
  let tries = 0;
  while (n < count && tries < count * 4) {
    tries++;
    // more blades near the viewer: sample radius with a bias
    const rad = 0.15 + Math.pow(r(), 1.5) * 60;
    // most blades in front of the bench, the rest all round so turning around still shows grass
    const ang = -Math.PI / 2 + (r() - 0.5) * (r() < 0.65 ? 2.6 : Math.PI * 2);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad + 6;
    if (riverDist(x, z) < riverWidth(z) * 1.05) continue;
    off[n * 4] = x;
    off[n * 4 + 1] = heightAt(x, z);
    off[n * 4 + 2] = z;
    off[n * 4 + 3] = r() * Math.PI * 2;
    shape[n * 4] = 0.22 + r() * 0.38; // height
    shape[n * 4 + 1] = 0.035 + r() * 0.03; // width
    shape[n * 4 + 2] = r(); // colour variation
    shape[n * 4 + 3] = 0.3 + r() * 0.7; // stiffness
    n++;
  }
  g.instanceCount = n;
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
  g.setAttribute('aShape', new THREE.InstancedBufferAttribute(shape, 4));
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...hazeUniforms(), uTime: time, uSun: { value: new THREE.Color('#ffc979') } },
    vertexShader: /* glsl */ `
      ${NOISE}
      uniform float uTime;
      attribute float aT; attribute vec4 aOff; attribute vec4 aShape;
      varying float vT; varying float vVar; varying vec3 vPos; varying float vLean;
      void main() {
        vT = aT; vVar = aShape.z;
        float far = length(aOff.xz - cameraPosition.xz);
        float h = aShape.x * (1.0 - smoothstep(44.0, 60.0, far)); float w = aShape.y;
        vec3 p = vec3(position.x * w, position.y * h, 0.0);
        float c = cos(aOff.w), s = sin(aOff.w);
        p.xz = mat2(c, -s, s, c) * p.xz;
        // wind: travelling gusts across the field plus a fast flutter
        vec2 wp = aOff.xz * 0.06 + vec2(uTime * 0.35, uTime * 0.12);
        float gust = fbm3(wp) ;
        float lean = (0.25 + gust * 1.1) * (1.0 / (0.6 + aShape.w)) + sin(uTime * 3.0 + aOff.x * 1.7 + aOff.z) * 0.05;
        vLean = gust;
        float bend = lean * aT * aT;
        vec2 dir = normalize(vec2(0.8, -0.35));
        p.xz += dir * bend * h * 0.9;
        p.y -= bend * bend * h * 0.25;
        vec3 world = aOff.xyz + p;
        vPos = world;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${HAZE}
      uniform vec3 uSun;
      uniform float uTime;
      varying float vT; varying float vVar; varying vec3 vPos; varying float vLean;
      void main() {
        vec3 root = vec3(0.04, 0.14, 0.05);
        vec3 tipA = vec3(0.25, 0.5, 0.1);
        vec3 tipB = vec3(0.5, 0.64, 0.16);
        vec3 tipC = vec3(0.16, 0.38, 0.14);
        vec3 tip = vVar < 0.15 ? tipC : mix(tipA, tipB, vVar * vVar);
        vec3 col = mix(root, tip, smoothstep(0.0, 0.9, vT));
        // gusts brighten the grass as it bends (the classic silver wave), cloud shadows drift over
        col *= 0.78 + vLean * 0.42;
        col *= mix(0.62, 1.0, smoothstep(0.42, 0.56, fbm3(vPos.xz * 0.006 + vec2(uTime * 0.004, 0.0))));
        vec3 v = normalize(vPos - cameraPosition);
        float back = pow(max(dot(v, uSunDir), 0.0), 3.0);
        col += uSun * back * vT * vT * 0.32;
        col += uSun * 0.025 * vT;
        gl_FragColor = vec4(haze(col, vPos), 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

/** Wildflowers in drifts: little discs facing up-ish. */
function flowers(count: number) {
  const g = new THREE.CircleGeometry(0.045, 6);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: false, toneMapped: false, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(g, mat, count);
  const r = rng(7);
  const m = new THREE.Matrix4();
  const cols = ['#ffffff', '#fff3a6', '#f7d1ff', '#ffe0ef', '#cfe4ff'].map((c) => new THREE.Color(c));
  let n = 0;
  while (n < count) {
    const x = (r() - 0.5) * 70;
    const z = 8 - r() * 45;
    if (fbm(x / 400 + 0.5, z / 400 + 0.5, 12, 3, 4) < 0.52) continue;
    if (riverDist(x, z) < riverWidth(z) + 0.5) continue;
    if (Math.hypot(x, z - 6) < 3) continue;
    const y = heightAt(x, z) + 0.2 + r() * 0.25;
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (r() - 0.5) * 0.8, r() * 6, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.7 + r() * 0.8));
    im.setMatrixAt(n, m);
    im.setColorAt(n, cols[Math.floor(r() * cols.length)]);
    n++;
  }
  im.frustumCulled = false;
  return im;
}

/** River ribbon with fresnel sky reflection, a sparkling sun path and flowing streaks. */
function river(time: { value: number }) {
  const N = 600;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const pts = RIVER.getSpacedPoints(N);
  let along = 0;
  for (let i = 0; i <= N; i++) {
    const p = pts[i];
    const q = pts[Math.min(N, i + 1)];
    const pr = pts[Math.max(0, i - 1)];
    const dir = new THREE.Vector3().subVectors(q, pr).setY(0).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const w = riverWidth(p.z) * 1.25;
    const y = land(p.x, p.z) - 0.42;
    for (const s of [-1, 1]) {
      pos.push(p.x + side.x * w * s, y, p.z + side.z * w * s);
      uv.push((s + 1) / 2, along);
    }
    if (i > 0) along += p.distanceTo(pr);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...hazeUniforms(), uTime: time, uSun: { value: new THREE.Color('#fff0c8') } },
    vertexShader: /* glsl */ `
      varying vec3 vPos; varying vec2 vUv;
      void main() { vUv = uv; vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${HAZE}
      uniform float uTime; uniform vec3 uSun;
      varying vec3 vPos; varying vec2 vUv;
      void main() {
        vec3 v = normalize(vPos - cameraPosition);
        vec3 r = reflect(v, vec3(0.0, 1.0, 0.0));
        float fres = pow(1.0 - max(-v.y, 0.0), 4.0);
        vec3 deep = vec3(0.08, 0.24, 0.33);
        vec3 skyLow = mix(vec3(0.42, 0.62, 0.82), vec3(1.0, 0.8, 0.62), pow(max(dot(normalize(r.xz), normalize(uSunDir.xz)), 0.0), 6.0));
        vec3 skyHigh = vec3(0.35, 0.6, 0.9);
        vec3 refl = mix(skyLow, skyHigh, smoothstep(0.02, 0.4, r.y));
        vec3 col = mix(deep, refl, 0.22 + 0.5 * fres);
        // flowing streaks and ripples
        float flow = vn(vec2(vUv.x * 6.0, vUv.y * 0.35 - uTime * 0.9));
        float streak = smoothstep(0.72, 0.78, flow) * 0.35;
        col += streak * vec3(0.9, 0.95, 1.0);
        // sun glitter: sparkle where the reflection points at the sun
        float sp = pow(max(dot(r, uSunDir), 0.0), 60.0);
        float tw = step(0.8, vn(vPos.xz * 2.5 + uTime * vec2(0.6, -1.4)));
        col += uSun * (sp * 0.8 + sp * tw * 3.0);
        // bright foam where the water meets the bank
        float edge = smoothstep(0.42, 0.5, abs(vUv.x - 0.5));
        col = mix(col, vec3(0.85, 0.9, 0.92), edge * 0.25 * (0.6 + 0.4 * flow));
        gl_FragColor = vec4(haze(col, vPos), 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

/** Toon material for foliage, trunks and rocks: three bands of light, warm rim when backlit. */
function toon(lit: string, mid: string, dark: string, rimAmt = 0.8) {
  return new THREE.ShaderMaterial({
    uniforms: { ...hazeUniforms(), uLit: { value: new THREE.Color(lit) }, uMid: { value: new THREE.Color(mid) }, uDark: { value: new THREE.Color(dark) }, uRim: { value: rimAmt }, uSun: { value: new THREE.Color('#ffc477') } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vPos;
      void main() {
        vec4 lp = vec4(position, 1.0);
        vec3 nn = normal;
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
          nn = mat3(instanceMatrix) * nn;
        #endif
        vec4 wp = modelMatrix * lp;
        vPos = wp.xyz;
        vN = normalize(mat3(modelMatrix) * nn);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${HAZE}
      uniform vec3 uLit, uMid, uDark, uSun; uniform float uRim;
      varying vec3 vN; varying vec3 vPos;
      void main() {
        vec3 n = normalize(vN);
        float ndl = dot(n, normalize(uSunDir + vec3(0.0, 0.35, 0.0)));
        float k = ndl + (vn(vPos.xz * 1.3 + vPos.y) - 0.5) * 0.25;
        vec3 col = k > 0.35 ? uLit : k > -0.15 ? uMid : uDark;
        vec3 v = normalize(cameraPosition - vPos);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * pow(max(dot(-v, uSunDir), 0.0), 2.0);
        col += uSun * rim * uRim;
        gl_FragColor = vec4(haze(col, vPos), 1.0);
      }
    `,
  });
}

function loneTree() {
  const g = new THREE.Group();
  const x = -60;
  const z = -72;
  const y = heightAt(x, z) - 0.3;
  const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 3, 0.2), new THREE.Vector3(-0.3, 6.5, -0.1), new THREE.Vector3(0.6, 9.5, 0.3)]);
  const bark = toon('#8a6a4a', '#5b4434', '#3a2c26', 0.6);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(trunk, 20, 0.7, 8, false), bark));
  const r = rng(12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r();
    const s = new THREE.Vector3(0, 6 + r() * 3, 0);
    const e = s.clone().add(new THREE.Vector3(Math.cos(a) * 5, 2.5 + r() * 2, Math.sin(a) * 5));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(s, e), 1, 0.25, 6, false), bark));
  }
  const leaf = toon('#b7d65a', '#5f9a3a', '#2c5a3a', 1.2);
  const blobs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 8.5;
    const by = 10 + (1 - (d / 8) ** 2) * 4 + (r() - 0.5) * 2.5;
    const geo = new THREE.IcosahedronGeometry(1.5 + r() * 1.6, 2);
    const pa = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pa.count; k++) {
      const vx = pa.getX(k);
      const vy = pa.getY(k);
      const vz = pa.getZ(k);
      const nn = 1 + (fbm(vx * 0.05 + 0.5, vy * 0.05 + 0.5, 4, 2, i) - 0.5) * 0.5;
      pa.setXYZ(k, vx * nn, vy * nn * 0.8, vz * nn);
    }
    geo.computeVertexNormals();
    geo.translate(Math.cos(a) * d, by, Math.sin(a) * d);
    blobs.push(geo);
  }
  for (const b of blobs) g.add(new THREE.Mesh(b, leaf));
  g.position.set(x, y, z);
  g.scale.setScalar(1.15);
  return g;
}

/** Far ridges: banded toon light, cold haze, snow on the highest. */
function mountains() {
  const g = new THREE.Group();
  const layers = [
    { dist: 1100, height: 150, col: '#3f6e5a', snow: false, seed: 3, width: 5200 },
    { dist: 1650, height: 320, col: '#43648f', snow: false, seed: 9, width: 6400 },
    { dist: 2500, height: 640, col: '#5878a6', snow: true, seed: 17, width: 8600 },
  ];
  for (const L of layers) {
    const segX = 260;
    const segZ = 24;
    const geo = new THREE.PlaneGeometry(L.width, 600, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pa = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i);
      const z = pa.getZ(i);
      const u = x / L.width + 0.5;
      const vv = z / 600 + 0.5;
      const ridge = 1 - Math.abs(fbm(u, 0.5, 13, 5, L.seed) * 2 - 1);
      const env = Math.sin(Math.PI * (1 - vv)) ** 0.7;
      const peaks = Math.pow(ridge, 2.2) * env;
      const detail = (fbm(u, vv, 40, 3, L.seed + 1) - 0.5) * 0.12;
      pa.setY(i, (peaks + detail * env) * L.height);
    }
    geo.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...hazeUniforms(), uHazeDist: { value: 3600 }, uCol: { value: new THREE.Color(L.col) }, uSnow: { value: L.snow ? 1 : 0 }, uH: { value: L.height }, uSun: { value: new THREE.Color('#ffc68a') } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vPos; varying float vY;
        void main() { vY = position.y; vN = normalize(mat3(modelMatrix) * normal); vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        ${NOISE}
        ${HAZE}
        uniform vec3 uCol, uSun; uniform float uSnow, uH;
        varying vec3 vN; varying vec3 vPos; varying float vY;
        void main() {
          vec3 n = normalize(vN);
          vec3 side = normalize(vec3(uSunDir.x, 0.4, 0.0) + vec3(0.0, 0.0, 0.2));
          float k = dot(n, normalize(vec3(-0.6, 0.7, 0.45)));
          vec3 col = uCol * (k > 0.55 ? 1.1 : k > 0.15 ? 0.88 : 0.7);
          float snow = uSnow * smoothstep(0.66, 0.72, vY / uH + (vn(vPos.xz * 0.02) - 0.5) * 0.25) * smoothstep(0.35, 0.65, n.y);
          vec3 snowCol = mix(vec3(0.62, 0.68, 0.86), vec3(0.93, 0.9, 0.95), step(0.45, k));
          col = mix(col, snowCol, snow);
          // rim of light along ridgelines facing the sun
          col += uSun * smoothstep(0.9, 1.0, vY / uH) * 0.25;
          gl_FragColor = vec4(haze(col, vPos), 1.0);
        }
      `,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(SUN.x * L.dist * 0.4, -12, -L.dist);
    m.frustumCulled = false;
    g.add(m);
  }
  return g;
}

/** Drifting seeds and petals catching the light. */
function motes(time: { value: number }) {
  const n = 420;
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  const s = new Float32Array(n);
  const r = rng(31);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (r() - 0.5) * 60;
    p[i * 3 + 1] = r() * 8;
    p[i * 3 + 2] = 4 - r() * 50;
    s[i] = r();
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uSunDir: { value: SUN } },
    vertexShader: /* glsl */ `
      uniform float uTime; attribute float aSeed; varying float vA;
      void main() {
        vec3 p = position;
        float t = uTime * (0.6 + aSeed * 0.6) + aSeed * 50.0;
        p.x = mod(p.x + t * 1.8 + 30.0, 60.0) - 30.0;
        p.y += sin(t * 0.9 + aSeed * 9.0) * 0.6 + heightOffset(p.xz);
        p.z += cos(t * 0.5 + aSeed * 4.0) * 0.8;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.5 + aSeed * 2.5) * (14.0 / -mv.z);
        vA = 0.35 + 0.65 * fract(aSeed * 13.7);
      }
    `.replace('heightOffset(p.xz)', '0.0'),
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.92, 0.75) * a * vA, 1.0); }
    `,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

/** Rocks along the river banks. */
function rocks() {
  const geo = new THREE.DodecahedronGeometry(1, 1);
  const mat = toon('#b9b2a0', '#8c8778', '#5d5f5a', 0.6);
  const n = 90;
  const im = new THREE.InstancedMesh(geo, mat, n);
  const r = rng(77);
  const m = new THREE.Matrix4();
  let k = 0;
  for (let i = 0; i < RIVER_PTS.length && k < n; i += 2) {
    const p = RIVER_PTS[i];
    if (p.z < -200 || r() < 0.4) continue;
    const q = RIVER_PTS[Math.min(RIVER_PTS.length - 1, i + 1)];
    const dir = new THREE.Vector3().subVectors(q, p).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar((r() < 0.5 ? -1 : 1) * riverWidth(p.z) * (0.95 + r() * 0.3));
    const x = p.x + side.x;
    const z = p.z + side.z;
    const s = 0.3 + r() * 0.8;
    m.compose(new THREE.Vector3(x, heightAt(x, z) + s * 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r() * 6, r())), new THREE.Vector3(s * 1.3, s * 0.7, s));
    im.setMatrixAt(k++, m);
  }
  im.count = k;
  return im;
}

/** A few far birds gliding. */
function birds(time: { value: number }) {
  const g = new THREE.Group();
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0.25, 0, 0, 0, 0, 0, 0, 0.12, 1, 0.25, 0, 0, 0, 0, 0, 0, 0.12], 3));
  const mat = new THREE.MeshBasicMaterial({ color: '#3b3f55', side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(shape, mat);
    b.position.set(-80 + i * 9, 70 + (i % 2) * 5, -320 - i * 6);
    b.scale.setScalar(2.2);
    b.userData.phase = i;
    g.add(b);
  }
  g.userData.update = () => {
    g.children.forEach((b) => {
      b.position.x += 0.04;
      b.scale.y = 2.2 * (0.6 + 0.4 * Math.sin(time.value * 4 + b.userData.phase));
    });
  };
  return g;
}

export function meadowPlace(): Place {
  const root = new THREE.Group();
  root.name = 'meadow';
  const time = { value: 0 };
  root.add(skyDome(SUN));
  root.add(clouds(SUN));
  root.add(mountains());
  root.add(terrain(time));
  root.add(river(time));
  root.add(rocks());
  root.add(loneTree());
  root.add(grass(150000, time));
  root.add(flowers(2600));
  root.add(motes(time));
  const flock = birds(time);
  root.add(flock);
  const eyeY = heightAt(0, 6) + 1.05;
  return {
    id: 'meadow',
    root,
    shots: [
      { name: 'sit', pos: [0, eyeY, 6], look: [0, eyeY - 7, -80], fov: 55 },
      { name: 'tree', pos: [8, eyeY + 0.2, 0], look: [-60, eyeY + 7, -72], fov: 45 },
      { name: 'wide', pos: [4, eyeY + 2.2, 12], look: [-2, eyeY - 6, -70], fov: 55 },
    ],
    sunDir: SUN,
    sunColor: '#ffd29a',
    sunIntensity: 0,
    background: new THREE.Color('#9cc8ef'),
    exposure: 1,
    toneMapping: THREE.NoToneMapping,
    bloom: { strength: 0.35, radius: 0.7, threshold: 0.92 },
    grade: { contrast: 1.04, saturation: 1.1, shadows: [0.0, 0.01, 0.03], highlights: [0.02, 0.01, -0.01], vignette: 0.28, grain: 0.012 },
    eye: 1.05,
    ground: (x, z) => (Math.hypot(x, z - 6) < 30 && riverDist(x, z) > riverWidth(z) ? heightAt(x, z) : null),
    update: (t) => {
      time.value = t;
      flock.userData.update?.();
    },
  };
}
