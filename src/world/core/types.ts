import type * as THREE from 'three';

export type Shot = { name: string; pos: [number, number, number]; look: [number, number, number]; fov?: number };

export type Poi = { id: string; x: number; z: number; r: number };

/** Everything the engine needs to show one place. */
export type Place = {
  id: 'yangon' | 'meadow' | 'room' | 'hildesheim';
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
    /** Strength of the miniature (tilt-shift) blur, 1 = the street's. */
    tilt?: number;
    /** Which way the visitor faces on arrival (radians, 0 = towards -z); defaults to `yaw`. */
    face?: number;
  };
  /**
   * The minimap: the ground rectangle [x0, z0, x1, z1] photographed from above, how many metres
   * around the visitor it shows, and the colour beyond the rectangle. Objects with `userData.noMap`
   * (people, traffic) are left out of the photo.
   */
  map?: { bounds: [number, number, number, number]; radius?: number; base?: string; ppm?: number; top?: number; exposure?: number };
  /** Things the visitor can click on (each with `userData.pick` set to an id). */
  pickables?: THREE.Object3D[];
  /** Spots that offer an action (enter a door, step into a painting) when the visitor stands close. */
  pois?: Poi[];
  /** Hide what stands between an outside camera and the interior; called with null to show everything. */
  cutaway?: (camera: THREE.PerspectiveCamera | null) => void;
  /** Before a still photograph with another camera: get ready for what that camera sees. */
  prepare?: (camera: THREE.PerspectiveCamera) => void;
  /** Per frame. `visitor` is where the visitor stands: the walker in diorama mode, the camera at eye level. */
  update?: (t: number, dt: number, camera: THREE.PerspectiveCamera, visitor: THREE.Vector3) => void;
  dispose?: () => void;
};
