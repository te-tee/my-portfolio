/**
 * Light traffic for the street: a few cars (mostly white, a taxi or two), a city bus, trishaws and
 * bicycles. No motorbikes: they have been kept off central Yangon's roads for years.
 *
 * Traffic keeps to the right. Everything slows for whatever is ahead in its lane, stops for the
 * visitor and sounds the horn (or the bell). The cross street waits at the junction.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, mbox } from '../core/builder';
import { rng } from '../core/noise';
import { randomPerson, type Person } from './people';

type Kind = 'car' | 'taxi' | 'bus' | 'bicycle' | 'trishaw';

export type Vehicle = {
  kind: Kind;
  group: THREE.Group;
  /** Along the street (z) or along the cross street (x). */
  axis: 'z' | 'x';
  /** Lateral lane position (x for the main street, z for the cross street). */
  lane: number;
  pos: number;
  dir: 1 | -1;
  v0: number;
  v: number;
  len: number;
  width: number;
  wheels: THREE.Object3D[];
  wheelR: number;
  rider?: Person;
  passengers: Person[];
  cool: number;
  blocked: number;
};

const PAINT = ['#f2f0ea', '#f2f0ea', '#e8e6e0', '#b9bec4', '#2a3a5a', '#8a1f1f', '#f2f0ea', '#3a3a3a'];

