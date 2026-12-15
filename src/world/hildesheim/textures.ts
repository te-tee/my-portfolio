/**
 * Hildesheim's surfaces, generated at load time: snowy cobbles, snow on roof tiles, lime plaster,
 * sandstone ashlar, carved and painted beam friezes, and small-paned windows lit from inside.
 */
import * as THREE from 'three';
import { makePBR } from '../core/textures';
import { fbm, rng, smooth } from '../core/noise';

/** Basalt cobbles in offset rows, snow lying in drifts and in every joint. One tile is about 2.5 m. */
export function cobbleSnow(size = 512) {
  const n = 10;
  const r = rng(33);
  const tones = Array.from({ length: n * n * 2 }, () => 0.3 + r() * 0.16);
  return makePBR(size, (u, v) => {
    const row = Math.floor(v * n);
    const off = (row % 2) * 0.5 + ((row * 7) % 3) * 0.13;
    const cu = u * n + off;
    const col = Math.floor(cu);
    const fx = cu - col;
    const fy = v * n - row;
    const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
    const stone = smooth(0.02, 0.16, edge);
    const tone = tones[(((row % n) * n + (((col % n) + n) % n)) % tones.length)] * (0.85 + fbm(u, v, 24, 3, 5) * 0.3);
    // drifts of snow, thin where people walk; snow always fills the joints
    const drift = smooth(0.5, 0.8, fbm(u, v, 4, 4, 71)) * 0.35;
    const dust = smooth(0.45, 0.75, fbm(u, v, 18, 3, 13)) * 0.5;
    const snow = Math.max((1 - stone) * 0.55, Math.min(1, drift + dust));
    const s = 0.88 + fbm(u, v, 40, 2, 3) * 0.1;
    const l = tone * (1 - snow) + s * snow;
    return { r: l * (snow > 0.5 ? 0.97 : 1.0), g: l * (snow > 0.5 ? 0.99 : 0.98), b: l * (snow > 0.5 ? 1.04 : 0.96), h: stone * 0.5 * (1 - drift) + snow * 0.55, rough: 0.55 * (1 - snow) + 0.88 * snow };
  }, 3);
}

/** Snow lying on a tiled roof: white, the tile courses just showing as soft ridges. */
export function roofSnow(size = 256) {
  return makePBR(size, (u, v) => {
    const course = Math.abs(((v * 8) % 1) - 0.5) * 2;
    const ridge = smooth(0.75, 1, course) * 0.4;
    const n = fbm(u, v, 6, 4, 41);
    const l = 0.86 + n * 0.1 - ridge * 0.08;
    return { r: l * 0.97, g: l * 0.99, b: l * 1.03, h: n * 0.5 + (1 - ridge) * 0.4, rough: 0.9 };
  }, 2);
}

/** Smooth lime plaster between the timbers: neutral, tinted per house. */
export function limePlaster(size = 256) {
  return makePBR(size, (u, v) => {
    const m = fbm(u, v, 5, 4, 7);
    const f = fbm(u, v, 40, 2, 9);
    const l = 0.86 + m * 0.1 + f * 0.04;
    return { r: l, g: l, b: l, h: m * 0.4 + f * 0.3, rough: 0.95 };
  }, 1.5);
}

