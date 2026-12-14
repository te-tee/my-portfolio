/** One canvas atlas of shop signs (Burmese and English), so every sign on the street shares one material. */
import * as THREE from 'three';
import { rng } from '../core/noise';

export type SignRect = { u0: number; v0: number; u1: number; v1: number; aspect: number };

const SIGNS: { my?: string; en: string; bg: string; fg: string; accent?: string }[] = [
  { my: 'ရွှေမြန်မာ', en: 'SHWE MYANMAR TEA HOUSE', bg: '#b3261e', fg: '#ffe9b8', accent: '#f2c14e' },
  { my: 'လက်ဖက်ရည်ဆိုင်', en: 'TEA SHOP · SINCE 1962', bg: '#f4efe2', fg: '#1d3c78', accent: '#c0392b' },
  { my: 'ဆေးဆိုင်', en: 'CITY PHARMACY', bg: '#0f7a4a', fg: '#ffffff', accent: '#e8f5e9' },
  { my: 'စာအုပ်ဆိုင်', en: 'BOOK STORE', bg: '#1e3a5f', fg: '#ffe7a3' },
  { my: 'ရွှေဆိုင်', en: 'GOLD & JEWELLERY', bg: '#6d0f12', fg: '#f6c453', accent: '#f6c453' },
  { my: 'ထမင်းဆိုင်', en: 'RICE & CURRY', bg: '#f2b632', fg: '#3b1d0e' },
  { my: 'မုန့်ဟင်းခါး', en: 'MOHINGA', bg: '#ffffff', fg: '#b71c1c', accent: '#1565c0' },
  { my: 'ဖုန်းဆိုင်', en: 'MOBILE PHONES & SIM', bg: '#1565c0', fg: '#ffffff', accent: '#ffd54f' },
  { my: 'အထည်ဆိုင်', en: 'TEXTILES', bg: '#4a2c6f', fg: '#fbe9e7' },
  { my: 'ကော်ဖီ', en: 'COFFEE', bg: '#2b1b14', fg: '#f3d9b1', accent: '#c58b4b' },
  { en: 'GOLDEN LAND HOTEL', bg: '#16302b', fg: '#e8c872', accent: '#e8c872' },
  { en: 'YANGON PRINTING WORKS', bg: '#efe6d2', fg: '#3a2a1a' },
];
export const PLAQUES = ['1924', '1931', '1908', '1936', '1919', '1927'];

export async function loadMyanmarFont(base: string) {
  try {
    const f = new FontFace('WorldMyanmar', `url(${base}/world/fonts/NotoSansMyanmar-Bold.woff2)`, { weight: '700' });
    await f.load();
    document.fonts.add(f);
    return true;
  } catch {
    return false;
  }
}

/** Builds the atlas: 12 shop signs (512×128 cells) + 6 date plaques (256×128 cells). */
export function signAtlas() {
  const W = 2048;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const r = rng(5);
  const shops: SignRect[] = [];
  const plaques: SignRect[] = [];
  const cw = 512;
  const ch = 128;
  SIGNS.forEach((s, i) => {
    const x = (i % 4) * cw;
    const y = Math.floor(i / 4) * ch;
    g.fillStyle = s.bg;
    g.fillRect(x, y, cw, ch);
    if (s.accent) {
      g.strokeStyle = s.accent;
      g.lineWidth = 5;
      g.strokeRect(x + 8, y + 8, cw - 16, ch - 16);
    }
    g.fillStyle = s.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (s.my) {
      g.font = `700 50px WorldMyanmar, "Myanmar Text", "Myanmar Sangam MN", sans-serif`;
      g.fillText(s.my, x + cw / 2, y + ch * 0.42, cw - 40);
      g.font = `700 20px "Helvetica Neue", Arial, sans-serif`;
      g.fillText(s.en, x + cw / 2, y + ch * 0.8, cw - 40);
    } else {
      g.font = `700 40px Georgia, "Times New Roman", serif`;
      g.fillText(s.en, x + cw / 2, y + ch / 2, cw - 40);
    }
    // weathering: grime and fading
    for (let k = 0; k < 90; k++) {
      g.fillStyle = `rgba(30,20,10,${r() * 0.06})`;
      const gx = x + r() * cw;
      const gy = y + r() * ch;
      g.fillRect(gx, gy, 2 + r() * 50, 1 + r() * 8);
    }
    const grad = g.createLinearGradient(0, y, 0, y + ch);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = grad;
    g.fillRect(x, y, cw, ch);
    shops.push({ u0: x / W, v0: 1 - (y + ch) / H, u1: (x + cw) / W, v1: 1 - y / H, aspect: cw / ch });
  });
  PLAQUES.forEach((d, i) => {
    const x = i * 256;
    const y = 512;
    g.fillStyle = '#d9cdb6';
    g.fillRect(x, y, 256, 128);
    g.strokeStyle = '#8c7a5c';
    g.lineWidth = 6;
    g.strokeRect(x + 10, y + 10, 236, 108);
    g.fillStyle = '#5b4a32';
    g.font = `700 64px Georgia, "Times New Roman", serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(d, x + 128, y + 68);
    plaques.push({ u0: x / W, v0: 1 - (y + 128) / H, u1: (x + 256) / W, v1: 1 - y / H, aspect: 2 });
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, shops, plaques };
}

/** A plane mapped to one atlas rect, facing +z. */
export function signPlane(w: number, h: number, r: SignRect) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? r.u1 : r.u0, uv.getY(i) ? r.v1 : r.v0);
  return g;
}
