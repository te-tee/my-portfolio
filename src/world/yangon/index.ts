import * as THREE from 'three';
import type { Place } from '../core/types';
import { rng } from '../core/noise';
import { buildYangon, STREET } from './street';
import { makeCrowd, pavementWalkers, randomPerson, stepWalkers, type Person } from './people';
import { makeTraffic } from './traffic';
import { makeGoods } from './goods';
import { yangonSounds } from './sounds';

export type YangonHome = { doorX: number; doorZ: number; topY: number };

/** Yangon, and where Phyo's street door is. `from: 'home'` starts the visitor outside that door. */
export function yangonPlace(opts: { from?: 'home' } = {}): Place & { home: YangonHome } {
  const { root, shots, home, shopfronts, teaSpots, teaTables, treeSpots, pagoda, curbH, front } = buildYangon();
  // golden hour: sun low behind the viewer's right shoulder, raking down the street, lighting the pagoda
  const sunDir = new THREE.Vector3(0.62, 0.24, 0.75).normalize();
  const { halfRoad, walk, crossZ0, crossZ1, end } = STREET;
  const edge = halfRoad + walk - 0.4;
  const r = rng(808);

  // --- life on the street: people, what they sell, the traffic, and how it sounds
  const goods = makeGoods({ front, curb: curbH, shopfronts, teaSpots, teaTables, avoid: [...treeSpots, { x: home.doorX, z: home.doorZ, r: 3.5 }] });
  root.add(goods.root);
  const crowd = makeCrowd(140);
  let lastT = 0;
  // people and traffic move, so the minimap's photo from above leaves them out
  crowd.group.userData.noMap = true;
  root.add(crowd.group);
  const walkOpts = { hr: halfRoad, curb: curbH, crossZ0, crossZ1, teaSpots, front };
  const walkers = pavementWalkers(r, walkOpts);
  // where the visitor arrives
  const [sx, sz] = opts.from === 'home' ? [home.doorX + 1.6, home.doorZ] : [-6.4, 22];
  // settle everyone where they should stand before the first frame
  stepWalkers(walkers, 0, walkOpts);
  // nobody stands where the visitor arrives: move them a few steps down the street
  for (const p of walkers) if (Math.abs(p.x - sx) < 3 && Math.abs(p.z - sz) < 4) p.z = sz - 5 - r() * 5;
  // two or three at each tea table, on the stools, facing the table
  const seated: Person[] = [];
  for (const tt of teaTables) {
    const n = r() < 0.35 ? 3 : 2;
    const stools = [...tt.stools].sort(() => r() - 0.5).slice(0, n);
    for (const [sx, sz] of stools) {
      const p = randomPerson(r, { pose: 'sit', parasol: false, bag: false });
      p.x = sx;
      p.z = sz;
      p.y = curbH - 0.06;
      p.yaw = Math.atan2(-(tt.x - sx), -(tt.z - sz));
      seated.push(p);
    }
  }
  const sounds = yangonSounds({ voices: teaSpots.map(([x, z]) => new THREE.Vector3(x, 1.1, z - 2.5)) });
  const traffic = makeTraffic({ hr: halfRoad, end, crossZ0, crossZ1, onHorn: (at, kind) => sounds.horn(at, kind) });
  traffic.group.userData.noMap = true;
  root.add(traffic.group);
  crowd.people.push(...walkers, ...seated, ...goods.vendors, ...traffic.riders);
  return {
    id: 'yangon',
    home,
    root,
    shots,
    sunDir,
    sunColor: '#ffc58a',
    sunIntensity: 16,
    shadow: { center: new THREE.Vector3(0, 0, -60), half: 110, far: 600, mapSize: 4096, bias: -0.0003, normalBias: 0.05 },
    sky: { turbidity: 6, rayleigh: 2.2, mieCoefficient: 0.006, mieDirectionalG: 0.82, cloudCoverage: 0.55, cloudDensity: 0.55, cloudElevation: 0.45 },
    fog: { color: '#d4b9a2', density: 0.00065 },
    exposure: 0.62,
    toneMapping: THREE.AgXToneMapping,
    probe: new THREE.Vector3(0, 3, -40),
    envIntensity: 0.7,
    ao: { radius: 0.6, intensity: 1 },
    bloom: { strength: 0.25, radius: 0.55, threshold: 0.85 },
    grade: { contrast: 1.1, saturation: 1.12, shadows: [-0.01, 0.0, 0.03], highlights: [0.035, 0.012, -0.025], vignette: 0.4, grain: 0.03 },
    eye: 1.65,
    diorama: {
      start: [sx, sz],
      distance: 17,
      pitch: 40,
      yaw: 0,
      // out of the door: facing the street
      face: opts.from === 'home' ? -Math.PI / 2 : undefined,
      // keep the camera above open street, never inside a house
      clamp: (cam, w) => {
        const inCrossStreet = Math.abs(w.x) > edge && w.z < crossZ0 && w.z > crossZ1;
        if (inCrossStreet) cam.z = THREE.MathUtils.clamp(cam.z, crossZ1 + 1.5, crossZ0 - 1.5);
        else cam.x = THREE.MathUtils.clamp(cam.x, -halfRoad + 0.5, halfRoad - 0.5);
        cam.z = Math.min(cam.z, 40);
      },
    },
    // the street from above: the long road, a little of the cross street, and the pagoda at the end
    map: { bounds: [-30, end - 12, 30, 64], radius: 34, base: '#3a2d26', ppm: 6, exposure: 2.4 },
    // the quest: Phyo's teak door, a short walk down the left pavement
    pois: [{ id: 'home', x: home.doorX + 1.1, z: home.doorZ, r: 1.6 }],
    pickables: [...crowd.pickables, ...goods.pickables, ...traffic.pickables, pagoda],
    // a photograph from elsewhere (the room's window) poses the people that camera sees
    prepare: (camera) => crowd.draw(lastT, camera),
    update: (t, dt, camera, visitor) => {
      // big frame gaps (a hidden tab) shouldn't send everyone flying
      const step = Math.min(dt, 0.1);
      stepWalkers(walkers, step, walkOpts, visitor);
      traffic.step(step, visitor, walkers);
      goods.update(t);
      crowd.draw(t, camera);
      lastT = t;
      sounds.update(camera);
    },
    dispose: () => {
      sounds.dispose();
      crowd.dispose();
      goods.dispose();
    },
    ground: (x, z) => {
      for (const b of goods.blockers) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return null;
      const inCross = z < crossZ0 && z > crossZ1;
      if (!inCross && Math.abs(x) > edge) return null;
      if (inCross && Math.abs(x) > 95) return null;
      if (z > 44 || z < end + 2) return null;
      const onWalk = Math.abs(x) > halfRoad && !inCross;
      return onWalk ? 0.17 : 0;
    },
  };
}
