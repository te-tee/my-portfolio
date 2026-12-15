import * as THREE from 'three';
import type { Place } from '../core/types';
import { buildYangon, STREET } from './street';

export type YangonHome = { doorX: number; doorZ: number; topY: number };

/** Yangon, and where Phyo's street door is. `from: 'home'` starts the visitor outside that door. */
export function yangonPlace(opts: { from?: 'home' } = {}): Place & { home: YangonHome } {
  const { root, shots, home } = buildYangon();
  // golden hour: sun low behind the viewer's right shoulder, raking down the street, lighting the pagoda
  const sunDir = new THREE.Vector3(0.62, 0.24, 0.75).normalize();
  const { halfRoad, walk, crossZ0, crossZ1, end } = STREET;
  const edge = halfRoad + walk - 0.4;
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
      start: opts.from === 'home' ? [home.doorX + 1.6, home.doorZ] : [-2.2, 22],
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
    // the quest: Phyo's teak door, a short walk down the left pavement
    pois: [{ id: 'home', x: home.doorX + 1.1, z: home.doorZ, r: 1.6 }],
    ground: (x, z) => {
      const inCross = z < crossZ0 && z > crossZ1;
      if (!inCross && Math.abs(x) > edge) return null;
      if (inCross && Math.abs(x) > 95) return null;
      if (z > 44 || z < end + 2) return null;
      const onWalk = Math.abs(x) > halfRoad && !inCross;
      return onWalk ? 0.17 : 0;
    },
  };
}
