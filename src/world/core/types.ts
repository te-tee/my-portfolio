import type * as THREE from 'three';

export type Shot = { name: string; pos: [number, number, number]; look: [number, number, number]; fov?: number };

/** Everything the engine needs to show one place. */
export type Place = {
  id: 'yangon' | 'meadow';
  root: THREE.Object3D;
  shots: Shot[];
  /** Direction towards the sun (normalised). */
  sunDir: THREE.Vector3;
  sunColor: THREE.ColorRepresentation;
  sunIntensity: number;
  /** Shadow box around this centre (light-space half size). */
  shadow?: { center: THREE.Vector3; half: number; far: number; mapSize: number; bias?: number; normalBias?: number };
  /** Preetham sky with clouds, or a scene-provided background mesh already inside `root`. */
  sky?: { turbidity: number; rayleigh: number; mieCoefficient: number; mieDirectionalG: number; cloudCoverage?: number; cloudDensity?: number; cloudElevation?: number };
  background?: THREE.Color;
  fog?: { color: THREE.ColorRepresentation; density: number };
  exposure: number;
  toneMapping: THREE.ToneMapping;
  /** Where to capture a local reflection/ambient probe (street canyon). */
  probe?: THREE.Vector3;
  envIntensity?: number;
  ao?: { radius: number; intensity: number };
  bloom: { strength: number; radius: number; threshold: number };
  grade: Partial<{ contrast: number; saturation: number; shadows: [number, number, number]; highlights: [number, number, number]; vignette: number; grain: number }>;
  /** Walkable test for the first-person controller. Returns ground height or null if blocked. */
  ground?: (x: number, z: number) => number | null;
  eye?: number;
  /**
   * Third-person "diorama" camera: high, pulled back, looking down at a fixed angle, following a
   * visible walker. `clamp` keeps the camera inside open space (e.g. above the street, not in a house).
   */
  diorama?: {
    start: [number, number];
    distance: number;
    /** Downward angle in degrees. */
    pitch: number;
    /** Camera heading in radians (0 = looking towards -z). */
    yaw?: number;
    clamp?: (cam: THREE.Vector3, walker: THREE.Vector3) => void;
  };
  update?: (t: number, dt: number, camera: THREE.PerspectiveCamera) => void;
  dispose?: () => void;
};
