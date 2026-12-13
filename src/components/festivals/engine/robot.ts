/**
 * The site's dot robot, in 3D: the same dot template as the intro and the companion
 * (lib/robot.ts), each dot a small sphere, with a second layer behind for volume. It hovers
 * beside whatever you are looking at and always turns to face the camera.
 */
import * as THREE from 'three';
import { BOT_ASPECT, BOT_DOTS } from '@/lib/robot';

const PART_COL = ['#eef2f0', '#11171b', '#ffad42', '#11171b', '#ffad42', '#ff8f80', '#c6cfcf', '#c6cfcf'];

export class Robot {
  group = new THREE.Group();
  body = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private eyes: { i: number; m: THREE.Matrix4; y: number }[] = [];
  private vel = new THREE.Vector3();
  goal = new THREE.Vector3();
  scaleGoal = 1;
  private s = 1;
  private nextBlink = 2;
  private glow: THREE.Points;

  constructor(mat: THREE.Material, haloMat: THREE.Material) {
    const W = 2.1, H = W * BOT_ASPECT;
    const geo = new THREE.IcosahedronGeometry(0.058, 1);
    const layers = BOT_DOTS.flatMap((d) => (d.part === 0 ? [0, 1] : [0]).map((l) => ({ ...d, l })));
    this.mesh = new THREE.InstancedMesh(geo, mat, layers.length);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    layers.forEach((d, i) => {
      const x = (d.x - 0.5) * W;
      const y = (1 - d.y) * H;
      const head = y > H * 0.38;
      const bulge = head ? 0.22 * Math.sqrt(Math.max(0, 1 - (x / (W * 0.5)) ** 2)) : 0.12;
      const z = d.l === 0 ? bulge : -bulge;
      m.makeTranslation(x, y, z);
      this.mesh.setMatrixAt(i, m);
      this.mesh.setColorAt(i, c.set(d.l === 1 ? '#d9dfdd' : PART_COL[d.part]));
      if (d.part === 1) this.eyes.push({ i, m: m.clone(), y });
    });
    this.mesh.castShadow = true;
    this.body.add(this.mesh);
    this.body.position.y = -H / 2;
    this.group.add(this.body);
    // a soft light on the antenna and chest
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, H * 0.98 - H / 2, 0.05, 0, H * 0.25 - H / 2, 0.2], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.68, 0.26, 1, 0.68, 0.26], 3));
    g.setAttribute('size', new THREE.Float32BufferAttribute([1.6, 1.0], 1));
    this.glow = new THREE.Points(g, haloMat);
    this.glow.frustumCulled = false;
    this.group.add(this.glow);
  }

  place(p: THREE.Vector3, s: number) {
    this.group.position.copy(p);
    this.goal.copy(p);
    this.s = this.scaleGoal = s;
    this.group.scale.setScalar(s);
  }

  update(t: number, dt: number, yaw: number, reduced: boolean) {
    // critically damped spring towards the goal
    const w = 3.2;
    const p = this.group.position;
    if (reduced) {
      p.copy(this.goal);
      this.vel.set(0, 0, 0);
    } else {
      const ax = (this.goal.x - p.x) * w * w - 2 * w * this.vel.x;
      const ay = (this.goal.y - p.y) * w * w - 2 * w * this.vel.y;
      const az = (this.goal.z - p.z) * w * w - 2 * w * this.vel.z;
      this.vel.x += ax * dt;
      this.vel.y += ay * dt;
      this.vel.z += az * dt;
      p.addScaledVector(this.vel, dt);
    }
    this.s += (this.scaleGoal - this.s) * (1 - Math.exp(-dt * 3));
    this.group.scale.setScalar(this.s);
    // face the camera, lean into the motion
    this.group.rotation.y = yaw;
    const sx = Math.cos(yaw) * this.vel.x - Math.sin(yaw) * this.vel.z;
    const sz = Math.sin(yaw) * this.vel.x + Math.cos(yaw) * this.vel.z;
    this.body.rotation.z = THREE.MathUtils.clamp(-sx * 0.025 / this.s, -0.5, 0.5);
    this.body.rotation.x = THREE.MathUtils.clamp(sz * 0.02 / this.s, -0.4, 0.4);
    this.body.position.y = -1.1 + Math.sin(t * 2.1) * 0.12;
    // blink
    if (t > this.nextBlink) {
      const k = (t - this.nextBlink) / 0.16;
      const sy = k < 1 ? Math.abs(1 - 2 * k) * 0.9 + 0.1 : 1;
      const m = new THREE.Matrix4();
      for (const e of this.eyes) {
        m.copy(e.m);
        m.elements[5] = sy;
        this.mesh.setMatrixAt(e.i, m);
      }
      this.mesh.instanceMatrix.needsUpdate = true;
      if (k >= 1) this.nextBlink = t + 2.5 + Math.random() * 3.5;
    }
  }
}
