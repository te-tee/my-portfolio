/**
 * Collects many small pieces of geometry per material and merges them into one mesh each,
 * so a street of detailed buildings is a handful of draw calls.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tmpColor = new THREE.Color();

/** Ensure the attribute set every merged piece needs: position, normal, uv, color. */
export function prep(g: THREE.BufferGeometry, color: THREE.ColorRepresentation = 0xffffff) {
  const geo = g;
  if (!geo.index) {
    const idx = Array.from({ length: geo.attributes.position.count }, (_, i) => i);
    geo.setIndex(idx);
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
  tmpColor.set(color);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = tmpColor.r;
    col[i * 3 + 1] = tmpColor.g;
    col[i * 3 + 2] = tmpColor.b;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

/** A box whose UVs are in metres on every face, so tiled textures keep a constant scale. */
export function mbox(w: number, h: number, d: number, uvScale = 1, uvOffset = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // face order: +x, -x, +y, -y, +z, -z; 4 verts each
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * dims[f][0] * uvScale + uvOffset, uv.getY(i) * dims[f][1] * uvScale + uvOffset * 0.37);
    }
  }
  return g;
}

export class Builder {
  private buckets = new Map<string, THREE.BufferGeometry[]>();
  private mats = new Map<string, THREE.Material>();
  private m = new THREE.Matrix4();

  material(key: string, mat: THREE.Material) {
    this.mats.set(key, mat);
    return this;
  }

  /** Add geometry for material `key`, transformed by `matrix`, coloured with `color` (multiplies the material). */
  add(key: string, geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: THREE.ColorRepresentation = 0xffffff) {
    const g = prep(geo, color);
    g.applyMatrix4(matrix);
    let list = this.buckets.get(key);
    if (!list) this.buckets.set(key, (list = []));
    list.push(g);
  }

  /** Convenience: add at position / rotation(y) / scale. */
  put(key: string, geo: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, color: THREE.ColorRepresentation = 0xffffff, rx = 0, rz = 0) {
    this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
    this.add(key, geo, this.m.clone().premultiply(this.parent), color);
  }

  /** Optional parent transform applied by `put` (set while building one object). */
  parent = new THREE.Matrix4();

  build(group: THREE.Group, opts: { castShadow?: (key: string) => boolean } = {}) {
    for (const [key, list] of this.buckets) {
      const mat = this.mats.get(key);
      if (!mat || !list.length) continue;
      // merge in chunks to stay under 16-bit index limits is unnecessary (Uint32), but keep chunks for culling
      const merged = mergeGeometries(list, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = key;
      mesh.castShadow = opts.castShadow ? opts.castShadow(key) : true;
      mesh.receiveShadow = true;
      group.add(mesh);
      list.forEach((g) => g.dispose());
    }
    this.buckets.clear();
    return group;
  }
}