function blob() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function makeTraffic(opts: { hr: number; end: number; crossZ0: number; crossZ1: number; onHorn: (at: THREE.Vector3, kind: Kind) => void }) {
  const r = rng(515);
  const group = new THREE.Group();
  group.name = 'traffic';
  const paint = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3, envMapIntensity: 1.2 });
  const mats = {
    glass: new THREE.MeshStandardMaterial({ color: '#1a2228', roughness: 0.05, metalness: 0.2, envMapIntensity: 1.6 }),
    tyre: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.85 }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 }),
    // head and tail lamps in one unlit mesh, coloured per vertex
    lamps: new THREE.MeshBasicMaterial({ vertexColors: true }),
    cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    frame: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }),
  };
  const shadowMat = new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false });
  const list: Vehicle[] = [];
  const riders: Person[] = [];

  const shadowUnder = (g: THREE.Group, w: number, l: number) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, l * 1.25).rotateX(-Math.PI / 2), shadowMat);
    s.position.y = 0.015;
    s.renderOrder = 1;
    g.add(s);
  };
  const wheel = (g: THREE.Group, radius: number, width: number, x: number, z: number, list: THREE.Object3D[], thin = false) => {
    let geo: THREE.BufferGeometry = thin ? new THREE.TorusGeometry(radius, 0.025, 6, 20).rotateY(Math.PI / 2) : new THREE.CylinderGeometry(radius, radius, width, 14).rotateZ(Math.PI / 2);
    if (thin) {
      // spokes, so the turning shows (one mesh with the tyre)
      const sp = new THREE.BoxGeometry(0.01, radius * 1.9, 0.012);
      geo = mergeGeometries([geo.toNonIndexed(), sp.clone().toNonIndexed(), sp.rotateX(Math.PI / 2).toNonIndexed(), new THREE.BoxGeometry(0.01, radius * 1.9, 0.012).rotateX(Math.PI / 4).toNonIndexed(), new THREE.BoxGeometry(0.01, radius * 1.9, 0.012).rotateX(-Math.PI / 4).toNonIndexed()])!;
    }
    const m = new THREE.Mesh(geo, mats.tyre);
    m.position.set(x, radius, z);
    g.add(m);
    list.push(m);
  };

  const car = (taxi: boolean) => {
    const g = new THREE.Group();
    const b = new Builder().material('paint', paint()).material('glass', mats.glass).material('trim', mats.trim).material('head', mats.lamps);
    const col = taxi ? '#f2f0ea' : PAINT[Math.floor(r() * PAINT.length)];
    const L = 4.3;
    b.put('paint', mbox(1.72, 0.6, L), 0, 0.64, 0, 0, col);
    b.put('glass', mbox(1.5, 0.44, 2.05), 0, 1.16, 0.3, 0, '#ffffff');
    b.put('paint', mbox(1.52, 0.09, 1.95), 0, 1.42, 0.32, 0, col);
    for (const sx of [-1, 1]) b.put('paint', mbox(0.06, 0.44, 0.08), sx * 0.74, 1.16, -0.68, 0, col);
    b.put('trim', mbox(1.78, 0.16, 0.12), 0, 0.42, -L / 2, 0, '#9a9a9a');
    b.put('trim', mbox(1.78, 0.16, 0.12), 0, 0.42, L / 2, 0, '#9a9a9a');
    b.put('trim', mbox(0.36, 0.11, 0.02), 0, 0.42, -L / 2 - 0.07, 0, '#f4f4f0');
    for (const sx of [-1, 1]) {
      b.put('head', mbox(0.3, 0.12, 0.04), sx * 0.62, 0.72, -L / 2 - 0.005, 0, '#fff4dc');
      b.put('head', mbox(0.26, 0.14, 0.04), sx * 0.66, 0.74, L / 2 + 0.005, 0, '#e0301e');
    }
    if (taxi) b.put('trim', mbox(0.55, 0.16, 0.22), 0, 1.55, 0.3, 0, '#f2c230');
    b.build(g, { castShadow: () => false });
    const wheels: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(g, 0.31, 0.2, sx * 0.8, sz * 1.38, wheels);
    shadowUnder(g, 1.8, L);
    g.userData.pick = 'info:cars';
    return { g, len: L, width: 1.8, wheels, wheelR: 0.31 };
  };

  const bus = () => {
    const g = new THREE.Group();
    const b = new Builder().material('paint', paint()).material('glass', mats.glass).material('trim', mats.trim).material('head', mats.lamps);
    const L = 10.5;
    const body = r() < 0.5 ? '#c0281e' : '#1f5fa8';
    b.put('paint', mbox(2.5, 2.45, L), 0, 1.7, 0, 0, '#f2f0ea');
    b.put('paint', mbox(2.52, 0.7, L + 0.02), 0, 0.85, 0, 0, body);
    b.put('paint', mbox(2.52, 0.18, L + 0.02), 0, 2.88, 0, 0, body);
    b.put('glass', mbox(2.54, 1.0, L - 1.2), 0, 2.05, 0.3, 0, '#ffffff');
    b.put('glass', mbox(2.3, 1.25, 0.04), 0, 1.95, -L / 2 - 0.01, 0, '#ffffff');
    b.put('head', mbox(1.6, 0.26, 0.04), 0, 2.78, -L / 2 - 0.02, 0, '#ffb020');
    for (const sx of [-1, 1]) {
      b.put('head', mbox(0.3, 0.16, 0.04), sx * 0.9, 0.75, -L / 2 - 0.02, 0, '#fff4dc');
      b.put('head', mbox(0.25, 0.3, 0.04), sx * 1.0, 0.9, L / 2 + 0.02, 0, '#e0301e');
    }
    b.build(g, { castShadow: () => false });
    const wheels: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(g, 0.5, 0.3, sx * 1.05, sz * 3.6, wheels);
    shadowUnder(g, 2.6, L);
    g.userData.pick = 'info:bus';
    return { g, len: L, width: 2.6, wheels, wheelR: 0.5 };
  };

  /** A bicycle in its own frame (front -z, centre between the wheels), its frame colour given. */
  const bicycle = (g: THREE.Group, col: string, wheels: THREE.Object3D[], dx = 0) => {
    const b = new Builder().material('frame', mats.frame).material('trim', mats.trim);
    const tube = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, rad = 0.018, c = col) => {
      const a = new THREE.Vector3(x0, y0, z0);
      const e = new THREE.Vector3(x1, y1, z1);
      const len = a.distanceTo(e);
      const geo = new THREE.CylinderGeometry(rad, rad, len, 6);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().sub(a).normalize()));
      geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      b.put('frame', geo, 0, 0, 0, 0, c);
    };
    tube(dx, 0.34, 0.5, dx, 0.5, 0.05);
    tube(dx, 0.5, 0.05, dx, 0.88, 0.12);
    tube(dx, 0.88, 0.12, dx, 0.88, -0.38);
    tube(dx, 0.5, 0.05, dx, 0.86, -0.4);
    tube(dx, 0.86, -0.4, dx, 0.34, -0.52);
    tube(dx, 0.34, 0.5, dx, 0.88, 0.12);
    tube(dx - 0.26, 1.02, -0.42, dx + 0.26, 1.02, -0.42, 0.014, '#2a2a2a');
    tube(dx, 0.86, -0.4, dx, 1.02, -0.42);
    b.put('trim', mbox(0.12, 0.05, 0.24), dx, 0.92, 0.14, 0, '#2a1a12');
    b.build(g, { castShadow: () => false });
    wheel(g, 0.34, 0.05, dx, -0.52, wheels, true);
    wheel(g, 0.34, 0.05, dx, 0.5, wheels, true);
  };

  const bike = () => {
    const g = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    bicycle(g, ['#1d4a7a', '#2a2a2a', '#7a1d1d', '#2a5a3a'][Math.floor(r() * 4)], wheels);
    shadowUnder(g, 0.5, 1.6);
    g.userData.pick = 'info:bicycles';
    return { g, len: 1.7, width: 0.6, wheels, wheelR: 0.34 };
  };

  const trishaw = () => {
    const g = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    bicycle(g, '#2a2a2a', wheels);
    // the sidecar on the right: two seats back to back, a canopy, a third wheel
    const b = new Builder().material('frame', mats.frame).material('cloth', mats.cloth);
    const sc = ['#1f6a8a', '#8a2a1f', '#3a6a2a', '#6a3a8a'][Math.floor(r() * 4)];
    b.put('frame', mbox(0.7, 0.06, 1.2), 0.75, 0.45, 0.02, 0, sc);
    for (const sz of [-1, 1]) {
      b.put('cloth', mbox(0.62, 0.1, 0.4), 0.75, 0.56, sz * 0.27, 0, '#d8c8a8');
      b.put('frame', mbox(0.66, 0.42, 0.05), 0.75, 0.75, 0, 0, sc);
    }
    for (const sx of [0.42, 1.08]) b.put('frame', mbox(0.04, 0.42, 1.2), sx, 0.68, 0.02, 0, sc);
    b.put('frame', mbox(0.75, 0.05, 0.05), 0.38, 0.4, 0.1, 0, '#2a2a2a');
    b.build(g, { castShadow: () => false });
    wheel(g, 0.3, 0.05, 1.15, 0.05, wheels, true);
    shadowUnder(g, 1.4, 1.7);
    g.userData.pick = 'info:trishaw';
    return { g, len: 1.9, width: 1.4, wheels, wheelR: 0.33 };
  };

  const add = (kind: Kind, built: { g: THREE.Group; len: number; width: number; wheels: THREE.Object3D[]; wheelR: number }, axis: 'z' | 'x', lane: number, dir: 1 | -1, pos: number, v0: number) => {
    group.add(built.g);
    const veh: Vehicle = { kind, group: built.g, axis, lane, pos, dir, v0, v: v0, len: built.len, width: built.width, wheels: built.wheels, wheelR: built.wheelR, passengers: [], cool: 1 + r() * 3, blocked: 0 };
    if (kind === 'bicycle' || kind === 'trishaw') {
      veh.rider = randomPerson(r, { pose: 'ride', parasol: false, bag: false });
      riders.push(veh.rider);
    }
    if (kind === 'trishaw') {
      for (const k of [0, 1]) {
        const p = randomPerson(r, { pose: 'sit', parasol: false, bag: false, drinks: false });
        p.hidden = k === 1 ? r() < 0.5 : r() < 0.25;
        veh.passengers.push(p);
        riders.push(p);
      }
    }
    list.push(veh);
  };

  const { hr, end, crossZ0, crossZ1 } = opts;
  const mid = (crossZ0 + crossZ1) / 2;
  // main street: away from the start on the right (x > 0), towards it on the left
  add('taxi', car(true), 'z', 2.5, -1, 10, 7.5);
  add('car', car(false), 'z', 2.5, -1, -60, 7);
  add('bus', bus(), 'z', 2.6, -1, -150, 5.5);
  add('car', car(false), 'z', -2.5, 1, -30, 7.5);
  add('taxi', car(true), 'z', -2.5, 1, -110, 7);
  add('car', car(false), 'z', -2.5, 1, -200, 7.5);
  add('trishaw', trishaw(), 'z', hr - 1.15, -1, -12, 2.6);
  add('trishaw', trishaw(), 'z', -(hr - 1.15), 1, -45, 2.4);
  add('trishaw', trishaw(), 'z', hr - 1.15, -1, -95, 2.5);
  add('bicycle', bike(), 'z', hr - 0.95, -1, 24, 3.6);
  add('bicycle', bike(), 'z', -(hr - 0.95), 1, -20, 3.4);
  add('bicycle', bike(), 'z', -(hr - 0.95), 1, -140, 3.8);
  // the cross street
  add('car', car(false), 'x', mid + 3, 1, -40, 7);
  add('taxi', car(true), 'x', mid - 3, -1, 30, 7);

  const at = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const lateral = (v: Vehicle) => v.lane;
  const along = (p: THREE.Vector3, v: Vehicle) => (v.axis === 'z' ? p.z : p.x);
  const across = (p: THREE.Vector3, v: Vehicle) => (v.axis === 'z' ? p.x : p.z);

  /** `visitor` is where the visitor stands; `walkers` are people who may have stepped into the road. */
  function step(dt: number, visitor: THREE.Vector3 | null, walkers: { x: number; y: number; z: number }[] = []) {
    for (const v of list) {
      let target = v.v0;
      // whatever is ahead in the same lane
      for (const o of list) {
        if (o === v || o.axis !== v.axis || o.dir !== v.dir || Math.abs(o.lane - v.lane) > 0.9) continue;
        const gap = (o.pos - v.pos) * v.dir - (o.len + v.len) / 2;
        if (gap > 0 && gap < 4 + v.v0 * 1.2) target = Math.min(target, Math.max(0, (gap - 1.5) * 0.9));
      }
      // the visitor standing in the road, or people walking in the gutter past a tea shop
      let blockedNow = false;
      const yieldTo = (p: THREE.Vector3, far: number) => {
        const ahead = (along(p, v) - v.pos) * v.dir - v.len / 2;
        if (Math.abs(across(p, v) - lateral(v)) < v.width / 2 + 0.5 && ahead > -0.2 && ahead < far) {
          target = Math.min(target, Math.max(0, (ahead - 1.6) * 0.8));
          if (ahead < 6) blockedNow = true;
        }
      };
      if (visitor) yieldTo(visitor, 9);
      for (const w of walkers) if (w.y < 0.08) yieldTo(tmpV.set(w.x, 0, w.z), 6);
      // the cross street waits for the main street at the junction
      if (v.axis === 'x') {
        const stopAt = v.dir > 0 ? -hr - 1.5 : hr + 1.5;
        const toStop = (stopAt - v.pos) * v.dir - v.len / 2;
        const busy = list.some((o) => o.axis === 'z' && o.pos < crossZ0 + 9 && o.pos > crossZ1 - 9);
        if (busy && toStop > -0.5 && toStop < 14) target = Math.min(target, Math.max(0, toStop * 0.7));
      }
      const k = target < v.v ? 4 : 1.2;
      v.v += (target - v.v) * (1 - Math.exp(-dt * k));
      v.pos += v.dir * v.v * dt;
      // round and round: leave at one end, come back in at the other
      if (v.axis === 'z') {
        if (v.dir < 0 && v.pos < end - 6) v.pos = 58;
        if (v.dir > 0 && v.pos > 58) v.pos = end - 6;
      } else {
        if (v.dir > 0 && v.pos > 110) v.pos = -110;
        if (v.dir < 0 && v.pos < -110) v.pos = 110;
      }
      const yaw = v.axis === 'z' ? (v.dir < 0 ? 0 : Math.PI) : v.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (v.axis === 'z') v.group.position.set(v.lane, 0, v.pos);
      else v.group.position.set(v.pos, 0, v.lane);
      v.group.rotation.y = yaw;
      for (const w of v.wheels) w.rotation.x -= (v.v * dt) / v.wheelR;
      // horn or bell: when held up by the visitor, and now and then for no reason at all
      v.cool -= dt;
      v.blocked = blockedNow ? v.blocked + dt : 0;
      const pushy = v.blocked > 0.7 || (v.kind !== 'bus' && r() < dt * 0.012);
      if (pushy && v.cool <= 0) {
        v.cool = 2.5 + r() * 3;
        at.copy(v.group.position).setY(1);
        opts.onHorn(at, v.kind);
      }
      // riders follow their machines
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const local = (p: Person, lx: number, ly: number, lz: number, turn = 0) => {
        p.x = v.group.position.x + lx * c + lz * s;
        p.z = v.group.position.z - lx * s + lz * c;
        p.y = ly;
        p.yaw = yaw + turn;
      };
      if (v.rider) {
        local(v.rider, 0, 0.05, 0.12);
        v.rider.phase += (v.v * dt) / 0.35;
        v.rider.speed = v.v;
      }
      if (v.passengers[0]) local(v.passengers[0], 0.75, 0.2, -0.02);
      if (v.passengers[1]) local(v.passengers[1], 0.75, 0.2, 0.06, Math.PI);
    }
  }

  return { group, list, riders, step, pickables: list.map((v) => v.group) };
}
