/**
 * Canvas art for Phyo's room: the meadow painting, the résumé on the desk, the laptop screen and a
 * fallback view for the windows (used only when the street could not be photographed first).
 */
import * as THREE from 'three';
import { rng } from '../core/noise';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

function tex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The painting of the hidden meadow: low sun, far snowy mountains, a river, a lone tree, long grass. */
export function meadowPainting() {
  const W = 768;
  const H = 540;
  const { c, g } = canvas(W, H);
  const r = rng(77);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#5f86b8');
  sky.addColorStop(0.55, '#b9c9d6');
  sky.addColorStop(1, '#f6d7a6');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // sun glow low on the right
  const sun = g.createRadialGradient(W * 0.74, H * 0.5, 4, W * 0.74, H * 0.5, W * 0.45);
  sun.addColorStop(0, 'rgba(255,240,200,0.95)');
  sun.addColorStop(0.15, 'rgba(255,215,150,0.55)');
  sun.addColorStop(1, 'rgba(255,200,140,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);
  // soft painted clouds
  for (let i = 0; i < 14; i++) {
    const x = r() * W;
    const y = H * (0.08 + r() * 0.28);
    const rw = 40 + r() * 110;
    const cg = g.createRadialGradient(x, y, 2, x, y, rw);
    cg.addColorStop(0, 'rgba(255,250,240,0.75)');
    cg.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = cg;
    g.beginPath();
    g.ellipse(x, y, rw, rw * 0.35, 0, 0, Math.PI * 2);
    g.fill();
  }
  // far mountains with snow
  const ridge = (base: number, amp: number, col: string, seed: number) => {
    const rr = rng(seed);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    let y = base;
    for (let x = 0; x <= W; x += 8) {
      y += (rr() - 0.5) * amp;
      y = Math.min(base + amp * 2, Math.max(base - amp * 3, y));
      g.lineTo(x, y);
    }
    g.lineTo(W, H);
    g.fill();
  };
  ridge(H * 0.47, 14, '#8ea3bd', 3);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 9; i++) {
    const x = r() * W;
    const y = H * (0.42 + r() * 0.04);
    g.beginPath();
    g.moveTo(x - 30, y + 14);
    g.lineTo(x, y - 6);
    g.lineTo(x + 30, y + 14);
    g.fill();
  }
  ridge(H * 0.55, 8, '#6f8f87', 5);
  // rolling meadow
  const field = g.createLinearGradient(0, H * 0.55, 0, H);
  field.addColorStop(0, '#7fa65a');
  field.addColorStop(0.5, '#4f8a3e');
  field.addColorStop(1, '#2d5a2c');
  g.fillStyle = field;
  g.beginPath();
  g.moveTo(0, H * 0.6);
  g.bezierCurveTo(W * 0.3, H * 0.54, W * 0.6, H * 0.64, W, H * 0.57);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  // the river, catching the sky
  g.strokeStyle = 'rgba(210,228,240,0.9)';
  g.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    g.lineWidth = 26 - k * 8;
    g.globalAlpha = 0.35 + k * 0.25;
    g.beginPath();
    g.moveTo(W * 0.55, H * 0.6);
    g.bezierCurveTo(W * 0.4, H * 0.7, W * 0.62, H * 0.8, W * 0.36, H);
    g.stroke();
  }
  g.globalAlpha = 1;
  // the lone tree
  const tx = W * 0.27;
  const ty = H * 0.62;
  g.fillStyle = '#3b2a1e';
  g.fillRect(tx - 5, ty - 70, 10, 72);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 52;
    g.fillStyle = `hsl(${100 + r() * 25},${35 + r() * 15}%,${22 + r() * 18}%)`;
    g.beginPath();
    g.arc(tx + Math.cos(a) * d * 1.2, ty - 100 + Math.sin(a) * d * 0.7, 16 + r() * 14, 0, Math.PI * 2);
    g.fill();
  }
  // brush strokes of grass, lit at the tips
  for (let i = 0; i < 900; i++) {
    const x = r() * W;
    const y = H * 0.6 + Math.pow(r(), 0.7) * H * 0.42;
    const len = 4 + (y / H) * 18;
    g.strokeStyle = r() < 0.25 ? `rgba(240,220,140,${0.3 + r() * 0.4})` : `rgba(${30 + r() * 40},${80 + r() * 60},${30 + r() * 30},0.6)`;
    g.lineWidth = 1 + (y / H) * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.3) * 5, y - len);
    g.stroke();
  }
  // canvas weave and a warm varnish
  g.fillStyle = 'rgba(255,210,150,0.08)';
  g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const p = i / 4;
    const weave = ((p % W) % 3 === 0 ? -6 : 0) + (Math.floor(p / W) % 3 === 0 ? -6 : 0) + (r() - 0.5) * 8;
    img.data[i] += weave;
    img.data[i + 1] += weave;
    img.data[i + 2] += weave;
  }
  g.putImageData(img, 0, 0);
  return tex(c);
}

