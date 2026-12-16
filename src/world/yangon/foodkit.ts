/**
 * Food that reads as food up close: one small painted atlas (broth with noodles and coriander, milk
 * tea, laphet, pastry, fritter crust, fruit skins) used as colour and bump, and shapes with some
 * life in them (pillowy samosas, lumpy fritters, bent bananas, turned bowls and cups). It all merges
 * into a couple of meshes, so it costs a few draw calls and one 1024² texture.
 */
import * as THREE from 'three';
import { rng } from '../core/noise';

export const TILE = {
  broth: 0,
  tea: 1,
  laphet: 2,
  pastry: 3,
  fritter: 4,
  mango: 5,
  orange: 6,
  lime: 7,
  banana: 8,
  crunch: 9,
  greentea: 10,
  gourd: 11,
  rice: 12,
  egg: 13,
  china: 14,
  jasmine: 15,
} as const;
export type Tile = (typeof TILE)[keyof typeof TILE];

const N = 4; // 4 x 4 tiles
const S = 256; // pixels per tile

/** Paint the atlas once. */
export function foodAtlas() {
  const c = document.createElement('canvas');
  c.width = c.height = N * S;
  const g = c.getContext('2d')!;
  const r = rng(4242);
  const at = (i: number) => [(i % N) * S, Math.floor(i / N) * S] as const;
  const speckle = (i: number, n: number, rad: [number, number], cols: string[], alpha = 1) => {
    const [x0, y0] = at(i);
    g.globalAlpha = alpha;
    for (let k = 0; k < n; k++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.beginPath();
      g.arc(x0 + r() * S, y0 + r() * S, rad[0] + r() * (rad[1] - rad[0]), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const fill = (i: number, a: string, b: string, radial = true) => {
    const [x0, y0] = at(i);
    const gr = radial ? g.createRadialGradient(x0 + S / 2, y0 + S / 2, S * 0.05, x0 + S / 2, y0 + S / 2, S * 0.7) : g.createLinearGradient(x0, y0, x0 + S, y0 + S);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillRect(x0, y0, S, S);
  };
  const clip = (i: number, f: () => void) => {
    const [x0, y0] = at(i);
    g.save();
    g.beginPath();
    g.rect(x0, y0, S, S);
    g.clip();
    f();
    g.restore();
  };

  // mohinga from above: fish broth, a tangle of rice noodles, oil beads, coriander, egg, fritter bits
  fill(TILE.broth, '#d58a3a', '#9a5320');
  clip(TILE.broth, () => {
    const [x0, y0] = at(TILE.broth);
    g.lineCap = 'round';
    for (let k = 0; k < 70; k++) {
      g.strokeStyle = `rgba(246,238,214,${0.55 + r() * 0.4})`;
      g.lineWidth = 2 + r() * 2.5;
      g.beginPath();
      let x = x0 + S * (0.2 + r() * 0.6);
      let y = y0 + S * (0.2 + r() * 0.6);
      g.moveTo(x, y);
      let a = r() * Math.PI * 2;
      for (let s = 0; s < 8; s++) {
        a += (r() - 0.5) * 1.3;
        x += Math.cos(a) * 14;
        y += Math.sin(a) * 14;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    speckle(TILE.broth, 90, [1.5, 4], ['rgba(255,190,90,0.8)', 'rgba(255,214,140,0.7)']);
    speckle(TILE.broth, 70, [1.5, 3.5], ['#3f8a2a', '#5aa63a', '#2f6e22']);
    // half a boiled egg and pieces of split-pea fritter
    g.fillStyle = '#f7f3e6';
    g.beginPath();
    g.ellipse(x0 + S * 0.66, y0 + S * 0.36, 26, 20, 0.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f2b83a';
    g.beginPath();
    g.arc(x0 + S * 0.66, y0 + S * 0.36, 11, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 5; k++) {
      g.fillStyle = ['#b06a26', '#c98a3a', '#8e5420'][k % 3];
      g.save();
      g.translate(x0 + S * (0.25 + r() * 0.3), y0 + S * (0.55 + r() * 0.25));
      g.rotate(r() * 3);
      g.fillRect(-14, -9, 28, 18);
      g.restore();
    }
  });

  // milk tea: caramel with a pale swirl of foam
  fill(TILE.tea, '#d9a978', '#a8703e');
  clip(TILE.tea, () => {
    const [x0, y0] = at(TILE.tea);
    g.strokeStyle = 'rgba(248,232,205,0.55)';
    g.lineWidth = 6;
    g.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.15) {
      const rr = 8 + a * 9;
      g.lineTo(x0 + S / 2 + Math.cos(a) * rr, y0 + S / 2 + Math.sin(a) * rr * 0.9);
    }
    g.stroke();
    speckle(TILE.tea, 60, [1, 3], ['rgba(250,236,210,0.6)']);
  });

  // laphet: dark, glossy, shredded fermented leaves
  fill(TILE.laphet, '#55652a', '#2f3a16');
  clip(TILE.laphet, () => {
    const [x0, y0] = at(TILE.laphet);
    for (let k = 0; k < 260; k++) {
      g.strokeStyle = ['#6b7c32', '#3d4a1c', '#7e8a3a', '#2a3312'][k % 4];
      g.lineWidth = 2 + r() * 3;
      const x = x0 + r() * S;
      const y = y0 + r() * S;
      const a = r() * Math.PI;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * 10 + 5, y + Math.sin(a) * 10, x + Math.cos(a) * 22, y + Math.sin(a) * 22);
      g.stroke();
    }
    speckle(TILE.laphet, 40, [1, 2.5], ['rgba(255,255,220,0.35)']);
  });

  // samosa pastry: golden, blistered, darker at the edges and folds
  fill(TILE.pastry, '#e7b25a', '#a86a24');
  speckle(TILE.pastry, 420, [1.5, 5], ['rgba(250,214,140,0.55)', 'rgba(160,96,30,0.45)', 'rgba(255,232,170,0.5)']);
  speckle(TILE.pastry, 60, [0.8, 1.6], ['rgba(90,50,20,0.6)']);

  // fritter crust: rough, deep brown, crumbs and bits of onion
  fill(TILE.fritter, '#c27a2c', '#7a4214');
  speckle(TILE.fritter, 700, [1.5, 4.5], ['rgba(222,150,62,0.6)', 'rgba(110,58,18,0.6)', 'rgba(240,190,100,0.45)']);
  speckle(TILE.fritter, 40, [2, 4], ['rgba(250,240,200,0.7)']);

  // mango: yellow going to orange, a green blush near the stem, fine dots
  {
    const [x0, y0] = at(TILE.mango);
    const gr = g.createLinearGradient(x0, y0, x0, y0 + S);
    gr.addColorStop(0, '#8fae3a');
    gr.addColorStop(0.35, '#f2c02a');
    gr.addColorStop(1, '#ec8a24');
    g.fillStyle = gr;
    g.fillRect(x0, y0, S, S);
    speckle(TILE.mango, 300, [0.6, 1.4], ['rgba(120,90,20,0.45)']);
  }
  // orange: pores
  fill(TILE.orange, '#f39a2c', '#d8701c');
  speckle(TILE.orange, 1400, [0.8, 1.8], ['rgba(190,90,10,0.4)', 'rgba(255,190,90,0.4)']);
  // lime
  fill(TILE.lime, '#8fbf3a', '#4f8a22');
  speckle(TILE.lime, 1400, [0.8, 1.8], ['rgba(60,110,20,0.45)', 'rgba(190,230,110,0.35)']);
  // banana: yellow with brown streaks and a dark tip
  {
    const [x0, y0] = at(TILE.banana);
    const gr = g.createLinearGradient(x0, y0, x0 + S, y0);
    gr.addColorStop(0, '#4a3a1a');
    gr.addColorStop(0.06, '#c9b83a');
    gr.addColorStop(0.2, '#f2d84a');
    gr.addColorStop(0.9, '#e8cc3a');
    gr.addColorStop(1, '#6a8a2a');
    g.fillStyle = gr;
    g.fillRect(x0, y0, S, S);
    clip(TILE.banana, () => {
      for (let k = 0; k < 14; k++) {
        g.fillStyle = 'rgba(110,70,20,0.35)';
        g.fillRect(x0 + r() * S, y0 + r() * S, 12 + r() * 30, 2 + r() * 2);
      }
      speckle(TILE.banana, 50, [1, 3], ['rgba(90,55,15,0.5)']);
    });
  }
  // the crunchy bits for laphet: peanuts, fried beans, garlic chips, sesame
  fill(TILE.crunch, '#d6ae62', '#a8783a');
  speckle(TILE.crunch, 260, [3, 7], ['#e8c98a', '#b8762e', '#f4e6c2', '#8a4a22', '#d9a24a']);
  speckle(TILE.crunch, 200, [0.8, 1.5], ['#fff8e6']);
  // green tea: pale yellow-green, a few leaf bits
  fill(TILE.greentea, '#d8cf7a', '#a89a3a');
  speckle(TILE.greentea, 30, [1, 2.5], ['rgba(90,100,30,0.6)']);
  // gourd fritter: pale batter over green
  fill(TILE.gourd, '#d9a84e', '#a8782e');
  speckle(TILE.gourd, 300, [2, 5], ['rgba(140,170,80,0.5)', 'rgba(240,200,120,0.5)']);
  // rice / noodles in a heap
  fill(TILE.rice, '#f6f1e2', '#e2d9c0');
  speckle(TILE.rice, 900, [1, 2.4], ['rgba(255,255,255,0.8)', 'rgba(200,190,160,0.5)']);
  // egg white and yolk (for halved eggs)
  fill(TILE.egg, '#f8c84a', '#f6f1e4');
  // glazed china: faint crazing and a blue rim line near the top of the tile
  {
    const [x0, y0] = at(TILE.china);
    g.fillStyle = '#f4f1ea';
    g.fillRect(x0, y0, S, S);
    g.fillStyle = '#3a5aa0';
    g.fillRect(x0, y0 + S * 0.88, S, S * 0.04);
    speckle(TILE.china, 80, [0.5, 1], ['rgba(180,170,150,0.25)']);
  }
  // jasmine: white petals, a hint of green
  fill(TILE.jasmine, '#fbfaf2', '#e6ead6');
  speckle(TILE.jasmine, 120, [2, 5], ['rgba(255,255,255,0.9)', 'rgba(200,215,170,0.5)']);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  // the same picture, uncoloured, as a bump map
  const bump = new THREE.CanvasTexture(c);
  bump.colorSpace = THREE.NoColorSpace;
  return { tex, bump };
}

/** Squeeze a geometry's 0..1 UVs into one tile of the atlas (with a little inset against bleeding). */
export function tiled<T extends THREE.BufferGeometry>(geo: T, tile: Tile, scale = 1): T {
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) return geo;
  const u0 = (tile % N) / N;
  // canvas rows run down, texture v runs up
  const v0 = 1 - (Math.floor(tile / N) + 1) / N;
  const span = (1 / N) * 0.92;
  const pad = (1 / N) * 0.04;
  for (let i = 0; i < uv.count; i++) {
    const u = (((uv.getX(i) * scale) % 1) + 1) % 1;
    const v = (((uv.getY(i) * scale) % 1) + 1) % 1;
    uv.setXY(i, u0 + pad + u * span, v0 + pad + v * span);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Push every vertex along its direction from the centre by a little noise: lumps, not spheres. */
function lumpy<T extends THREE.BufferGeometry>(geo: T, amount: number, seed: number, freq = 3): T {
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const s1 = seed * 1.7;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * freq * 7 + s1) * Math.sin(v.y * freq * 9 + s1 * 2) * Math.sin(v.z * freq * 8 + s1 * 3) + 0.5 * Math.sin(v.x * freq * 19 + v.z * freq * 13 + s1);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** A samosa: a pillowy triangle, thick in the middle, pinched thin at its three edges. */
export function samosaGeo(size: number, seed: number) {
  const g = new THREE.SphereGeometry(1, 18, 10);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const th = Math.atan2(z, x);
    const sector = ((th % ((2 * Math.PI) / 3)) + (2 * Math.PI) / 3) % ((2 * Math.PI) / 3);
    // the distance to a triangle's edge along this direction
    const tri = Math.cos(Math.PI / 3) / Math.cos(sector - Math.PI / 3);
    const flat = Math.sqrt(x * x + z * z);
    // cap the corners so the triangle stays soft, like folded pastry
    const k = THREE.MathUtils.lerp(1, Math.min(tri, 0.78) / 0.78, 0.85);
    p.setXYZ(i, x * k * size, y * size * 0.32 * (0.35 + 0.65 * (1 - flat * flat * 0.6)), z * k * size);
  }
  return tiled(lumpy(g, 0.06, seed, 4), TILE.pastry);
}

/** A fritter: a flattened, irregular lump. */
export function fritterGeo(rad: number, seed: number, tile: Tile = TILE.fritter) {
  const g = new THREE.SphereGeometry(rad, 14, 8);
  g.scale(1, 0.38, 1);
  return tiled(lumpy(g, 0.14, seed, 3), tile);
}

/** Round fruit with a little irregularity; mango is longer and leans. */
export function fruitGeo(kind: 'mango' | 'orange' | 'lime', rad: number, seed: number) {
  const g = new THREE.SphereGeometry(rad, 16, 12);
  if (kind === 'mango') {
    g.scale(1.25, 0.9, 0.82);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(p.getX(i) / rad, 2) * rad * 0.08);
    g.computeVertexNormals();
  }
  return tiled(lumpy(g, kind === 'mango' ? 0.02 : 0.03, seed, 2), TILE[kind]);
}

/** A banana: a bent, tapered capsule. */
export function bananaGeo(len: number, seed: number) {
  const rad = len * 0.11;
  const g = new THREE.CapsuleGeometry(rad, len, 4, 8);
  const p = g.attributes.position as THREE.BufferAttribute;
  const R = len * 1.3;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = y / (len / 2 + rad); // -1..1
    const taper = 1 - Math.pow(Math.abs(t), 3) * 0.55;
    const x = p.getX(i) * taper;
    const z = p.getZ(i) * taper * 0.85;
    // bend along an arc in x
    const a = y / R;
    p.setXYZ(i, (R + x) * Math.cos(a) - R, (R + x) * Math.sin(a), z);
  }
  g.computeVertexNormals();
  // banana skins run lengthwise across the tile
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  return tiled(lumpy(g, 0.01, seed, 2), TILE.banana);
}

/** A turned bowl: thin rim, a foot, open top. */
export function bowlGeo(rad: number, h: number, tile: Tile = TILE.china) {
  const pts = [
    new THREE.Vector2(rad * 0.42, 0),
    new THREE.Vector2(rad * 0.45, h * 0.08),
    new THREE.Vector2(rad * 0.55, h * 0.12),
    new THREE.Vector2(rad * 0.85, h * 0.45),
    new THREE.Vector2(rad, h),
    new THREE.Vector2(rad * 0.94, h * 0.98),
    new THREE.Vector2(rad * 0.78, h * 0.5),
    new THREE.Vector2(rad * 0.45, h * 0.2),
    new THREE.Vector2(0.0001, h * 0.18),
  ];
  return tiled(new THREE.LatheGeometry(pts, 20), tile);
}

/** A small tea cup with a curved wall, or a saucer. */
export function cupGeo(rad: number, h: number) {
  const pts = [
    new THREE.Vector2(rad * 0.6, 0),
    new THREE.Vector2(rad * 0.66, h * 0.06),
    new THREE.Vector2(rad * 0.8, h * 0.3),
    new THREE.Vector2(rad, h),
    new THREE.Vector2(rad * 0.92, h * 0.98),
    new THREE.Vector2(rad * 0.74, h * 0.3),
    new THREE.Vector2(0.0001, h * 0.12),
  ];
  return tiled(new THREE.LatheGeometry(pts, 16), TILE.china);
}
export function saucerGeo(rad: number) {
  const pts = [
    new THREE.Vector2(rad * 0.45, 0),
    new THREE.Vector2(rad * 0.5, rad * 0.04),
    new THREE.Vector2(rad * 0.4, rad * 0.06),
    new THREE.Vector2(rad * 0.75, rad * 0.08),
    new THREE.Vector2(rad, rad * 0.14),
    new THREE.Vector2(rad * 0.96, rad * 0.16),
    new THREE.Vector2(rad * 0.7, rad * 0.1),
    new THREE.Vector2(0.0001, rad * 0.08),
  ];
  return tiled(new THREE.LatheGeometry(pts, 18), TILE.china);
}

/** A flat top surface (broth, tea) with its tile spread across a disc. */
export function surfaceGeo(rad: number, tile: Tile) {
  const g = new THREE.CircleGeometry(rad, 20).rotateX(-Math.PI / 2);
  return tiled(g, tile);
}

/** A heap (laphet, rice): a low dome, lumpy. */
export function heapGeo(rad: number, h: number, tile: Tile, seed: number) {
  const g = new THREE.SphereGeometry(rad, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, h / rad, 1);
  return tiled(lumpy(g, 0.08, seed, 3), tile, 1.5);
}

/** A big aluminium pot. */
export function potGeo(rad: number, h: number) {
  const pts = [
    new THREE.Vector2(rad * 0.9, 0),
    new THREE.Vector2(rad, h * 0.08),
    new THREE.Vector2(rad, h * 0.92),
    new THREE.Vector2(rad * 1.06, h),
    new THREE.Vector2(rad * 0.98, h * 1.0),
    new THREE.Vector2(rad * 0.97, h * 0.9),
    new THREE.Vector2(0.0001, h * 0.88),
  ];
  return new THREE.LatheGeometry(pts, 24);
}
