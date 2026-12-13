/**
 * Walking: a small character you steer through a city's streets, seen from just behind.
 * Everything here is in the city's own frame (x east, y up, z south); the world turns it into
 * globe space. The character bumps into whatever stands on the ground (the footprints the
 * Kit recorded while the city was built), stays out of the water and on the plinth.
 */
import * as THREE from 'three';
import { Kit, type Block, type Bucket } from './kit';
import { R } from './parts';

export type WalkInput = { x: number; y: number; run: boolean };

const RAD = 0.24;

function part(k: Kit, mats: Record<Bucket, THREE.Material>) {
  const g = k.build(mats);
  g.traverse((o) => {
    o.castShadow = true;
    o.matrixAutoUpdate = true;
  });
  return g;
}

/** the character: a hooded jacket in the site's orange, a backpack, and limbs that swing */
function character(mats: Record<Bucket, THREE.Material>) {
  const root = new THREE.Group();
  const body = new Kit(501);
  body.jitter = 0;
  body.cyl(0.17, 0.19, 0.46, 10, 0, 0.36, 0, '#f08a24'); // jacket
  body.cyl(0.13, 0.15, 0.08, 10, 0, 0.32, 0, '#2c3038'); // belt line
  body.box(0.26, 0.3, 0.12, 0, 0.42, -0.2, '#2f4a5a'); // backpack
  body.box(0.2, 0.1, 0.12, 0, 0.68, -0.2, '#2f4a5a');
  body.sphere(0.135, 0, 0.94, 0, '#e0b48f', 1); // head
  body.add(new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), '#2a2220', { y: 0.96, z: -0.015 }); // hair
  body.add(new THREE.TorusGeometry(0.13, 0.04, 6, 12, Math.PI), '#d9761a', { y: 0.84, z: -0.03, rx: Math.PI / 2 }); // hood
  body.sphere(0.025, -0.05, 0.96, 0.125, '#1a1a1a', 0); // eyes
  body.sphere(0.025, 0.05, 0.96, 0.125, '#1a1a1a', 0);
  root.add(part(body, mats));
  const limb = (color: string, len: number, r: number, seed: number) => {
    const k = new Kit(seed);
    k.jitter = 0;
    k.cyl(r, r * 1.1, len, 7, 0, -len, 0, color);
    k.box(r * 2.2, 0.06, r * 3, 0, -len - 0.02, len > 0.3 ? 0.04 : 0, len > 0.3 ? '#2a2220' : '#e0b48f');
    return part(k, mats);
  };
  const legs = [limb('#2c3e50', 0.34, 0.075, 502), limb('#2c3e50', 0.34, 0.075, 503)];
  const arms = [limb('#f08a24', 0.34, 0.05, 504), limb('#f08a24', 0.34, 0.05, 505)];
  legs[0].position.set(-0.075, 0.34, 0);
  legs[1].position.set(0.075, 0.34, 0);
  arms[0].position.set(-0.215, 0.76, 0);
  arms[1].position.set(0.215, 0.76, 0);
  arms[0].rotation.z = -0.1;
  arms[1].rotation.z = 0.1;
  root.add(...legs, ...arms);
  root.scale.setScalar(1.12);
  return { root, legs, arms };
}

export class Walker {
  readonly root: THREE.Group;
  private legs: THREE.Group[];
  private arms: THREE.Group[];
  pos = new THREE.Vector2();
  facing = 0;
  camYaw = 0;
  camPitch = 0.42;
  camDist = 5.2;
  /** how clear the view behind is (0..1): less, and the camera rises over what is in the way */
  private camEff = 1;
  private vel = new THREE.Vector2();
  private phase = 0;
  private blocks: Block[] = [];
  private water: Float32Array = new Float32Array(0);

  constructor(mats: Record<Bucket, THREE.Material>) {
    const c = character(mats);
    this.root = c.root;
    this.legs = c.legs;
    this.arms = c.arms;
  }