/** One page of a résumé seen from a desk's distance: a name, a rule and lines of text. */
export function resumePage(n: 1 | 2 = 1) {
  const W = 360;
  const H = 510;
  const { c, g } = canvas(W, H);
  const r = rng(n === 1 ? 5 : 9);
  g.fillStyle = '#f6f2e8';
  g.fillRect(0, 0, W, H);
  let y = 60;
  if (n === 1) {
    g.fillStyle = '#1e2a3a';
    g.font = 'bold 30px Georgia, serif';
    g.fillText('Phyo Wai Lin', 30, 58);
    g.fillStyle = '#8a5a2b';
    g.fillRect(30, 72, W - 60, 3);
    g.fillStyle = '#5a5a5a';
    g.font = '14px sans-serif';
    g.fillText('Résumé', 30, 96);
    y = 128;
  }
  for (let s = 0; s < (n === 1 ? 4 : 5); s++) {
    g.fillStyle = '#1e2a3a';
    g.fillRect(30, y, 90 + r() * 40, 9);
    y += 20;
    const k = 3 + Math.floor(r() * 3);
    for (let i = 0; i < k; i++) {
      g.fillStyle = '#9a968e';
      g.fillRect(30, y, (W - 60) * (0.6 + r() * 0.4), 5);
      y += 14;
    }
    y += 16;
  }
  g.fillStyle = '#9a968e';
  g.font = '12px sans-serif';
  g.fillText(`${n} / 2`, W - 52, H - 20);
  return tex(c);
}

/** The laptop: a window onto the next city, Hildesheim's timber-framed houses at dusk. */
export function laptopScreen() {
  const W = 640;
  const H = 400;
  const { c, g } = canvas(W, H);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1d2b4a');
  sky.addColorStop(0.65, '#5d6f9a');
  sky.addColorStop(1, '#e8a87c');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // gabled half-timbered houses
  const r = rng(11);
  let x = -10;
  while (x < W) {
    const w = 70 + r() * 50;
    const h = 120 + r() * 80;
    const base = H - 30;
    g.fillStyle = ['#e9dcc4', '#d8c2a0', '#efe6d6', '#cdb59a'][Math.floor(r() * 4)];
    g.fillRect(x, base - h, w, h);
    g.beginPath();
    g.moveTo(x - 4, base - h);
    g.lineTo(x + w / 2, base - h - w * 0.75);
    g.lineTo(x + w + 4, base - h);
    g.fillStyle = '#6b3a2a';
    g.fill();
    g.strokeStyle = '#4a2a1c';
    g.lineWidth = 5;
    for (let k = 0; k <= 3; k++) {
      g.beginPath();
      g.moveTo(x + (k * w) / 3, base - h);
      g.lineTo(x + (k * w) / 3, base);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(x, base - h / 2);
    g.lineTo(x + w, base - h / 2);
    g.moveTo(x, base - h);
    g.lineTo(x + w / 3, base - h / 2);
    g.moveTo(x + w, base - h);
    g.lineTo(x + (2 * w) / 3, base - h / 2);
    g.stroke();
    g.fillStyle = '#ffd08a';
    for (let k = 0; k < 3; k++) if (r() < 0.6) g.fillRect(x + 10 + k * (w / 3), base - h + 18, w / 3 - 22, 22);
    x += w + 4;
  }
  g.fillStyle = '#2a2420';
  g.fillRect(0, H - 30, W, 30);
  // a title bar, like a window on the desktop
  g.fillStyle = 'rgba(20,22,28,0.85)';
  g.fillRect(0, 0, W, 34);
  g.fillStyle = '#e8e4da';
  g.font = '18px sans-serif';
  g.fillText('Hildesheim', 16, 23);
  g.fillStyle = '#ff6b5e';
  g.beginPath();
  g.arc(W - 20, 17, 6, 0, Math.PI * 2);
  g.fill();
  return tex(c);
}

/** What the windows show if the street could not be photographed: warm sky over shophouse tops. */
export function fallbackView() {
  const W = 1024;
  const H = 576;
  const { c, g } = canvas(W, H);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#8fb2d2');
  sky.addColorStop(0.6, '#f3cf9a');
  sky.addColorStop(1, '#e7a874');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const r = rng(9);
  let x = 0;
  while (x < W) {
    const w = 120 + r() * 120;
    const h = H * (0.35 + r() * 0.3);
    g.fillStyle = ['#d9a06a', '#c98f74', '#a8b79a', '#e2c690'][Math.floor(r() * 4)];
    g.fillRect(x, H - h, w, h);
    g.fillStyle = 'rgba(40,30,25,0.55)';
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) g.fillRect(x + 18 + k * (w / 3), H - h + 30 + j * 70, w / 3 - 36, 40);
    x += w + 2;
  }
  const t = tex(c);
  return t;
}
