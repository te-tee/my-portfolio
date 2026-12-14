/** The meadow's ground: the sun, the haze colours, the river's path, the pond and the height field. */
import * as THREE from 'three';
import { fbm } from '../core/noise';

export const SUN = new THREE.Vector3(0.22, 0.075, -0.97).normalize();
export const HAZE_COL = new THREE.Color('#c9dcef');
export const HAZE_SUN = new THREE.Color('#ffd2a1');

// --- river path (x, z), and distance to it
export const RIVER = new THREE.CatmullRomCurve3(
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
export const RIVER_PTS = RIVER.getSpacedPoints(600);

export function riverDist(x: number, z: number) {
  let best = 1e9;
  for (let i = 0; i < RIVER_PTS.length; i++) {
    const p = RIVER_PTS[i];
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function riverWidth(z: number) {
  return z > -120 ? 4.2 + Math.max(0, (z + 120) / 180) * 1.2 : 5.4 + Math.min(1, (-120 - z) / 700) * 16;
}

/** Ground height before the river is carved. */
export function land(x: number, z: number) {
  const u = x / 2400 + 0.5;
  const v = z / 2400 + 0.5;
  let h = (fbm(u, v, 9, 4, 5) - 0.5) * 26;
  h += 5.5 * Math.exp(-((x - 4) ** 2 + (z - 10) ** 2) / (26 * 26));
  h += 7 * Math.exp(-((x + 62) ** 2 + (z + 70) ** 2) / (30 * 30));
  // flatten the near-ground slightly so the grass reads as a field
  const near = Math.exp(-(x * x + z * z) / (90 * 90));
  return h * (1 - near * 0.55) + 1.5 * near;
}

/** The pond the river feeds, just in front of the bench: an ellipse with a fixed water level. */
export const POND = { x: 10, z: -15, rx: 9.5, rz: 6.5, angle: -0.3 };
/** Normalised ellipse distance to the pond centre: < 1 is water. */
export function pondE(x: number, z: number) {
  const dx = x - POND.x;
  const dz = z - POND.z;
  const c = Math.cos(POND.angle);
  const s = Math.sin(POND.angle);
  const u = (dx * c - dz * s) / POND.rx;
  const v = (dx * s + dz * c) / POND.rz;
  return Math.sqrt(u * u + v * v);
}
export const POND_LEVEL = land(POND.x, POND.z) - 0.45;

export function heightAt(x: number, z: number) {
  const d = riverDist(x, z);
  const w = riverWidth(z);
  const carve = 1.3 * Math.exp(-((d / (w * 1.2)) ** 2));
  const e = pondE(x, z);
  const bowl = 1.7 * (1 - THREE.MathUtils.smoothstep(e, 0.65, 1.12));
  return land(x, z) - Math.max(carve, bowl);
}

export const hazeUniforms = () => ({
  uHaze: { value: HAZE_COL },
  uHazeSun: { value: HAZE_SUN },
  uSunDir: { value: SUN },
  uHazeDist: { value: 1400 },
});