/** Sandstone ashlar: courses of dressed blocks with fine mortar joints and weathering. One tile is 2.4 m. */
export function ashlar(size = 512) {
  const r = rng(51);
  const tones = Array.from({ length: 64 }, () => 0.62 + r() * 0.14);
  return makePBR(size, (u, v) => {
    const rows = 8;
    const row = Math.floor(v * rows);
    const cols = 4;
    const cu = u * cols + (row % 2) * 0.5;
    const col = Math.floor(cu);
    const fx = cu - col;
    const fy = v * rows - row;
    const joint = 1 - smooth(0.0, 0.035, Math.min(fx * 0.5, (1 - fx) * 0.5, fy, 1 - fy));
    const tone = tones[(row * cols + (((col % cols) + cols) % cols)) % 64];
    const w = fbm(u, v, 10, 4, 61);
    const grime = smooth(0.55, 0.8, fbm(u, v, 3, 3, 17)) * 0.25;
    const l = tone * (0.85 + w * 0.25) * (1 - joint * 0.35) * (1 - grime);
    return { r: l * 1.04, g: l * 0.97, b: l * 0.86, h: (1 - joint) * 0.6 + w * 0.2, rough: 0.9 };
  }, 2.5);
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * A carved sill beam, as on Hildesheim's guild houses: fan rosettes in a row, picked out in ochre,
 * oxblood and green on dark oak, a rope moulding above and below. One repeat is one rosette.
 */
export function frieze() {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#3b2416';
    g.fillRect(0, 0, 256, 128);
    // rope mouldings
    for (const y of [10, 118]) {
      g.fillStyle = '#c99a45';
      g.fillRect(0, y - 5, 256, 10);
      g.strokeStyle = '#5a3a1c';
      g.lineWidth = 3;
      for (let x = -10; x < 270; x += 12) {
        g.beginPath();
        g.moveTo(x, y - 5);
        g.lineTo(x + 8, y + 5);
        g.stroke();
      }
    }
    // the fan rosette: a half wheel of painted rays
    const cx = 128;
    const cy = 104;
    const R = 78;
    const rays = 11;
    for (let i = 0; i < rays; i++) {
      const a0 = Math.PI + (i / rays) * Math.PI;
      const a1 = Math.PI + ((i + 1) / rays) * Math.PI;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, R, a0 + 0.03, a1 - 0.03);
      g.closePath();
      g.fillStyle = ['#b8452e', '#d9a441', '#3f6b4a'][i % 3];
      g.fill();
    }
    g.beginPath();
    g.arc(cx, cy, R * 0.32, Math.PI, 0);
    g.fillStyle = '#e8cf8a';
    g.fill();
    g.strokeStyle = '#2a170d';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, cy, R, Math.PI, 0);
    g.stroke();
    // little leaves between the rosettes
    for (const x of [8, 248]) {
      g.fillStyle = '#3f6b4a';
      g.beginPath();
      g.ellipse(x, 70, 10, 24, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/**
 * A small-paned window: oak frame, cross mullion, leaded panes. Lit, the panes glow warm through a
 * curtain; the frame stays dark. Used as the colour map and, for lit windows, as the glow map too.
 */
export function windowTex(lit: boolean, seed = 1) {
  const r = rng(seed);
  return canvasTex(128, 192, (g) => {
    if (lit) {
      const gr = g.createRadialGradient(64, 120, 10, 64, 110, 120);
      gr.addColorStop(0, '#ffd59a');
      gr.addColorStop(0.6, '#f2a45a');
      gr.addColorStop(1, '#8a4a22');
      g.fillStyle = gr;
    } else {
      const gr = g.createLinearGradient(0, 0, 0, 192);
      gr.addColorStop(0, '#2a3550');
      gr.addColorStop(1, '#141a28');
      g.fillStyle = gr;
    }
    g.fillRect(0, 0, 128, 192);
    if (lit) {
      // curtains drawn to the sides, a lamp or a plant on the sill
      g.fillStyle = r() < 0.5 ? 'rgba(160,60,40,0.55)' : 'rgba(230,220,190,0.5)';
      g.fillRect(8, 8, 26, 176);
      g.fillRect(94, 8, 26, 176);
      if (r() < 0.5) {
        g.fillStyle = 'rgba(70,40,20,0.8)';
        g.fillRect(52, 150, 24, 30);
        g.fillStyle = 'rgba(255,240,200,0.9)';
        g.beginPath();
        g.arc(64, 140, 12, 0, Math.PI * 2);
        g.fill();
      }
    }
    // leaded panes
    g.strokeStyle = lit ? 'rgba(60,30,10,0.55)' : 'rgba(120,140,170,0.35)';
    g.lineWidth = 2;
    for (let x = 16; x < 128; x += 16) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 192);
      g.stroke();
    }
    for (let y = 16; y < 192; y += 20) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(128, y);
      g.stroke();
    }
    // oak frame and cross mullion
    g.fillStyle = '#2a1a10';
    g.fillRect(0, 0, 128, 8);
    g.fillRect(0, 184, 128, 8);
    g.fillRect(0, 0, 8, 192);
    g.fillRect(120, 0, 8, 192);
    g.fillRect(60, 0, 8, 192);
    g.fillRect(0, 70, 128, 8);
  });
}

/** Warm light spilling out of a market stall: goods on shelves, lit from above. */
export function stallFront(seed: number) {
  const r = rng(seed);
  return canvasTex(256, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#ffcf8a');
    gr.addColorStop(1, '#a0582a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 128);
    for (const y of [44, 92]) {
      g.fillStyle = '#5a3418';
      g.fillRect(0, y, 256, 5);
      for (let x = 4; x < 252; ) {
        const w = 8 + r() * 16;
        const h = 10 + r() * 24;
        g.fillStyle = `hsl(${Math.floor(r() * 360)},${45 + r() * 35}%,${40 + r() * 25}%)`;
        if (r() < 0.4) {
          g.beginPath();
          g.arc(x + w / 2, y - h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
          g.fill();
        } else g.fillRect(x, y - h, w, h);
        x += w + 2 + r() * 4;
      }
    }
  });
}

/** Painted board over a stall. */
export function stallSign(text: string, bg: string, fg: string) {
  return canvasTex(256, 64, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(5, 5, 246, 54);
    g.fillStyle = fg;
    g.font = 'bold 30px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 34);
  });
}

/** A clock face for the town hall. */
export function clockFace() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#1f2b3a';
    g.beginPath();
    g.arc(64, 64, 62, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#d9b35a';
    g.lineWidth = 5;
    g.stroke();
    g.fillStyle = '#d9b35a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(64 + Math.sin(a) * 48 - 3, 64 - Math.cos(a) * 48 - 3, 6, 6);
    }
    // a quarter to five
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(64, 64);
    g.lineTo(64 + Math.sin((4.75 / 12) * Math.PI * 2) * 30, 64 - Math.cos((4.75 / 12) * Math.PI * 2) * 30);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(64, 64);
    g.lineTo(64 + Math.sin(0.75 * Math.PI * 2) * 44, 64 - Math.cos(0.75 * Math.PI * 2) * 44);
    g.stroke();
  });
}

/** Big soft drifts of snow across the square, sampled in world space (one tile is about 48 m). */
export function driftMap(size = 256) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const v = fbm(x / size, y / size, 5, 5, 404);
      data[i] = data[i + 1] = data[i + 2] = Math.round(v * 255);
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
