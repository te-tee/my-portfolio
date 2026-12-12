'use client';

/**
 * Hero background, 3D: the same loss function as the 2D map, raised into a terrain (three.js).
 * - Contour lines are drawn in the fragment shader (fract of the height, anti-aliased with fwidth),
 *   so the survey-map look survives on a lit 3D surface.
 * - "Learners" run gradient descent with momentum on the CPU-side loss and roll over the surface.
 * - Cursor digs a valley (raycast onto the ground plane); click drops a learner, which lands with a ripple.
 * - Entrance (once `start` is true): the terrain rises from flat, contours spread out from the deepest
 *   valley, the camera dollies in, then the first learner drops in and bounces.
 * - Scrolling away flattens the terrain and tilts the camera top-down, back into the 2D map.
 * Pauses off-screen; one still frame under reduced motion. Calls onFail if WebGL is unavailable.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import type { MotionValue } from 'motion/react';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { palette, useTheme } from '@/lib/theme';
import type { DescentStats } from './LossLandscape';

type Bump = { x: number; y: number; a: number; s: number; fx: number; fy: number; ph: number };
type Learner = {
  u: number; v: number; vu: number; vv: number;
  drop: number; dropV: number; landed: boolean;
  still: number; born: number; trail: number[];
  ball: THREE.Mesh; halo: THREE.Sprite; line: Line2;
};
type Ripple = { u: number; v: number; t0: number };

// Hills (+) and valleys (−) in unit coordinates (same as the 2D map); they drift so the terrain breathes.
const BUMPS: Bump[] = [
  { x: 0.72, y: 0.58, a: -1.25, s: 0.13, fx: 0.07, fy: 0.05, ph: 0 },
  { x: 0.9, y: 0.22, a: -0.7, s: 0.1, fx: 0.05, fy: 0.08, ph: 1.3 },
  { x: 0.5, y: 0.82, a: -0.6, s: 0.11, fx: 0.06, fy: 0.04, ph: 2.1 },
  { x: 0.62, y: 0.28, a: 0.95, s: 0.12, fx: 0.04, fy: 0.06, ph: 0.7 },
  { x: 0.86, y: 0.84, a: 0.8, s: 0.12, fx: 0.05, fy: 0.05, ph: 2.8 },
  { x: 0.34, y: 0.45, a: 0.55, s: 0.16, fx: 0.03, fy: 0.05, ph: 4.1 },
  { x: 0.12, y: 0.85, a: -0.45, s: 0.12, fx: 0.04, fy: 0.03, ph: 5.2 },
];
const W = 28; // world width (x): wide enough to run off the right edge of the screen
const D = 17.5; // world depth (z)
const AR = W / D;
const H = 2.1; // height scale: loss → world units
const TRAIL = 140;

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const easeInOut = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const vert = /* glsl */ `
  attribute float aLoss;
  uniform vec2 uSize;
  varying float vLoss;
  varying vec3 vN;
  varying vec2 vUv;
  void main() {
    vLoss = aLoss;
    vN = normal;
    vUv = vec2(position.x / uSize.x + 0.5, position.z / uSize.y + 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform vec3 uInk, uPaper, uAccent, uCare;
  uniform float uLo, uHi, uReveal, uFade, uLight, uAspect, uMobile;
  uniform vec2 uRes;
  uniform vec2 uCenter;
  varying float vLoss;
  varying vec3 vN;
  varying vec2 vUv;

  float iso(float x) {
    float w = fwidth(x);
    float d = abs(fract(x - 0.5) - 0.5);
    return 1.0 - smoothstep(0.0, w * 1.3, d);
  }

  void main() {
    float h = clamp((vLoss - uLo) / max(uHi - uLo, 1e-4), 0.0, 1.0);
    float deep = 1.0 - h;
    vec3 n = normalize(vN);
    float diff = clamp(dot(n, normalize(vec3(-0.45, 0.85, 0.55))), 0.0, 1.0);

    // hypsometric tint: valleys wash cobalt, peaks warm
    float valley = pow(clamp((0.45 - h) / 0.45, 0.0, 1.0), 1.6);
    float peak = pow(clamp((h - 0.7) / 0.3, 0.0, 1.0), 1.4);
    vec3 surf = uInk;
    surf = mix(surf, uAccent, valley * (uLight > 0.5 ? 0.22 : 0.4));
    surf = mix(surf, uCare, peak * (uLight > 0.5 ? 0.12 : 0.1));
    // relief shading: slopes away from the light fall into shadow, lit faces catch a sheen
    float shade = diff - 0.72;
    surf *= 1.0 + min(shade, 0.0) * (uLight > 0.5 ? 0.28 : 0.35);
    surf = mix(surf, uLight > 0.5 ? vec3(1.0) : uPaper, max(shade, 0.0) * (uLight > 0.5 ? 0.18 : 0.3));
    // on the dark page, give the whole slab a faint lift so its form reads against the background
    if (uLight < 0.5) surf = mix(surf, uPaper, 0.03 + 0.04 * diff);

    // contour lines: every 4th is an index line, valley lines in accent
    float L = 22.0;
    float minor = iso(h * L);
    float major = iso(h * L / 4.0);
    bool low = deep > 0.62;
    vec3 ink = low ? uAccent : uPaper;
    float a = max(minor * (uLight > 0.5 ? 0.16 : 0.25), major * (uLight > 0.5 ? 0.36 : 0.48));
    a *= (low ? 1.6 : 1.0) * (0.65 + 0.7 * diff);

    // entrance: contours spread outward from the deepest valley, with a bright front
    float d = length((vUv - uCenter) * vec2(uAspect, 1.0));
    float r = uReveal * 2.1;
    float shown = 1.0 - smoothstep(r - 0.3, r, d);
    float front = smoothstep(r - 0.3, r - 0.04, d) * shown;
    vec3 col = mix(surf, ink, clamp(a, 0.0, 0.85));
    col = mix(col, uAccent, front * max(minor, major) * 0.9);

    // melt the edges of the slab into the page
    // desktop: a band that runs off the right edge and fades out towards the name (screen space);
    // phone: a soft oval under the type
    vec2 s = gl_FragCoord.xy / uRes;
    float band = smoothstep(0.36, 0.6, s.x) * smoothstep(1.0, 0.86, s.y) * smoothstep(0.0, 0.08, s.y)
      * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.8, vUv.y) * smoothstep(1.0, 0.94, vUv.x);
    vec2 q = (vUv - 0.5) * 2.0;
    float oval = 1.0 - smoothstep(0.55, 1.0, length(q * vec2(0.92, 1.05)));
    float edge = mix(band, oval, uMobile);
    float alpha = edge * uFade * mix(0.0, 1.0, smoothstep(0.0, 0.25, uReveal)) * (0.25 + 0.75 * shown);
    gl_FragColor = vec4(col, alpha);
  }
`;

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function LossLandscape3D({
  progress,
  onStats,
  start = true,
  onFail,
}: {
  progress?: MotionValue<number>;
  onStats?: (s: DescentStats) => void;
  start?: boolean;
  onFail?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const theme = useTheme();
  const statsRef = useRef(onStats);
  const failRef = useRef(onFail);
  const startRef = useRef(start);
  const paintRef = useRef<() => void>(() => {});
  useEffect(() => {
    statsRef.current = onStats;
    failRef.current = onFail;
    startRef.current = start;
  });

  // theme flips only recolour the uniforms (in render); the scene stays alive
  useEffect(() => {
    paintRef.current();
  }, [theme]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      failRef.current?.();
      return;
    }
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const mobileNow = () => window.innerWidth < 768;
    let mobile = mobileNow();

    // ---------- terrain ----------
    let geo = new THREE.PlaneGeometry(W, D, 1, 1);
    let lossAttr = new THREE.BufferAttribute(new Float32Array(1), 1);
    const uniforms = {
      uInk: { value: new THREE.Color() },
      uPaper: { value: new THREE.Color() },
      uAccent: { value: new THREE.Color() },
      uCare: { value: new THREE.Color() },
      uLo: { value: -1 },
      uHi: { value: 1 },
      uReveal: { value: 0 },
      uFade: { value: 1 },
      uLight: { value: 0 },
      uAspect: { value: AR },
      uCenter: { value: new THREE.Vector2(0.72, 0.58) },
      uSize: { value: new THREE.Vector2(W, D) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMobile: { value: 0 },
    };
    const terrainMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true });
    const terrain = new THREE.Mesh(geo, terrainMat);
    scene.add(terrain);

    const buildGrid = () => {
      geo.dispose();
      const sx = mobile ? 90 : 170;
      const sz = mobile ? 60 : 106;
      geo = new THREE.PlaneGeometry(W, D, sx, sz);
      geo.rotateX(-Math.PI / 2);
      lossAttr = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1);
      geo.setAttribute('aLoss', lossAttr);
      terrain.geometry = geo;
    };
    buildGrid();

    // ---------- dust: slow motes above the terrain for depth ----------
    const glow = radialTexture();
    const MOTES = mobile ? 90 : 180;
    const motePos = new Float32Array(MOTES * 3);
    const moteSeed = new Float32Array(MOTES);
    for (let i = 0; i < MOTES; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * W * 0.9;
      motePos[i * 3 + 1] = 0.4 + Math.random() * 3;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * D * 0.9;
      moteSeed[i] = Math.random() * 10;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({ size: 0.07, map: glow, transparent: true, depthWrite: false, opacity: 0 });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // ---------- learners ----------
    const ballGeo = new THREE.SphereGeometry(0.16, 24, 16);
    const ballMat = new THREE.MeshBasicMaterial();
    const haloMat = new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.55 });
    const ringGeo = new THREE.RingGeometry(0.9, 1, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const lineMats: LineMaterial[] = [];
    let learners: Learner[] = [];
    const rings: { mesh: THREE.Mesh; t0: number }[] = [];
    const ripples: Ripple[] = [];

    // ---------- state ----------
    let w = 0, h = 0, raf = 0, visible = true, t = 0, step = 0, frame = 0;
    let introT = 0; // seconds since the entrance started
    let last = performance.now();
    let lo = -1, hi = 1;
    let firstDropped = false;
    const pointer = { u: 0.5, v: 0.5, on: false, well: 0, mx: 0, my: 0, sx: 0, sy: 0 };
    const ray = new THREE.Raycaster();
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    const colInk = new THREE.Color();
    const colAccent = new THREE.Color();
    const tmpCol = new THREE.Color();

    // ---------- the loss function (unit coords: u across, v front-to-back) ----------
    const f = (u: number, v: number) => {
      let z = 0.15 * ((u - 0.7) ** 2 + (v - 0.55) ** 2);
      for (const b of BUMPS) {
        const bx = b.x + 0.035 * Math.sin(t * b.fx * 6 + b.ph);
        const by = b.y + 0.035 * Math.cos(t * b.fy * 6 + b.ph);
        const dx = (u - (mobile ? 0.5 + (bx - 0.6) * 0.9 : bx)) * AR, dy = v - by;
        z += b.a * Math.exp(-(dx * dx + dy * dy) / (2 * b.s * b.s));
      }
      if (pointer.well > 0.01) {
        const dx = (u - pointer.u) * AR, dy = v - pointer.v;
        z -= 1.5 * pointer.well * Math.exp(-(dx * dx + dy * dy) / (2 * 0.075 * 0.075));
      }
      for (const r of ripples) {
        const age = t - r.t0;
        const dx = (u - r.u) * AR, dy = v - r.v;
        const d = Math.sqrt(dx * dx + dy * dy) - age * 0.42;
        z += 0.13 * Math.exp(-age * 1.7) * Math.exp(-(d * d) / (2 * 0.05 * 0.05)) * Math.cos(d * 55);
      }
      return z;
    };
    const toWorld = (u: number, v: number, out: THREE.Vector3, lift = 0) =>
      out.set((u - 0.5) * W, f(u, v) * H * heightScale + lift, (v - 0.5) * D);

    let heightScale = 0;

    const addLearner = (u: number, v: number, dropFrom = 3.2) => {
      const ball = new THREE.Mesh(ballGeo, ballMat);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.setScalar(0.9);
      const lm = new LineMaterial({ linewidth: mobile ? 2 : 2.5, vertexColors: true, transparent: true, worldUnits: false });
      lm.resolution.set(w, h);
      lineMats.push(lm);
      const line = new Line2(new LineGeometry(), lm);
      line.frustumCulled = false;
      line.visible = false;
      scene.add(ball, halo, line);
      learners.push({ u, v, vu: 0, vv: 0, drop: dropFrom, dropV: 0, landed: dropFrom <= 0, still: 0, born: t, trail: [], ball, halo, line });
      if (learners.length > 4) removeLearner(learners[0]);
    };
    const removeLearner = (L: Learner) => {
      scene.remove(L.ball, L.halo, L.line);
      L.line.geometry.dispose();
      const mi = lineMats.indexOf(L.line.material);
      if (mi >= 0) lineMats.splice(mi, 1);
      L.line.material.dispose();
      learners = learners.filter((x) => x !== L);
    };
    const spawnHigh = (dropFrom = 3.2) => {
      // start somewhere high on the right side
      let best = -Infinity, bu = 0.7, bv = 0.4;
      for (let i = 0; i < 24; i++) {
        const cu = mobile ? 0.2 + Math.random() * 0.6 : 0.55 + Math.random() * 0.35;
        const cv = 0.35 + Math.random() * 0.45;
        const z = f(cu, cv);
        if (z > best) {
          best = z;
          bu = cu;
          bv = cv;
        }
      }
      addLearner(bu, bv, dropFrom);
    };
    const land = (L: Learner) => {
      ripples.push({ u: L.u, v: L.v, t0: t });
      if (ripples.length > 4) ripples.shift();
      const mesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: colAccent, transparent: true, depthWrite: false }));
      toWorld(L.u, L.v, mesh.position, 0.02);
      scene.add(mesh);
      rings.push({ mesh, t0: t });
    };

    // ---------- palette ----------
    const paint = () => {
      const pal = palette();
      const light = pal.theme === 'light';
      uniforms.uInk.value.set(pal.ink);
      uniforms.uPaper.value.set(pal.paper);
      uniforms.uAccent.value.set(pal.accent);
      uniforms.uCare.value.set(pal.care);
      uniforms.uLight.value = light ? 1 : 0;
      colInk.set(pal.ink);
      colAccent.set(pal.accent);
      ballMat.color.set(pal.accent);
      haloMat.color.set(pal.accent);
      moteMat.color.set(light ? pal.accent : pal.paper);
    };
    // theme flips: the loop picks the new palette up by itself; a still frame (reduced motion) needs a redraw
    paintRef.current = () => render(0);

    // ---------- camera rig ----------
    const target = new THREE.Vector3();
    const setCamera = (intro: number, p: number) => {
      const k = easeInOut(intro);
      const flat = Math.min(1, p * 1.6);
      const radius = (mobile ? 23 : 17) * lerp(1.4, 1, k) + flat * 2;
      const polar = THREE.MathUtils.degToRad(lerp(24, mobile ? 52 : 52, k) - flat * 30);
      const azim = lerp(0.5, 0, k) + pointer.sx * 0.06;
      const tilt = pointer.sy * 0.04;
      if (mobile) target.set(0, 3.2, 0.9); // aim above the terrain so it sits in the lower half, under the type
      else target.set(0.6, -0.8, 1.2);
      camera.position.set(
        target.x + radius * Math.sin(polar + tilt) * Math.sin(azim),
        target.y + radius * Math.cos(polar + tilt),
        target.z + radius * Math.sin(polar + tilt) * Math.cos(azim),
      );
      camera.lookAt(target);
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      if (!w || !h) return;
      const nowMobile = mobileNow();
      if (nowMobile !== mobile) {
        mobile = nowMobile;
        buildGrid();
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(uniforms.uRes.value);
      uniforms.uMobile.value = mobile ? 1 : 0;
      camera.aspect = w / h;
      camera.fov = mobile ? 50 : 38;
      camera.updateProjectionMatrix();
      lineMats.forEach((m) => m.resolution.set(w, h));
      if (!learners.length && reduced) spawnHigh(0);
      render(0);
    };

    // ---------- one frame ----------
    const pos = new THREE.Vector3();
    let painted: ReturnType<typeof palette> | null = null;
    function render(dt: number) {
      // palette() returns a new object right after data-theme flips; recolour in this same frame,
      // otherwise the view-transition snapshot catches one frame of the old theme (the white flash)
      const pal = palette();
      if (pal !== painted) {
        painted = pal;
        paint();
      }
      const p = progress?.get() ?? 0;
      const fade = 1 - Math.min(1, p * 1.4);
      const intro = reduced ? 3 : introT;

      // entrance curves: terrain rises 0.2–2.4 s, contours spread 0–2.6 s
      const rise = reduced ? 1 : easeOut((intro - 0.2) / 2.2);
      heightScale = rise * (1 - 0.75 * Math.min(1, p * 1.6));
      uniforms.uReveal.value = reduced ? 1.2 : easeOut(intro / 2.6) * 1.2;
      uniforms.uFade.value = fade;

      // terrain heights + contour range
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const la = lossAttr.array as Float32Array;
      let nlo = Infinity, nhi = -Infinity;
      for (let i = 0, n = posAttr.count; i < n; i++) {
        const u = arr[i * 3] / W + 0.5;
        const v = arr[i * 3 + 2] / D + 0.5;
        const z = f(u, v);
        la[i] = z;
        arr[i * 3 + 1] = z * H * heightScale;
        if (z < nlo) nlo = z;
        if (z > nhi) nhi = z;
      }
      lo = nlo;
      hi = nhi;
      uniforms.uLo.value = lo;
      uniforms.uHi.value = hi;
      posAttr.needsUpdate = true;
      lossAttr.needsUpdate = true;
      geo.computeVertexNormals();
      // the reveal starts at the deepest point of the map
      if (introT < 0.05) {
        let bi = 0;
        for (let i = 0; i < la.length; i++) if (la[i] < la[bi]) bi = i;
        uniforms.uCenter.value.set(arr[bi * 3] / W + 0.5, arr[bi * 3 + 2] / D + 0.5);
      }

      // learners
      let lossNow = 0;
      for (const L of learners) {
        if (dt > 0 && !L.landed) {
          // falling: gravity + a small bounce, ripple on first touch
          L.dropV -= 14 * dt;
          L.drop += L.dropV * dt;
          if (L.drop <= 0) {
            if (L.dropV < -2.2) {
              if (L.trail.length === 0 && L.dropV < -4) land(L);
              L.dropV = -L.dropV * 0.38;
              L.drop = 0;
            } else {
              L.drop = 0;
              L.landed = true;
            }
          }
        }
        if (dt > 0 && L.landed) {
          for (let s = 0; s < 2; s++) {
            const e = 0.003;
            const gu = (f(L.u + e, L.v) - f(L.u - e, L.v)) / (2 * e);
            const gv = (f(L.u, L.v + e) - f(L.u, L.v - e)) / (2 * e);
            // step in world space (u spans W, v spans D), so the descent is isotropic on screen
            const k = 0.00045 * dt * 60;
            L.vu = 0.9 * L.vu - (gu * k) / (AR * AR);
            L.vv = 0.9 * L.vv - gv * k;
            const sp = Math.hypot(L.vu * AR, L.vv);
            const max = 0.0045;
            if (sp > max) {
              L.vu *= max / sp;
              L.vv *= max / sp;
            }
            L.u = Math.min(0.97, Math.max(0.03, L.u + L.vu));
            L.v = Math.min(0.97, Math.max(0.03, L.v + L.vv));
          }
          L.still = Math.hypot(L.vu * AR, L.vv) < 0.00006 ? L.still + dt : 0;
          step++;
        }
        if (L.landed && dt > 0) {
          L.trail.push(L.u, L.v);
          if (L.trail.length > TRAIL * 2) L.trail.splice(0, 2);
        }
        lossNow = Math.max(0, (f(L.u, L.v) - lo) / (hi - lo || 1));

        toWorld(L.u, L.v, pos, 0.16 + L.drop);
        L.ball.position.copy(pos);
        L.halo.position.copy(pos);
        const pulse = 1 + 0.22 * Math.sin(t * 4 + L.born);
        L.halo.scale.setScalar(1.3 * pulse);
        L.ball.visible = L.halo.visible = fade > 0.02;

        // trail drapes over the (moving) surface; colour fades into the ground instead of alpha
        const n = L.trail.length / 2;
        if (n >= 2) {
          const pts = new Float32Array(n * 3);
          const cols = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            toWorld(L.trail[i * 2], L.trail[i * 2 + 1], pos, 0.03);
            pts[i * 3] = pos.x;
            pts[i * 3 + 1] = pos.y;
            pts[i * 3 + 2] = pos.z;
            tmpCol.copy(colInk).lerp(colAccent, Math.pow(i / (n - 1), 0.8) * fade);
            cols[i * 3] = tmpCol.r;
            cols[i * 3 + 1] = tmpCol.g;
            cols[i * 3 + 2] = tmpCol.b;
          }
          const lg = new LineGeometry();
          lg.setPositions(pts);
          lg.setColors(cols);
          L.line.geometry.dispose();
          L.line.geometry = lg;
          L.line.computeLineDistances();
          L.line.visible = true;
        }
      }

      // landing rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const R = rings[i];
        const age = t - R.t0;
        const m = R.mesh.material as THREE.MeshBasicMaterial;
        if (age > 1.4) {
          scene.remove(R.mesh);
          m.dispose();
          rings.splice(i, 1);
          continue;
        }
        R.mesh.scale.setScalar(0.1 + age * 2.2);
        m.opacity = (1 - age / 1.4) ** 2 * 0.8 * fade;
      }
      while (ripples.length && t - ripples[0].t0 > 3) ripples.shift();

      // dust drifts up and wraps
      if (dt > 0) {
        for (let i = 0; i < MOTES; i++) {
          motePos[i * 3 + 1] += dt * 0.12;
          motePos[i * 3] += Math.sin(t * 0.3 + moteSeed[i]) * dt * 0.05;
          if (motePos[i * 3 + 1] > 3.6) motePos[i * 3 + 1] = 0.3;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }
      moteMat.opacity = (reduced ? 1 : easeOut((intro - 1) / 2)) * 0.55 * fade;

      // converged and nobody steering? start a fresh learner from high ground
      if (dt > 0 && !pointer.on && learners.length) {
        if (learners.every((L) => L.still > 1.4)) {
          learners.slice(0, -1).forEach(removeLearner);
          learners[0].still = 0;
          spawnHigh();
        }
      }

      setCamera(Math.min(1, intro / 3), p);
      renderer.render(scene, camera);
      if (dt > 0 && frame % 8 === 0) statsRef.current?.({ step, loss: lossNow, learners: learners.length });
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      t += dt;
      frame++;
      if (startRef.current) introT += dt;
      // first learner drops in once the terrain has mostly risen
      if (!firstDropped && introT > 1.9) {
        firstDropped = true;
        spawnHigh(3.4);
      }
      pointer.well += ((pointer.on ? 1 : 0) - pointer.well) * Math.min(1, dt * 3);
      pointer.sx += (pointer.mx - pointer.sx) * Math.min(1, dt * 2);
      pointer.sy += (pointer.my - pointer.sy) * Math.min(1, dt * 2);
      render(dt);
    };

    // ---------- input ----------
    const groundUV = (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(ground, hit)) return null;
      const u = hit.x / W + 0.5, v = hit.z / D + 0.5;
      const inside = clientY >= r.top && clientY <= r.bottom && u > 0.02 && u < 0.98 && v > 0.02 && v < 0.98;
      return { u, v, inside };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer.mx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.my = (e.clientY / window.innerHeight) * 2 - 1;
      const g = groundUV(e.clientX, e.clientY);
      pointer.on = !!g && g.inside && (progress?.get() ?? 0) < 0.3 && introT > 2.5;
      if (g) {
        pointer.u = g.u;
        pointer.v = g.v;
      }
    };
    const onLeave = () => {
      pointer.on = false;
      pointer.mx = pointer.my = 0;
    };
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('a,button,input,[role="dialog"]')) return; // never steal real clicks
      const g = groundUV(e.clientX, e.clientY);
      if (g?.inside && (progress?.get() ?? 0) < 0.3) addLearner(g.u, g.v, 2.6);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    paint();
    if (!reduced) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      window.addEventListener('click', onClick);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('click', onClick);
      [...learners].forEach(removeLearner);
      rings.forEach((R) => (R.mesh.material as THREE.Material).dispose());
      geo.dispose();
      terrainMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      haloMat.dispose();
      ringGeo.dispose();
      glow.dispose();
      renderer.dispose();
      paintRef.current = () => {};
    };
  }, [reduced, progress]);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}
