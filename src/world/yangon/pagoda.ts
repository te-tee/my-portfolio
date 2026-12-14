/**
 * Shwedagon-style stupa: octagonal terraces, bell, bands, inverted bowl, lotus petals, banana bud and hti,
 * all lathed from a profile and gilded. Ringed by small stupas on its hill.
 */
import * as THREE from 'three';
import { rng } from '../core/noise';

const P = (r: number, y: number) => new THREE.Vector2(r, y);

export function pagoda(gold: THREE.Material, stone: THREE.Material, scale = 1) {
  const g = new THREE.Group();
  const terraces = [P(0, 0), P(72, 0), P(72, 5), P(66, 5), P(66, 9), P(60, 9), P(60, 13), P(54, 13), P(54, 16.5), P(0, 16.5)];
  const t = new THREE.Mesh(new THREE.LatheGeometry(terraces, 8), gold);
  t.rotation.y = Math.PI / 8;
  g.add(t);
  // bell, bands, bowl, lotus, bud, hti
  const prof: THREE.Vector2[] = [];
  const bell = [
    [46, 16.5],
    [46, 19],
    [43, 19],
    [43, 21.5],
    [40, 21.5],
  ];
  bell.forEach(([r, y]) => prof.push(P(r, y)));
  for (let i = 0; i <= 18; i++) {
    const a = i / 18;
    const r = 39 * Math.cos(a * Math.PI * 0.5) ** 0.9 + 15 * a ** 1.4;
    prof.push(P(Math.max(17, r), 21.5 + a * 27));
  }
  const rest = [
    [17, 48.5],
    [18, 49.5],
    [16.5, 50.5],
    [17.4, 51.5],
    [15.6, 52.5],
    [16.4, 53.5],
    [14.4, 54.5],
    [14.8, 55.8],
    [13.2, 56],
    [14.6, 58.5],
    [10.6, 61.5],
    [11.8, 62.6],
    [9.2, 64.6],
    [10.2, 65.6],
    [7.6, 68],
    [8.0, 69],
    [6.6, 71],
  ];
  rest.forEach(([r, y]) => prof.push(P(r, y)));
  for (let i = 1; i <= 14; i++) {
    const a = i / 14;
    prof.push(P(6.6 * (1 - a) ** 1.25 + 0.7, 71 + a * 21));
  }
  [
    [0.7, 92],
    [3.4, 93.2],
    [3.0, 94.2],
    [2.2, 95.4],
    [0.6, 96.6],
    [0.35, 99],
    [0.9, 99.6],
    [0.6, 100.4],
    [0, 101],
  ].forEach(([r, y]) => prof.push(P(r, y)));
  const s = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), gold);
  g.add(s);
  // ring of small stupas on the platform
  const small = new THREE.LatheGeometry(
    [P(0, 0), P(3, 0), P(3, 1.5), P(2.6, 2), P(2.4, 4), P(1.2, 6), P(0.8, 7.5), P(0.3, 10), P(0, 10.8)],
    16,
  );
  const n = 48;
  const im = new THREE.InstancedMesh(small, gold, n);
  const m = new THREE.Matrix4();
  const r = rng(11);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const sc = 0.8 + r() * 0.5;
    m.compose(new THREE.Vector3(Math.cos(a) * 78, 0, Math.sin(a) * 78), new THREE.Quaternion(), new THREE.Vector3(sc, sc, sc));
    im.setMatrixAt(i, m);
  }
  g.add(im);
  // platform
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(95, 98, 4, 48), stone);
  plat.position.y = -2;
  g.add(plat);
  g.scale.setScalar(scale);
  return g;
}
