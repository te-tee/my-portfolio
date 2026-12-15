/** Painted anime sky: deep blue zenith, warm sunset band, a soft sun with a wide glow, and cumulus cards. */
import * as THREE from 'three';
import { rng } from '../core/noise';

export function skyDome(sunDir: THREE.Vector3) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir },
      uZenith: { value: new THREE.Color('#2f6fd0') },
      uMid: { value: new THREE.Color('#8cc3ef') },
      uHorizon: { value: new THREE.Color('#ffd9b0') },
      uSunset: { value: new THREE.Color('#ff9a5c') },
      uPink: { value: new THREE.Color('#f7b6b8') },
      uSun: { value: new THREE.Color('#fff4d6') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir, uZenith, uMid, uHorizon, uSunset, uPink, uSun;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float y = max(d.y, -0.05);
        float s = max(dot(d, uSunDir), 0.0);
        vec3 col = mix(uMid, uZenith, smoothstep(0.08, 0.75, y));
        // warm band near the horizon, strongest towards the sun, pink away from it
        vec3 band = mix(uPink, mix(uHorizon, uSunset, pow(s, 3.0)), smoothstep(-0.2, 0.7, dot(d.xz / max(length(d.xz), 1e-4), normalize(uSunDir.xz))));
        col = mix(col, band, (1.0 - smoothstep(0.0, 0.28, y)) * 0.92);
        col += uSunset * pow(s, 8.0) * 0.35 + uSun * pow(s, 90.0) * 0.5;
        col = mix(col, uSun * 2.2, smoothstep(0.9993, 0.9997, s));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), mat);
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

/**
 * One sunset cumulus drawn as overlapping sphere-shaded puffs: lavender tops in shade, peach and gold
 * undersides and rims where the low sun catches them.
 */
function cloudTexture(seed: number, sunScreen: THREE.Vector2, w = 640, h = 384) {
  const r = rng(seed);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  type Puff = { x: number; y: number; rad: number };
  const puffs: Puff[] = [];
  const n = 90 + Math.floor(r() * 40);
  const base = h * 0.78;
  for (let i = 0; i < n; i++) {
    const t = r();
    const bump = Math.sin(t * Math.PI) ** 0.8;
    const rad = h * (0.035 + r() * 0.05 + bump * 0.07);
    const x = w * (0.12 + 0.76 * t);
    const y = Math.min(base - rad * 0.4, base - bump * h * (0.25 + r() * 0.35) + r() * h * 0.08);
    puffs.push({ x, y, rad });
  }
  // draw from the top down so lower puffs overlap upper ones, like a towering cumulus seen from below
  puffs.sort((a, b) => a.y - b.y);
  g.filter = 'blur(1.5px)';
  const lx = sunScreen.x;
  const ly = sunScreen.y;
  for (const p of puffs) {
    const vertical = (p.y - h * 0.2) / (h * 0.6);
    const lit = Math.max(0, Math.min(1, 0.25 + vertical * 0.75));
    const hi = `rgba(${255},${Math.round(214 + 30 * (1 - lit))},${Math.round(178 + 60 * (1 - lit))},1)`;
    const mid = `rgba(${Math.round(226 - 20 * (1 - lit))},${Math.round(196 - 10 * (1 - lit))},${Math.round(214 + 10 * (1 - lit))},1)`;
    const lo = `rgba(${Math.round(186 + 30 * lit)},${Math.round(176 + 14 * lit)},${Math.round(206)},1)`;
    const grad = g.createRadialGradient(p.x + lx * p.rad * 0.45, p.y + ly * p.rad * 0.45, p.rad * 0.05, p.x, p.y, p.rad * 1.02);
    grad.addColorStop(0, hi);
    grad.addColorStop(0.7, mid);
    grad.addColorStop(1, lo);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(p.x, p.y, p.rad, 0, Math.PI * 2);
    g.fill();
  }
  // flat, darker base and a soft fade at the bottom
  const img = g.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    const fade = y > base ? Math.max(0, 1 - (y - base) / (h * 0.06)) : 1;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      img.data[i + 3] = img.data[i + 3] * fade;
    }
  }
  g.putImageData(img, 0, 0);
  // golden rim on the sun-facing silhouette: draw a shifted copy behind in gold
  const rim = document.createElement('canvas');
  rim.width = w;
  rim.height = h;
  const rg = rim.getContext('2d')!;
  rg.filter = 'blur(2px)';
  rg.drawImage(c, lx * 5, ly * 5);
  rg.globalCompositeOperation = 'source-in';
  rg.fillStyle = 'rgb(255,214,150)';
  rg.fillRect(0, 0, w, h);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const og = out.getContext('2d')!;
  og.drawImage(rim, 0, 0);
  og.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Cloud cards placed on a ring far away, each facing the centre. */
export function clouds(sunDir: THREE.Vector3) {
  const g = new THREE.Group();
  const sunAz = Math.atan2(sunDir.x, -sunDir.z);
  const specs = [
    { az: -0.62, el: 0.06, size: 1500, seed: 3 },
    { az: 0.55, el: 0.08, size: 1700, seed: 5 },
    { az: -1.2, el: 0.12, size: 1800, seed: 8 },
    { az: 1.1, el: 0.05, size: 1200, seed: 13 },
    { az: 0.25, el: 0.2, size: 900, seed: 21 },
    { az: -0.25, el: 0.16, size: 700, seed: 34 },
    { az: 1.6, el: 0.14, size: 1000, seed: 55 },
    { az: -1.8, el: 0.09, size: 900, seed: 89 },
  ];
  for (const s of specs) {
    const az = sunAz + s.az;
    // in the card's own picture, where does the sun sit? (left/right of it, and slightly below)
    const side = Math.sign(-s.az) || 1;
    const sunScreen = new THREE.Vector2(side * 0.9, 0.35).normalize();
    const tex = cloudTexture(s.seed, sunScreen);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.size, s.size * 0.62), mat);
    const R = 3200;
    m.position.set(Math.sin(az) * R * Math.cos(s.el), Math.sin(s.el) * R + s.size * 0.18, -Math.cos(az) * R * Math.cos(s.el));
    m.lookAt(0, m.position.y * 0.6, 0);
    m.renderOrder = -5;
    g.add(m);
  }
  return g;
}