  /** set the city to walk in: its footprints and its water (as flat triangles) */
  setCity(blocks: Block[], water?: THREE.BufferGeometry) {
    this.blocks = blocks;
    if (water) {
      const g = water.index ? water.toNonIndexed() : water;
      const p = g.attributes.position;
      const tri = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) tri.set([p.getX(i), p.getZ(i)], i * 2);
      this.water = tri;
    } else this.water = new Float32Array(0);
  }

  /** is there something solid at (x, z), within pad of it */
  private solid(x: number, z: number, pad: number) {
    for (const b of this.blocks) {
      if ('r' in b) {
        if (Math.hypot(x - b.x, z - b.z) < b.r + pad) return true;
      } else {
        const c = Math.cos(b.ry), s = Math.sin(b.ry);
        const dx = x - b.x, dz = z - b.z;
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hd + pad) return true;
      }
    }
    return false;
  }

  free(x: number, z: number) {
    if (Math.hypot(x, z) > R - 0.6) return false;
    for (const b of this.blocks) {
      if ('r' in b) {
        if (Math.hypot(x - b.x, z - b.z) < b.r + RAD) return false;
      } else {
        const c = Math.cos(b.ry), s = Math.sin(b.ry);
        const dx = x - b.x, dz = z - b.z;
        // into the box's own frame (its +x is (cos, -sin) in the world)
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        const nx = THREE.MathUtils.clamp(lx, -b.hw, b.hw), nz = THREE.MathUtils.clamp(lz, -b.hd, b.hd);
        if ((lx - nx) ** 2 + (lz - nz) ** 2 < RAD * RAD) return false;
      }
    }
    const w = this.water;
    for (let i = 0; i < w.length; i += 6) {
      const ax = w[i], az = w[i + 1], bx = w[i + 2], bz = w[i + 3], cx = w[i + 4], cz = w[i + 5];
      const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
      const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
      const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
      const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) return false;
    }
    return true;
  }

  /** start near (x, z): the closest free spot on a widening spiral */
  spawn(x: number, z: number, yaw: number) {
    // first look for an open spot with room behind for the camera, then settle for any free one
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    const roomy = (px: number, pz: number) => this.free(px, pz) && !this.solid(px, pz, 1.0) && !this.solid(px + sx * 2.5, pz + sz * 2.5, 1.0);
    let found = false;
    for (const ok of [roomy, (px: number, pz: number) => this.free(px, pz)]) {
      for (let i = 0; i < 900 && !found; i++) {
        const a = i * 0.7, r = i * 0.05;
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (ok(px, pz)) {
          this.pos.set(px, pz);
          found = true;
        }
      }
      if (found) break;
    }
    this.vel.set(0, 0);
    this.camYaw = yaw;
    this.facing = yaw + Math.PI;
    this.camPitch = 0.42;
    this.camDist = 5.2;
    this.camEff = 1;
  }

  update(dt: number, input: WalkInput) {
    // the stick is relative to where the camera looks
    const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
    const rx = -fz, rz = fx;
    let mx = fx * input.y + rx * input.x, mz = fz * input.y + rz * input.x;
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
    const speed = input.run ? 4.4 : 2.3;
    const k = 1 - Math.exp(-dt * (l > 0.05 ? 10 : 14));
    this.vel.x += (mx * speed - this.vel.x) * k;
    this.vel.y += (mz * speed - this.vel.y) * k;
    // move in small steps, one axis at a time, so walls are slid along rather than stuck to
    const steps = Math.max(1, Math.ceil((this.vel.length() * dt) / (RAD * 0.5)));
    const st = dt / steps;
    for (let i = 0; i < steps; i++) {
      const nx = this.pos.x + this.vel.x * st;
      if (this.free(nx, this.pos.y)) this.pos.x = nx;
      else this.vel.x *= 0.3;
      const nz = this.pos.y + this.vel.y * st;
      if (this.free(this.pos.x, nz)) this.pos.y = nz;
      else this.vel.y *= 0.3;
    }
    const v = this.vel.length();
    if (v > 0.15) {
      const want = Math.atan2(this.vel.x, this.vel.y);
      const d = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing));
      this.facing += d * (1 - Math.exp(-dt * 12));
    }
    // a walk cycle that follows the distance covered
    this.phase += v * dt * 3.2;
    const amt = Math.min(1, v / 2.3);
    const sw = Math.sin(this.phase) * 0.7 * amt;
    this.legs[0].rotation.x = sw;
    this.legs[1].rotation.x = -sw;
    this.arms[0].rotation.x = -sw * 0.9;
    this.arms[1].rotation.x = sw * 0.9;
    this.root.position.set(this.pos.x, Math.abs(Math.sin(this.phase)) * 0.05 * amt, this.pos.y);
    this.root.rotation.y = this.facing;
  }

  /** where the camera sits and what it looks at, in the city's frame */
  view(eye: THREE.Vector3, at: THREE.Vector3, dt = 0) {
    const cp = Math.cos(this.camPitch);
    const sx = Math.sin(this.camYaw), sz = Math.cos(this.camYaw);
    const reach = cp * this.camDist;
    // walk out from the character towards the camera; the first solid thing in the way
    // lifts the camera up over it (and a little closer) rather than through it
    let clear = reach;
    for (let t = 0.5; t < reach; t += 0.2) {
      if (this.solid(this.pos.x + sx * t, this.pos.y + sz * t, 0.15)) {
        clear = Math.max(0, t - 0.4);
        break;
      }
    }
    const want = clear / Math.max(reach, 0.01);
    // pull in at once, ease back out
    this.camEff = want < this.camEff || dt === 0 ? want : this.camEff + (want - this.camEff) * (1 - Math.exp(-dt * 2.5));
    const k = this.camEff;
    const pitch = THREE.MathUtils.lerp(1.25, this.camPitch, k);
    const dist = THREE.MathUtils.lerp(Math.max(3.2, this.camDist * 0.75), this.camDist, k);
    const c2 = Math.cos(pitch);
    at.set(this.pos.x, 1.15, this.pos.y);
    eye.set(at.x + sx * c2 * dist, at.y + Math.sin(pitch) * dist, at.z + sz * c2 * dist);
  }
}
