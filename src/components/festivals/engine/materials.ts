/**
 * Materials and the few custom shaders. Day and night are one number, `night` (0..1), that the
 * world eases whenever the site theme flips; everything here reads it from shared uniforms.
 */
import * as THREE from 'three';

export type Shared = {
  time: { value: number };
  night: { value: number };
  /** pixels per world unit at distance 1, for size-attenuated points */
  pxScale: { value: number };
};

export function makeShared(): Shared {
  return { time: { value: 0 }, night: { value: 0 }, pxScale: { value: 800 } };
}

function gradientMap() {
  // three steps: shade, half, lit. Nearest filtering keeps the bands crisp.
  const data = new Uint8Array([92, 168, 255]);
  const t = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const GRAD = typeof window !== 'undefined' ? gradientMap() : (null as unknown as THREE.DataTexture);

export const toon = (o: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GRAD, ...o });

const fogVert = /* glsl */ `#include <fog_pars_vertex>`;

/** Windows and lamps: unlit, tinted by a uniform the world sets from `night`. */
export function glowMats() {
  const win = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  return { win, lamp };
}

/** Soft additive halos around lamps; only visible at night. */
export function haloMat(sh: Shared) {
  return new THREE.ShaderMaterial({
    uniforms: { uNight: sh.night, uPx: sh.pxScale, uGain: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float size;
      attribute vec3 color;
      varying vec3 vColor;
      uniform float uPx;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(size * uPx / -mvPosition.z, 0.0, 180.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      uniform float uNight;
      uniform float uGain;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = dot(p, p);
        if (d > 1.0) discard;
        float a = exp(-d * 4.0) * 0.9 + exp(-d * 18.0) * 0.6;
        gl_FragColor = vec4(vColor * a * uNight * uGain, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export type ParticleKind = 'snow' | 'confetti' | 'leaves' | 'smoke' | 'spray' | 'lanterns';

/**
 * GPU particles: every flake, scrap of confetti or leaf moves in the vertex shader from its seed
 * and the clock, so the CPU never touches them. They live in a cylinder of radius r, height h.
 */
export function particles(kind: ParticleKind, n: number, r: number, h: number, sh: Shared, palette: string[]) {
  const seed = new Float32Array(n * 4);
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * r;
    seed.set([Math.cos(a) * rr, Math.random(), Math.sin(a) * rr, Math.random()], i * 4);
    c.set(palette[i % palette.length]);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const params: Record<ParticleKind, { fall: number; sway: number; size: number; shape: number; add: boolean }> = {
    snow: { fall: 1.6, sway: 0.6, size: 0.16, shape: 0, add: false },
    confetti: { fall: 1.3, sway: 1.1, size: 0.2, shape: 1, add: false },
    leaves: { fall: 0.9, sway: 1.8, size: 0.26, shape: 2, add: false },
    smoke: { fall: -1.1, sway: 0.5, size: 0.9, shape: 3, add: false },
    spray: { fall: 3.2, sway: 0.25, size: 0.11, shape: 0, add: false },
    lanterns: { fall: -0.32, sway: 0.9, size: 0.34, shape: 4, add: false },
  };
  const p = params[kind];
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: sh.time,
      uNight: sh.night,
      uPx: sh.pxScale,
      uH: { value: h },
      uFall: { value: p.fall },
      uSway: { value: p.sway },
      uSize: { value: p.size },
      uShape: { value: p.shape },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      attribute vec3 color;
      uniform float uTime, uH, uFall, uSway, uSize, uPx;
      varying vec3 vColor;
      varying float vSpin, vFade;
      ${fogVert}
      void main() {
        float t = uTime * uFall + seed.y * uH;
        float y = mod(-t, uH);
        if (uFall < 0.0) y = mod(t * -1.0, uH);
        vec3 p = vec3(seed.x, y, seed.z);
        p.x += sin(uTime * 0.7 + seed.w * 31.0) * uSway;
        p.z += cos(uTime * 0.55 + seed.w * 17.0) * uSway * 0.7;
        vColor = color;
        vSpin = uTime * (1.5 + seed.w * 3.0) + seed.w * 6.28;
        vFade = smoothstep(0.0, 0.08, y / uH) * (1.0 - smoothstep(0.82, 1.0, y / uH));
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float s = uSize * (0.6 + seed.w * 0.8);
        gl_PointSize = clamp(s * uPx / -mvPosition.z, 0.0, 64.0);
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uShape, uNight, uOpacity;
      varying vec3 vColor;
      varying float vSpin, vFade;
      #include <fog_pars_fragment>
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float a;
        if (uShape < 0.5) {               // snow: soft disc
          a = 1.0 - smoothstep(0.55, 1.0, length(p));
        } else if (uShape < 1.5) {        // confetti: a spinning rectangle seen edge-on now and then
          float c = cos(vSpin), s = sin(vSpin);
          vec2 q = mat2(c, -s, s, c) * p;
          float w = abs(sin(vSpin * 0.7)) * 0.75 + 0.15;
          a = step(abs(q.x), w) * step(abs(q.y), 0.42);
        } else if (uShape < 2.5) {        // leaf: a rotated lens
          float c = cos(vSpin * 0.5), s = sin(vSpin * 0.5);
          vec2 q = mat2(c, -s, s, c) * p;
          a = step(q.x * q.x / 0.8 + q.y * q.y / 0.18, 1.0);
        } else if (uShape < 3.5) {        // smoke: soft puff
          a = (1.0 - smoothstep(0.0, 1.0, length(p))) * 0.35;
        } else {                          // lantern: a bright core in a soft glow
          float d = length(p);
          a = (1.0 - smoothstep(0.25, 0.4, d)) + (1.0 - smoothstep(0.3, 1.0, d)) * 0.35 * uNight;
        }
        if (a < 0.01) discard;
        vec3 col = uShape > 3.5 ? vColor * mix(1.0, 1.5, uNight) : vColor * mix(1.0, 0.55, uNight);
        gl_FragColor = vec4(col, a * vFade * uOpacity);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

/** Water: a lit colour with slow moving glints. */
export function waterMat(sh: Shared) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: sh.time,
      uNight: sh.night,
      uDay: { value: new THREE.Color('#6fb2c9') },
      uDark: { value: new THREE.Color('#183447') },
      uGlint: { value: new THREE.Color('#ffffff') },
      uGlintNight: { value: new THREE.Color('#ffc66b') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      ${fogVert}
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight;
      uniform vec3 uDay, uDark, uGlint, uGlintNight;
      varying vec3 vW;
      #include <fog_pars_fragment>
      void main() {
        vec3 base = mix(uDay, uDark, uNight);
        float s = sin(vW.x * 1.7 + sin(vW.z * 0.6 + uTime * 0.6) * 1.4 + uTime * 0.9);
        float s2 = sin(vW.z * 2.3 - uTime * 1.1 + vW.x * 0.4);
        float g = smoothstep(0.86, 0.98, s * 0.6 + s2 * 0.5);
        vec3 col = base + mix(uGlint * 0.35, uGlintNight * 0.6, uNight) * g;
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
    fog: true,
  });
}

/**
 * The land: the toon material plus contour lines of a "loss landscape" whose minima are the
 * cities, so the map itself converges on the places you can visit.
 */
export function landMat(wells: THREE.Vector3[], sh: Shared) {
  const m = toon();
  // always four wells (unused ones weigh nothing), so every country shares one program
  const four = [...wells, ...Array.from({ length: Math.max(0, 4 - wells.length) }, () => new THREE.Vector3(0, 0, 0))].slice(0, 4);
  const uWells = { value: four };
  const uLine = { value: new THREE.Color('#3c5248') };
  m.onBeforeCompile = (s) => {
    s.uniforms.uWells = uWells;
    s.uniforms.uLine = uLine;
    s.uniforms.uNight = sh.night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = aLocal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos;
        uniform vec3 uWells[4];
        uniform vec3 uLine;
        uniform float uNight;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float h = 0.0;
          for (int i = 0; i < 4; i++) {
            vec2 d = vWPos.xz - uWells[i].xy;
            h -= uWells[i].z * exp(-dot(d, d) / 3800.0);
          }
          h += 0.10 * sin(vWPos.x * 0.035 + sin(vWPos.z * 0.028) * 2.2) + 0.07 * cos(vWPos.z * 0.05 - vWPos.x * 0.012);
          float v = h * 9.0;
          float f = fract(v);
          float w = fwidth(v);
          float line = 1.0 - smoothstep(0.0, w * 1.4, min(f, 1.0 - f));
          float top = smoothstep(-0.3, -0.05, vWPos.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, uLine, line * top * mix(0.28, 0.45, uNight));
        }`,
      );
  };
  return { mat: m, line: uLine };
}

/** The ground plane beyond the map: a quiet field of dots that fades into the fog. */
export function voidMat(sh: Shared) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uNight: sh.night,
      uBg: { value: new THREE.Color() },
      uDot: { value: new THREE.Color() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      ${fogVert}
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uBg, uDot;
      varying vec3 vW;
      #include <fog_pars_fragment>
      void main() {
        vec2 g = vW.xz / 7.0;
        vec2 f = fract(g) - 0.5;
        float d = length(f);
        float w = fwidth(g.x) * 1.2;
        float dotA = 1.0 - smoothstep(0.09 - w, 0.09 + w, d);
        vec3 col = mix(uBg, uDot, dotA);
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
    fog: true,
  });
}

/** The route between cities: a dashed line whose dashes travel towards the next stop. */
export function routeMat(sh: Shared) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: sh.time, uNight: sh.night, uColor: { value: new THREE.Color('#ffad42') }, uLen: { value: 100 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight, uLen;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float d = fract(vUv.x * uLen * 0.25 - uTime * 0.5);
        if (d > 0.55) discard;
        gl_FragColor = vec4(uColor * mix(0.95, 1.4, uNight), 1.0);
      }`,
    toneMapped: false,
  });
}
