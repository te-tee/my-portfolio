/**
 * The festival world: one Earth with four countries raised on it, their cities on top, and a
 * camera that can go anywhere between space and the street without asking. Scroll to zoom in
 * towards the cursor, drag to spin the globe (or orbit, once you are close), and the world tells
 * the page where you are so the card can follow. Walk mode hands the camera to a character.
 *
 * Smoothness: every city is a handful of merged draw calls, far cities and map details are
 * hidden, particles move on the GPU, nothing allocates per frame, shaders compile before the
 * first frame, and the pixel ratio steps down if the device cannot hold the frame rate.
 */
import * as THREE from 'three';
import type { CityId, Country } from '@/content/festivals';
import { haloPoints, type Bucket } from './kit';
import { glowMats, haloMat, landMat, makeShared, particles, routeMat, toon, waterMat, type Shared } from './materials';
import { FOOD_CAM, type CityBuild } from './cities';
import { People, setSignFont } from './detail';
import { PL, R } from './parts';
import { foodKit } from './foods';
import { inside, type CountryDef } from './map';
import { RG, buildGlobe, frameAt, normalAt, placeOnGlobe } from './globe';
import { Walker, type WalkInput } from './walker';

export type Focus =
  | { kind: 'globe' }
  | { kind: 'country'; id: string }
  | { kind: 'city'; id: CityId }
  | { kind: 'festival'; id: string }
  | { kind: 'food'; id: string }
  | { kind: 'place'; id: string };

type AnchorKind = 'country' | 'city' | 'festival' | 'food' | 'place';
type Anchor = { id: string; kind: AnchorKind; country: string; city?: CityId; pos: THREE.Vector3; hit: THREE.Vector3; r: number; ry?: number };
/** the camera: a point on (or above) the globe it looks at, and how it looks at it */
type Cam = { dir: THREE.Vector3; alt: number; dist: number; yaw: number; pitch: number };

type CityRec = { id: CityId; country: string; build: CityBuild; group: THREE.Group; inv: THREE.Matrix4; origin: THREE.Vector3; blocks: CityBuild['kit']['blocks'] };
type CountryRec = { id: string; def: CountryDef; outline: [number, number][]; lift: number; center: THREE.Vector3; deco: THREE.Object3D; toLocal: (w: THREE.Vector3) => [number, number]; toWorld: (x: number, y: number, z: number, out?: THREE.Vector3) => THREE.Vector3 };

const DAY = {
  bg: new THREE.Color('#e7e1d3'),
  sky: new THREE.Color('#fff4e2'),
  ground: new THREE.Color('#a7b39a'),
  hemi: 1.55,
  sun: new THREE.Color('#fff0d6'),
  sunI: 2.5,
  win: new THREE.Color('#3a4652'),
  lamp: new THREE.Color('#d8d2c8'),
  line: new THREE.Color('#5a6f5f'),
  route: new THREE.Color('#c46a00'),
};
const NIGHT = {
  bg: new THREE.Color('#071016'),
  sky: new THREE.Color('#5a7898'),
  ground: new THREE.Color('#0d151b'),
  hemi: 0.95,
  sun: new THREE.Color('#9fb6e8'),
  sunI: 0.9,
  win: new THREE.Color('#ffffff'),
  lamp: new THREE.Color('#ffffff'),
  line: new THREE.Color('#7fb0c4'),
  route: new THREE.Color('#ffad42'),
};

const LIFT = { sphere: 2.5, flat: 5 };
const MIN_DIST = 1.4;
const MAX_DIST = RG * 6.5;
/** above this the camera looks straight down at the globe and a drag spins it */
const SPIN_FROM = 260;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const UP = new THREE.Vector3(0, 1, 0);
const camOf = (c: Cam): Cam => ({ ...c, dir: c.dir.clone() });

export type WorldOpts = {
  night: boolean;
  reduced: boolean;
  onPick: (f: Focus) => void;
  /** where the camera now is, when the person got there by zooming and dragging */
  onArrive: (f: Focus) => void;
  /** the person touched the controls (stops a tour) */
  onInteract?: () => void;
  onWalk?: (on: boolean) => void;
  onHover?: (id: string | null) => void;
};

/** wrap a geometry built flat around a country's centre onto the curve of the globe */
function wrap(geo: THREE.BufferGeometry, c: CountryRec, keepLocal = false) {
  const p = geo.attributes.position;
  const nr = geo.attributes.normal;
  if (keepLocal) geo.setAttribute('aLocal', p.clone());
  const v = new THREE.Vector3(), n = new THREE.Vector3(), o = c.def.origin;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const lon = o.lon + x / (o.cos * o.k), lat = o.lat - z / o.k;
    normalAt(lon, lat, n);
    const { e, s } = frameAt(n);
    v.copy(n).multiplyScalar(RG + c.lift + y);
    p.setXYZ(i, v.x, v.y, v.z);
    if (nr) {
      const nx = nr.getX(i), ny = nr.getY(i), nz = nr.getZ(i);
      v.copy(e).multiplyScalar(nx).addScaledVector(n, ny).addScaledVector(s, nz).normalize();
      nr.setXYZ(i, v.x, v.y, v.z);
    }
  }
  p.needsUpdate = true;
  if (nr) nr.needsUpdate = true;
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
}

export class World {
  renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.5, 30000);
  private sh: Shared = makeShared();
  private hemi = new THREE.HemisphereLight();
  private sun = new THREE.DirectionalLight();
  private mats: Record<Bucket, THREE.Material>;
  private foodMat: THREE.Material;
  private haloM: THREE.ShaderMaterial;
  private waterM: THREE.ShaderMaterial;
  private routeM: THREE.ShaderMaterial;
  private landLines: { value: THREE.Color }[] = [];
  private cities = new Map<CityId, CityRec>();
  private countries = new Map<string, CountryRec>();
  private anchors: Anchor[] = [];
  private labels = new Map<string, HTMLElement>();
  private labelState = new Map<string, string>();

  /** what the camera shows (cur) and where it is heading (aim) */
  private cur: Cam = { dir: normalAt(60, 32), alt: 0, dist: RG * 3, yaw: 0, pitch: 1.2 };
  private aim: Cam = camOf(this.cur);
  private from: Cam = camOf(this.cur);
  private to: Cam = camOf(this.cur);
  private lift = 0;
  private tw = 1;
  private twDur = 1;
  private q0 = new THREE.Quaternion();
  private q1 = new THREE.Quaternion();
  private focus: Focus = { kind: 'globe' };
  private level: Focus = { kind: 'globe' };
  private idle = 0;
  private night = 0;
  private nightT = 0;
  private inset = { x: 0, y: 0 };
  private insetT = { x: 0, y: 0 };
  private size = { w: 1, h: 1 };
  private dpr = 1;
  private maxDpr = 1;
  private frameEma = 1 / 60;
  private tier: 0 | 1 | 2 = 2;
  private slowFor = 0;
  private fastFor = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private disposed = false;
  private hover: string | null = null;
  private ptr = { x: 0, y: 0, inside: false, moved: false };
  private drag: { id: number; x: number; y: number; sx: number; sy: number; pan: boolean } | null = null;
  private pinch: { d: number; dist: number; a: number; yaw: number } | null = null;
  private touches = new Map<number, { x: number; y: number }>();
  private ray = new THREE.Raycaster();
  private v = new THREE.Vector3();
  private v2 = new THREE.Vector2();
  private t1 = new THREE.Vector3();
  private t2 = new THREE.Vector3();
  private t3 = new THREE.Vector3();
  private hor = new THREE.Vector3();
  private fe = new THREE.Vector3();
  private fs = new THREE.Vector3();
  private zoomPin: { p: THREE.Vector3; nx: number; ny: number; t: number } | null = null;
  private sphere = new THREE.Sphere(new THREE.Vector3(), RG);
  private ro!: ResizeObserver;
  private list: Country[];
  private opts: WorldOpts;
  private canvas: HTMLCanvasElement;
  private shadowHalf = 0;
  private started = false;
  private walker: Walker;
  private walkCity: CityRec | null = null;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private maxDt = typeof location !== 'undefined' && location.search.includes('capture') ? 0.6 : 0.05;
  ready: Promise<void>;

  constructor(canvas: HTMLCanvasElement, countries: Country[], defs: Record<string, CountryDef>, opts: WorldOpts) {
    this.canvas = canvas;
    this.list = countries;
    this.opts = opts;
    setSignFont(getComputedStyle(document.body).fontFamily || 'sans-serif');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // a first guess at the device, refined by measuring frames
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const cores = navigator.hardwareConcurrency || 4;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, mobile || cores <= 4 ? 1.5 : 2);
    this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr);

    this.night = this.nightT = opts.night ? 1 : 0;
    this.sh.night.value = this.night;

    this.scene.add(this.hemi);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog(DAY.bg.clone(), 300, 900);
    this.scene.background = DAY.bg.clone();

    const glow = glowMats();
    this.mats = { solid: toon(), win: glow.win, lamp: glow.lamp };
    this.foodMat = toon({ emissive: new THREE.Color('#3a2616') });
    this.haloM = haloMat(this.sh);
    this.waterM = waterMat(this.sh);
    this.routeM = routeMat(this.sh);

    // the Earth
    const globe = buildGlobe(this.sh);
    this.scene.add(globe.mesh, globe.halo);

    const ctx = { mats: this.mats, halo: this.haloM };
    for (const country of countries) this.buildCountry(country, defs[country.id], ctx);

    this.walker = new Walker(this.mats);
    this.walker.root.visible = false;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    const g = this.goalFor({ kind: 'globe' });
    this.cur = { ...camOf(g), dist: g.dist * 1.8 };
    this.cur.dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.6);
    this.aim = camOf(this.cur);
    this.from = camOf(this.cur);
    this.to = camOf(this.cur);

    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContext);
    canvas.addEventListener('pointerleave', this.onLeave);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    this.applyNight();
    // a first guess at quality; frame timing adjusts it from there
    if (mobile || cores <= 4) this.setTier(1);
    this.step(0);
    this.ready = this.warm();
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __world: World }).__world = this;
  }

  /* ------------------------------------------------------------------ building */

  private buildCountry(country: Country, def: CountryDef, ctx: { mats: Record<Bucket, THREE.Material>; halo: THREE.Material }) {
    const flat = def.mode === 'flat';
    const lift = flat ? LIFT.flat : LIFT.sphere;
    const o = def.origin;
    const tile = placeOnGlobe(o.lon, o.lat, lift);
    const tileInv = tile.clone().invert();
    const rec: CountryRec = {
      id: country.id,
      def,
      outline: [],
      lift,
      center: new THREE.Vector3(),
      deco: new THREE.Group(),
      toWorld: (x, y, z, out = new THREE.Vector3()) => {
        if (flat) return out.set(x, y, z).applyMatrix4(tile);
        const n = normalAt(o.lon + x / (o.cos * o.k), o.lat - z / o.k, out);
        return n.multiplyScalar(RG + lift + y);
      },
      toLocal: (w) => {
        if (flat) {
          const l = this.t3.copy(w).applyMatrix4(tileInv);
          return [l.x, l.z];
        }
        const n = this.t3.copy(w).normalize();
        const lon = Math.atan2(n.x, n.z) * THREE.MathUtils.RAD2DEG, lat = Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) * THREE.MathUtils.RAD2DEG;
        return [(lon - o.lon) * o.cos * o.k, -(lat - o.lat) * o.k];
      },
    };
    this.countries.set(country.id, rec);

    const cityXZ = country.cities.map((c) => {
      const fixed = def.at?.[c.id];
      if (fixed) return { id: c.id, x: fixed[0], z: fixed[1] };
      const [x, z] = def.toXZ(...c.at);
      const [nx, nz] = def.nudge?.[c.id] ?? [0, 0];
      return { id: c.id, x: x + nx, z: z + nz };
    });
    const map = def.map(cityXZ.map((c) => ({ x: c.x, z: c.z, r: R + 2 })));
    rec.outline = map.outline;
    const land = landMat(
      cityXZ.map((c) => new THREE.Vector3(c.x, c.z, 1.2)),
      this.sh,
    );
    this.landLines.push(land.line);
    const tileGroup = new THREE.Group();
    if (flat) {
      tileGroup.matrixAutoUpdate = false;
      tileGroup.matrix.copy(tile);
    }
    this.scene.add(tileGroup);
    if (flat) map.land.setAttribute('aLocal', map.land.attributes.position.clone());
    else wrap(map.land, rec, true);
    const landMesh = new THREE.Mesh(map.land, land.mat);
    landMesh.receiveShadow = true;
    landMesh.castShadow = true;
    tileGroup.add(landMesh);
    for (const g of map.rivers) {
      if (!flat) wrap(g, rec);
      const m = new THREE.Mesh(g, this.waterM);
      m.renderOrder = 1;
      tileGroup.add(m);
    }
    const deco = map.kit.build(this.mats);
    if (map.kit.halos.length) deco.add(haloPoints(map.kit.halos, this.haloM));
    if (!flat) deco.traverse((x) => (x as THREE.Mesh).geometry && wrap((x as THREE.Mesh).geometry, rec));
    tileGroup.add(deco);
    rec.deco = deco;
    rec.center = rec.toWorld(def.view.x, 0, def.view.z);
    this.anchors.push({ id: country.id, kind: 'country', country: country.id, pos: rec.toWorld(def.view.x, 60, def.view.z), hit: rec.center.clone(), r: 120 });

    // cities
    const origins: THREE.Vector3[] = [];
    for (const c of cityXZ) {
      const build = def.cities[c.id]!(ctx);
      const g = build.kit.build(this.mats);
      if (build.kit.halos.length) g.add(haloPoints(build.kit.halos, this.haloM));
      build.dynamic.forEach((d) => g.add(d));
      if (build.water) g.add(new THREE.Mesh(build.water, this.waterM));
      for (const p of build.particles) {
        const pts = particles(p.kind, p.n, p.r, p.h, this.sh, p.palette);
        pts.position.set(p.x, p.kind === 'smoke' ? 1.25 : 0, p.z);
        g.add(pts);
      }
      const sign = build.signs.build((tex) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      if (sign) g.add(sign);
      // stand the city on the globe, facing the local east, up and south
      const m = new THREE.Matrix4();
      if (flat) m.copy(tile).multiply(new THREE.Matrix4().makeTranslation(c.x, 0, c.z));
      else {
        const o2 = def.origin;
        m.copy(placeOnGlobe(o2.lon + c.x / (o2.cos * o2.k), o2.lat - c.z / o2.k, lift));
      }
      g.matrixAutoUpdate = false;
      g.matrix.copy(m);
      g.updateMatrixWorld(true);
      this.scene.add(g);
      const origin = new THREE.Vector3().setFromMatrixPosition(m);
      origins.push(origin);
      const L = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m);
      const blocks = [...build.kit.blocks, ...(build.obstacles ?? [])];
      this.cities.set(c.id, { id: c.id, country: country.id, build, group: g, inv: m.clone().invert(), origin, blocks });
      this.anchors.push({ id: c.id, kind: 'city', country: country.id, city: c.id, pos: L(0, 24, 0), hit: L(0, PL, 0), r: R + 1 });
      for (const [fid, p] of Object.entries(build.festival)) this.anchors.push({ id: fid, kind: 'festival', country: country.id, city: c.id, pos: L(p.x, p.y + 3.2, p.z), hit: L(p.x, p.y, p.z), r: 4.2 });
      for (const [pid, p] of Object.entries(build.place ?? {})) this.anchors.push({ id: pid, kind: 'place', country: country.id, city: c.id, pos: L(p.x, p.y + 2.4, p.z), hit: L(p.x, p.y, p.z), r: 4.4 });
      for (const [fid, f] of Object.entries(build.food)) {
        const obj = foodKit(fid).build({ ...this.mats, solid: this.foodMat });
        obj.position.copy(f.pos);
        obj.rotation.y = f.ry + 0.4;
        obj.scale.setScalar(0.42);
        g.add(obj);
        obj.updateMatrixWorld(true);
        this.anchors.push({ id: fid, kind: 'food', country: country.id, city: c.id, pos: L(f.pos.x, f.pos.y + 2.1, f.pos.z), hit: L(f.pos.x, f.pos.y + 0.25, f.pos.z), r: 1.1, ry: f.ry });
      }
    }
    // the route from city to city, arcing over the land
    for (let i = 0; i < origins.length - 1; i++) {
      const a = origins[i], b = origins[i + 1];
      const span = a.distanceTo(b);
      if (span < 2 * R + 4) continue;
      const dirAB = b.clone().sub(a).normalize();
      const a1 = a.clone().addScaledVector(dirAB, R + 1.5), b1 = b.clone().addScaledVector(dirAB, -(R + 1.5));
      const mid = a1.clone().add(b1).multiplyScalar(0.5);
      mid.setLength(mid.length() + 4 + span * 0.1);
      const seg = new THREE.QuadraticBezierCurve3(a1, mid, b1);
      const tube = new THREE.TubeGeometry(seg, Math.max(60, Math.round(span)), 0.3, 6, false);
      const mat = this.routeM.clone();
      mat.uniforms = { ...this.routeM.uniforms, uLen: { value: seg.getLength() } };
      this.scene.add(new THREE.Mesh(tube, mat));
    }
  }

  /** compile every shader and upload every buffer before the first visible frame */
  private async warm() {
    this.walker.root.visible = true;
    this.scene.add(this.walker.root);
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch {
      this.renderer.compile(this.scene, this.camera);
    }
    this.walker.root.visible = false;
    this.renderer.render(this.scene, this.camera);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ------------------------------------------------------------------ public API */

  start() {
    this.started = true;
    this.setFocus(this.focus, false, 3.2);
  }

  setFocus(f: Focus, instant = false, dur?: number) {
    if (this.walkCity) this.endWalk(false);
    this.focus = f;
    this.level = this.levelOf(f);
    const goal = this.goalFor(f);
    this.from = camOf(this.cur);
    this.to = goal;
    this.to.yaw = this.from.yaw + angDiff(this.from.yaw, goal.yaw);
    const travel = this.from.dir.angleTo(goal.dir) * RG;
    this.lift = travel > 120 ? Math.min(RG * 1.6, travel * 0.55) : 0;
    this.twDur = dur ?? (travel > 900 ? 3.2 : travel > 120 ? 2.6 : f.kind === 'globe' || f.kind === 'country' ? 2.0 : 1.35);
    if (instant || this.opts.reduced) this.twDur = 0.001;
    this.q1.setFromUnitVectors(this.from.dir, goal.dir);
    this.tw = 0;
    this.idle = 0;
    this.labelState.clear();
  }

  setNight(n: boolean) {
    this.nightT = n ? 1 : 0;
    if (this.opts.reduced) this.night = this.nightT;
  }

  setInset(x: number, y: number) {
    this.insetT = { x, y };
  }

  registerLabel(id: string, el: HTMLElement | null) {
    if (el) this.labels.set(id, el);
    else this.labels.delete(id);
    this.labelState.delete(id);
  }

  zoomBy(f: number) {
    this.aim.dist = THREE.MathUtils.clamp(this.aim.dist * Math.exp(f), MIN_DIST, MAX_DIST);
  }

  /** the city the camera is in, if any (the walk button needs one) */
  cityHere(): CityId | null {
    return this.level.kind === 'city' ? this.level.id : null;
  }

  get walking() {
    return !!this.walkCity;
  }

  /** start walking in the city under the camera; false if there is none */
  startWalk(): boolean {
    const id = this.cityHere();
    const city = id ? this.cities.get(id) : null;
    if (!city) return false;
    this.tw = 1;
    // start where the camera was looking, facing the same way
    const target = this.t1.copy(this.cur.dir).multiplyScalar(RG + this.cur.alt).applyMatrix4(city.inv);
    this.walker.setCity(city.blocks, city.build.water);
    this.walker.spawn(target.x, target.z + 3, this.cur.yaw);
    city.group.add(this.walker.root);
    this.walker.root.visible = true;
    this.walkCity = city;
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.opts.onWalk?.(true);
    return true;
  }

  stopWalk() {
    this.endWalk(true);
  }

  setStick(x: number, y: number) {
    this.stick = { x, y };
  }

  dispose() {
    this.disposed = true;
    People.all.clear();
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContext);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
    this.renderer.dispose();
  }

  /* ------------------------------------------------------------------ walking */

  private endWalk(fly: boolean) {
    const city = this.walkCity;
    if (!city) return;
    this.walkCity = null;
    this.walker.root.visible = false;
    city.group.remove(this.walker.root);
    // carry on from where the walk camera was, so leaving is smooth
    const w = this.walker;
    const at = this.t1.set(w.pos.x, 1.15, w.pos.y).applyMatrix4(city.group.matrix);
    const alt = at.length() - RG;
    this.cur = { dir: at.normalize().clone(), alt, dist: w.camDist, yaw: w.camYaw, pitch: w.camPitch };
    this.aim = camOf(this.cur);
    this.opts.onWalk?.(false);
    if (fly) {
      this.focus = { kind: 'city', id: city.id };
      this.setFocusKeepWalk({ kind: 'city', id: city.id });
    }
  }

  private setFocusKeepWalk(f: Focus) {
    const goal = this.goalFor(f);
    this.from = camOf(this.cur);
    this.to = goal;
    this.to.yaw = this.from.yaw + angDiff(this.from.yaw, goal.yaw);
    this.lift = 0;
    this.twDur = this.opts.reduced ? 0.001 : 1.6;
    this.q1.setFromUnitVectors(this.from.dir, goal.dir);
    this.tw = 0;
    this.level = this.levelOf(f);
  }

  private walkInput(): WalkInput {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    x += this.stick.x;
    y += this.stick.y;
    return { x, y, run: k.has('ShiftLeft') || k.has('ShiftRight') };
  }

  /* ------------------------------------------------------------------ camera */

  private levelOf(f: Focus): Focus {
    if (f.kind === 'globe' || f.kind === 'country' || f.kind === 'city') return f;
    const a = this.anchors.find((x) => x.id === f.id);
    return a?.city ? { kind: 'city', id: a.city } : { kind: 'globe' };
  }

  private countryOfLevel(f: Focus): string | null {
    if (f.kind === 'globe') return null;
    if (f.kind === 'country') return f.id;
    if (f.kind === 'city') return this.cities.get(f.id)?.country ?? null;
    return this.anchors.find((x) => x.id === f.id)?.country ?? null;
  }

  private camFromWorld(target: THREE.Vector3, dist: number, yaw: number, pitch: number): Cam {
    const len = target.length();
    return { dir: target.clone().divideScalar(len), alt: len - RG, dist, yaw, pitch };
  }

  private goalFor(f: Focus): Cam {
    const aspect = this.size.w / this.size.h || 1.6;
    const narrow = aspect < 0.9;
    if (f.kind === 'globe') {
      const d = (RG * 3.4) / Math.min(1, aspect * 0.8);
      return { dir: normalAt(62, 30), alt: 0, dist: Math.min(d, MAX_DIST), yaw: 0, pitch: Math.PI / 2 };
    }
    if (f.kind === 'country') {
      const c = this.countries.get(f.id)!;
      const d = c.def.view.dist / Math.min(1, aspect * 0.7);
      return this.camFromWorld(c.center, Math.min(d, c.def.view.dist * 2.4), 0, 1.08);
    }
    if (f.kind === 'city') {
      const c = this.cities.get(f.id)!;
      const t = this.t1.set(0, 2, 1.5).applyMatrix4(c.group.matrix);
      return this.camFromWorld(t, narrow ? 112 : 84, c.build.yaw, 0.92);
    }
    const a = this.anchors.find((x) => x.id === f.id)!;
    const city = this.cities.get(a.city!)!;
    const local = this.t2.copy(a.hit).applyMatrix4(city.inv);
    if (f.kind === 'place') return this.camFromWorld(this.t1.set(local.x, local.y + 1, local.z).applyMatrix4(city.group.matrix), narrow ? 40 : 28, city.build.yaw + 0.35, 0.55);
    if (f.kind === 'festival') return this.camFromWorld(this.t1.set(local.x, local.y, local.z + 1).applyMatrix4(city.group.matrix), narrow ? 44 : 32, city.build.yaw + 0.25, 0.7);
    return this.camFromWorld(a.hit, narrow ? 6.4 : 4.4, (a.ry ?? city.build.yaw) + FOOD_CAM, 0.34);
  }

  /** how high the ground is under a direction: a city's plinth, a country tile, or the sea */
  private groundAlt(dir: THREE.Vector3) {
    const p = this.t2.copy(dir).multiplyScalar(RG);
    for (const c of this.cities.values()) {
      const lift = this.countries.get(c.country)!.lift;
      if (p.distanceTo(c.origin) < R + 2 + lift) return lift + PL;
    }
    for (const c of this.countries.values()) {
      if (p.distanceTo(c.center) > 900) continue;
      const [x, z] = c.toLocal(p);
      if (inside(x, z, c.outline)) return c.lift;
    }
    return 0;
  }

  /** the point the camera looks at, and the local frame there */
  private frame(c: Cam) {
    const n = this.t1.copy(c.dir);
    const { e, s } = frameAt(n, this.t2, this.t3);
    return { n, e, s, target: this.v.copy(n).multiplyScalar(RG + c.alt) };
  }

  /** pitch as shown: far away it turns to look straight down at the globe */
  private pitchOf(c: Cam) {
    return THREE.MathUtils.lerp(c.pitch, Math.PI / 2 - 0.001, smooth(SPIN_FROM * 1.6, RG * 1.1, c.dist));
  }

  private step(dt: number) {
    if (this.tw < 1) {
      this.tw = Math.min(1, this.tw + dt / this.twDur);
      const e = ease(this.tw);
      const f = this.from, t = this.to;
      this.q0.identity().slerp(this.q1, e);
      this.cur.dir.copy(f.dir).applyQuaternion(this.q0).normalize();
      this.cur.alt = f.alt + (t.alt - f.alt) * e;
      this.cur.yaw = f.yaw + (t.yaw - f.yaw) * e;
      this.cur.pitch = f.pitch + (t.pitch - f.pitch) * e;
      this.cur.dist = Math.exp(Math.log(f.dist) + (Math.log(t.dist) - Math.log(f.dist)) * e) + this.lift * Math.sin(Math.PI * e);
      this.aim = camOf(this.cur);
      if (this.tw >= 1) this.aim = camOf(this.to);
    } else {
      // free camera: ease towards where the person is steering
      const k = 1 - Math.exp(-dt * 9);
      const q = this.q0.setFromUnitVectors(this.cur.dir, this.aim.dir);
      this.q1.identity().slerp(q, k);
      this.cur.dir.applyQuaternion(this.q1).normalize();
      this.cur.dist = Math.exp(Math.log(this.cur.dist) + (Math.log(this.aim.dist) - Math.log(this.cur.dist)) * k);
      this.cur.yaw += (this.aim.yaw - this.cur.yaw) * k;
      this.cur.pitch += (this.aim.pitch - this.cur.pitch) * k;
      // the look-at point rides on the ground under it
      const g = this.groundAlt(this.cur.dir) + Math.min(2, this.cur.dist * 0.02);
      this.cur.alt += (g - this.cur.alt) * (1 - Math.exp(-dt * 4));
      this.aim.alt = this.cur.alt;
      // the globe turns slowly by itself when nobody is touching it
      this.idle += dt;
      if (this.level.kind === 'globe' && this.idle > 3 && !this.drag && !this.opts.reduced) {
        const spin = this.q0.setFromAxisAngle(UP, dt * 0.025 * Math.min(1, (this.idle - 3) / 3));
        this.cur.dir.applyQuaternion(spin);
        this.aim.dir.applyQuaternion(spin);
      }
    }

    const { w, h } = this.size;
    let fogDist: number;
    let target: THREE.Vector3;
    if (this.walkCity) {
      const eye = this.t1, at = this.t2;
      this.walker.view(eye, at, dt);
      const m = this.walkCity.group.matrix;
      eye.applyMatrix4(m);
      at.applyMatrix4(m);
      this.camera.position.copy(eye);
      this.camera.up.copy(this.t3.setFromMatrixColumn(m, 1));
      this.camera.lookAt(at);
      target = this.v.copy(at);
      fogDist = 26;
      this.camera.near = 0.05;
      this.camera.far = 4000;
    } else {
      const c = this.cur;
      const p = this.pitchOf(c);
      const { n, e, s, target: T } = this.frame(c);
      // horizontal direction from the target towards the camera
      const hx = this.v2.set(Math.sin(c.yaw), Math.cos(c.yaw));
      const hor = this.hor.copy(e).multiplyScalar(hx.x).addScaledVector(s, hx.y);
      this.camera.position.copy(T).addScaledVector(n, Math.sin(p) * c.dist).addScaledVector(hor, Math.cos(p) * c.dist);
      this.camera.up.copy(n).multiplyScalar(Math.cos(p)).addScaledVector(hor, -Math.sin(p));
      this.camera.lookAt(T);
      target = T;
      fogDist = c.dist;
      this.camera.near = THREE.MathUtils.clamp(c.dist * 0.02, 0.05, 150);
      this.camera.far = c.dist + RG * 2.4;
    }
    this.inset.x += (this.insetT.x - this.inset.x) * (1 - Math.exp(-dt * 5));
    this.inset.y += (this.insetT.y - this.inset.y) * (1 - Math.exp(-dt * 5));
    this.camera.setViewOffset(w, h, this.inset.x / 2, this.inset.y / 2, w, h);
    this.camera.updateProjectionMatrix();
    if (!this.walkCity) this.holdPin(dt);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = fogDist * 1.25 + 10;
    fog.far = fogDist * 3.4 + 160;
    // sun, sky and shadows follow the place you look at
    const up = this.t3.copy(target).normalize();
    const { e: east, s: south } = frameAt(up, this.fe, this.fs);
    this.hemi.position.copy(up);
    const half = THREE.MathUtils.clamp(fogDist * 0.7, 14, 220);
    if (Math.abs(half - this.shadowHalf) > half * 0.04) {
      this.shadowHalf = half;
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.near = 1;
      sc.far = half * 4 + 260;
      sc.updateProjectionMatrix();
    }
    const L = this.shadowHalf + 90;
    this.sun.target.position.copy(target);
    this.sun.position.copy(target).addScaledVector(east, -0.45 * L).addScaledVector(up, 1.0 * L).addScaledVector(south, 0.62 * L);
    this.sun.target.updateMatrixWorld();
    this.sh.pxScale.value = (h * this.dpr) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    return target;
  }

  /** which level the camera is at, from how close it is and what is under it */
  private detect() {
    if (this.tw < 1 || this.walkCity) return;
    const c = this.cur;
    const T = this.t1.copy(c.dir).multiplyScalar(RG);
    const lv = this.level;
    let next: Focus = { kind: 'globe' };
    // a city: close, and over its plinth (a little sticky so the card does not flicker)
    let best: CityRec | null = null;
    for (const city of this.cities.values()) {
      const stay = lv.kind === 'city' && lv.id === city.id;
      const reach = stay ? R + 14 : R + 3;
      if (c.dist < (stay ? 230 : 160) && T.distanceTo(city.origin) < reach) best = city;
    }
    if (best) next = { kind: 'city', id: best.id };
    else {
      for (const k of this.countries.values()) {
        const stay = lv.kind !== 'globe' && this.countryOfLevel(lv) === k.id;
        if (c.dist > (stay ? 2300 : 1700) || T.distanceTo(k.center) > 1100) continue;
        const [x, z] = k.toLocal(T);
        const pad = stay ? 60 : 0;
        if (inside(x, z, k.outline) || (pad && Math.hypot(x - k.def.view.x, z - k.def.view.z) < 300 + pad)) {
          next = { kind: 'country', id: k.id };
          break;
        }
      }
    }
    const same = next.kind === lv.kind && (next.kind === 'globe' || (next as { id: string }).id === (lv as { id: string }).id);
    if (same) return;
    this.level = next;
    // a festival or food in this city is still "here"; anything else gives way
    const fc = this.levelOf(this.focus);
    const keep = fc.kind === next.kind && (next.kind === 'globe' || (fc as { id: string }).id === (next as { id: string }).id);
    if (!keep) {
      this.focus = next;
      this.opts.onArrive(next);
    }
    this.labelState.clear();
  }

  /* ------------------------------------------------------------------ frame */

  private loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(this.maxDt, Math.max(0.0001, raw));
    this.time += dt;
    this.sh.time.value = this.time;
    this.adapt(raw);

    if (this.night !== this.nightT) {
      const d = this.nightT - this.night;
      this.night = Math.abs(d) < 0.002 ? this.nightT : this.night + d * (1 - Math.exp(-dt * 2.6));
      this.applyNight();
    }
    if (this.walkCity) this.walker.update(dt, this.walkInput());
    const target = this.step(dt);
    this.detect();
    const camD = this.camera.position.distanceTo(target);
    for (const c of this.cities.values()) {
      const d = this.camera.position.distanceTo(c.origin);
      c.group.visible = d < 2200;
      const near = c.group.visible && camD < 200 && target.distanceTo(c.origin) < 50;
      if (c.group.visible) c.build.update(this.time, dt, near || this.walkCity === c);
    }
    for (const k of this.countries.values()) k.deco.visible = this.camera.position.distanceTo(k.center) < 3600;
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
    if (this.ptr.moved) {
      this.ptr.moved = false;
      this.updateHover();
    }
  };

  private adapt(raw: number) {
    if (raw > 0.25) return;
    this.frameEma += (raw - this.frameEma) * 0.08;
    if (this.frameEma > 1 / 48) {
      this.slowFor += raw;
      this.fastFor = 0;
    } else if (this.frameEma < 1 / 58) {
      this.fastFor += raw;
      this.slowFor = 0;
    } else {
      this.slowFor = this.fastFor = 0;
    }
    if (this.slowFor > 2.5 && this.dpr <= 0.75 && this.tier > 0) {
      // already at the lowest resolution and still slow: thin the crowds, then drop shadows
      this.setTier((this.tier - 1) as 0 | 1);
      this.slowFor = 0;
    } else if (this.slowFor > 1.2 && this.dpr > 0.75) {
      this.dpr = Math.max(0.75, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.size.w, this.size.h, false);
      this.slowFor = 0;
    } else if (this.fastFor > 5 && this.dpr < this.maxDpr) {
      this.dpr = Math.min(this.maxDpr, this.dpr + 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.size.w, this.size.h, false);
      this.fastFor = 0;
    }
  }

  /** 2 high, 1 medium (fewer people), 0 low (fewer still, no shadows) */
  private setTier(t: 0 | 1 | 2) {
    this.tier = t;
    const frac = t === 2 ? 1 : t === 1 ? 0.6 : 0.35;
    for (const p of People.all) p.setVisible(frac);
    const shadows = t > 0;
    if (this.sun.castShadow !== shadows) {
      this.sun.castShadow = shadows;
      this.renderer.shadowMap.enabled = shadows;
      // materials compiled with shadows need recompiling without them
      this.scene.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => (x.needsUpdate = true));
      });
    }
  }

  private applyNight() {
    const n = this.night;
    this.sh.night.value = n;
    const bg = this.scene.background as THREE.Color;
    bg.copy(DAY.bg).lerp(NIGHT.bg, n);
    (this.scene.fog as THREE.Fog).color.copy(bg);
    this.hemi.color.copy(DAY.sky).lerp(NIGHT.sky, n);
    this.hemi.groundColor.copy(DAY.ground).lerp(NIGHT.ground, n);
    this.hemi.intensity = DAY.hemi + (NIGHT.hemi - DAY.hemi) * n;
    this.sun.color.copy(DAY.sun).lerp(NIGHT.sun, n);
    this.sun.intensity = DAY.sunI + (NIGHT.sunI - DAY.sunI) * n;
    (this.mats.win as THREE.MeshBasicMaterial).color.copy(DAY.win).lerp(NIGHT.win, n);
    (this.mats.lamp as THREE.MeshBasicMaterial).color.copy(DAY.lamp).lerp(NIGHT.lamp, n);
    for (const l of this.landLines) l.value.copy(DAY.line).lerp(NIGHT.line, n);
    this.routeM.uniforms.uColor.value.copy(DAY.route).lerp(NIGHT.route, n);
  }

  /* ------------------------------------------------------------------ labels & picking */

  private visibleAnchors(): Anchor[] {
    const lv = this.level;
    if (lv.kind === 'globe') return this.anchors.filter((a) => a.kind === 'country');
    if (lv.kind === 'country') return this.anchors.filter((a) => a.kind === 'city' && a.country === lv.id);
    if (lv.kind === 'city') return this.anchors.filter((a) => a.kind !== 'city' && a.kind !== 'country' && a.city === lv.id);
    return [];
  }

  private updateLabels() {
    const vis = new Set(this.visibleAnchors().map((a) => a.id));
    const f = this.focus;
    const active = f.kind === 'festival' || f.kind === 'food' || f.kind === 'place' ? f.id : null;
    const { w, h } = this.size;
    const settled = this.tw > 0.55;
    const camPos = this.camera.position;
    for (const a of this.anchors) {
      const el = this.labels.get(a.id);
      if (!el) continue;
      let show = false;
      let x = -999, y = -999;
      if (vis.has(a.id)) {
        this.v.copy(a.pos).project(this.camera);
        x = (this.v.x * 0.5 + 0.5) * w;
        y = (-this.v.y * 0.5 + 0.5) * h;
        // hidden behind the globe?
        const facing = this.t1.copy(a.hit).normalize().dot(this.t2.copy(camPos).sub(a.hit).normalize()) > -0.05;
        const onScreen = this.v.z < 1 && x > -40 && x < w + 40 && y > (w < 640 ? 175 : 84) && y < h + 40;
        show = onScreen && facing && settled && !(active === a.id && a.kind === 'food');
      }
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const state = `${show ? 1 : 0}${active === a.id ? 1 : 0}${this.hover === a.id ? 1 : 0}`;
      if (this.labelState.get(a.id) !== state) {
        this.labelState.set(a.id, state);
        el.dataset.show = show ? '1' : '0';
        el.dataset.active = active === a.id ? '1' : '0';
        el.dataset.hover = this.hover === a.id ? '1' : '0';
      }
    }
  }

  private rayFrom(cx: number, cy: number) {
    const r = this.canvas.getBoundingClientRect();
    this.v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.camera);
    return this.ray.ray;
  }

  private pick(cx: number, cy: number): Anchor | null {
    const ray = this.rayFrom(cx, cy);
    let best: Anchor | null = null;
    let bestD = Infinity;
    const scale = Math.max(1, this.cur.dist / 300);
    for (const a of this.visibleAnchors()) {
      const r = a.kind === 'country' ? a.r * scale * 0.5 : a.r;
      const d = ray.distanceSqToPoint(a.hit);
      if (d < r * r) {
        const along = this.v.copy(a.hit).sub(ray.origin).dot(ray.direction);
        const score = along + (a.kind === 'food' ? -40 : 0);
        if (score < bestD) {
          bestD = score;
          best = a;
        }
      }
    }
    return best;
  }

  /** the point on the ground under the cursor */
  private groundUnder(cx: number, cy: number, out: THREE.Vector3) {
    const ray = this.rayFrom(cx, cy);
    this.sphere.radius = RG + this.cur.alt;
    return ray.intersectSphere(this.sphere, out);
  }

  private updateHover() {
    if (!this.ptr.inside || this.drag || this.walkCity) return this.setHover(null);
    const a = this.pick(this.ptr.x, this.ptr.y);
    this.setHover(a ? a.id : null);
  }

  private setHover(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    this.canvas.style.cursor = id ? 'pointer' : this.drag ? 'grabbing' : 'grab';
    this.opts.onHover?.(id);
  }

  /** the person took the controls: stop any flight where it is */
  private interrupt() {
    this.idle = 0;
    if (this.tw < 1) {
      this.tw = 1;
      this.aim = camOf(this.cur);
    }
    this.opts.onInteract?.();
  }

  private onContext = (e: Event) => e.preventDefault();
  private onLeave = () => {
    this.ptr.inside = false;
    this.setHover(null);
  };
  private onBlur = () => this.keys.clear();

  private onKey = (e: KeyboardEvent) => {
    if (!this.walkCity) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) {
      e.preventDefault();
      this.keys.add(e.code);
    }
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);

  private onDown = (e: PointerEvent) => {
    this.interrupt();
    this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.touches.size === 2) {
      const [a, b] = [...this.touches.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: this.aim.dist, a: Math.atan2(b.y - a.y, b.x - a.x), yaw: this.aim.yaw };
      this.drag = null;
      return;
    }
    // in walk mode on a phone, the left side is the stick (handled by the page)
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, pan: e.button === 2 || e.shiftKey };
    this.canvas.setPointerCapture?.(e.pointerId);
    this.canvas.style.cursor = 'grabbing';
  };

  private onMove = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.x = e.clientX;
    this.ptr.y = e.clientY;
    this.ptr.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && e.target === this.canvas;
    this.ptr.moved = true;
    if (this.touches.has(e.pointerId)) this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.touches.size === 2) {
      const [a, b] = [...this.touches.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.walkCity) {
        this.walker.camDist = THREE.MathUtils.clamp(this.walker.camDist * (this.pinch.d / d), 1.6, 9);
        this.pinch.d = d;
        return;
      }
      const nd = THREE.MathUtils.clamp(this.pinch.dist * (this.pinch.d / d), MIN_DIST, MAX_DIST);
      this.zoomTo(nd, (a.x + b.x) / 2, (a.y + b.y) / 2);
      if (this.aim.dist < SPIN_FROM) this.aim.yaw = this.pinch.yaw - angDiff(this.pinch.a, Math.atan2(b.y - a.y, b.x - a.x));
      return;
    }
    const dr = this.drag;
    if (!dr || dr.id !== e.pointerId) return;
    const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    dr.x = e.clientX;
    dr.y = e.clientY;
    if (this.walkCity) {
      this.walker.camYaw -= dx * 0.006;
      this.walker.camPitch = THREE.MathUtils.clamp(this.walker.camPitch + dy * 0.004, -0.05, 1.25);
      return;
    }
    if (dr.pan || this.aim.dist > SPIN_FROM) this.panBy(dx, dy);
    else {
      this.aim.yaw -= dx * 0.0055;
      this.aim.pitch = THREE.MathUtils.clamp(this.aim.pitch + dy * 0.004, 0.18, 1.45);
    }
  };

  /** drag the ground (or spin the globe): the point under the cursor follows it */
  private panBy(dx: number, dy: number) {
    const c = this.aim;
    const p = this.pitchOf(c);
    const perPx = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * c.dist) / this.size.h;
    // at the globe scale this turns into an angle, capped so a fast flick cannot flip it
    const { e, s } = frameAt(c.dir, this.t2, this.t3);
    const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
    // screen right and screen up, laid on the ground
    const right = this.v.copy(e).multiplyScalar(cy).addScaledVector(s, -sy);
    const fwd = new THREE.Vector3().copy(e).multiplyScalar(-sy).addScaledVector(s, -cy);
    const k = perPx * Math.min(1, (RG * 0.9) / Math.max(1, c.dist) + 0.15);
    const move = this.t1.copy(right).multiplyScalar(-dx * k).addScaledVector(fwd, (dy * k) / Math.max(0.35, Math.sin(p)));
    const ang = Math.min(0.5, move.length() / RG);
    if (ang < 1e-9) return;
    const axis = new THREE.Vector3().crossVectors(c.dir, move).normalize();
    c.dir.applyAxisAngle(axis, ang).normalize();
  }

  private zoomTo(dist: number, cx: number, cy: number) {
    this.aim.dist = THREE.MathUtils.clamp(dist, MIN_DIST, MAX_DIST);
    // closer in, the view tilts up from straight down towards the horizon
    const auto = THREE.MathUtils.lerp(0.62, Math.PI / 2, smooth(14, SPIN_FROM * 1.6, this.aim.dist));
    this.aim.pitch += (auto - this.aim.pitch) * 0.3;
    // the ground under the cursor stays under the cursor while the zoom settles
    const r = this.canvas.getBoundingClientRect();
    const nx = ((cx - r.left) / r.width) * 2 - 1, ny = -((cy - r.top) / r.height) * 2 + 1;
    if (this.zoomPin && Math.abs(this.zoomPin.nx - nx) < 0.01 && Math.abs(this.zoomPin.ny - ny) < 0.01) {
      this.zoomPin.t = 0;
      return;
    }
    if (this.groundUnder(cx, cy, this.t1)) this.zoomPin = { p: this.t1.clone().normalize(), nx, ny, t: 0 };
    else this.zoomPin = null;
  }

  /** turn the camera round the globe so the pinned ground point is back under the cursor */
  private holdPin(dt: number) {
    const pin = this.zoomPin;
    if (!pin) return;
    pin.t += dt;
    if (this.drag || this.tw < 1 || pin.t > 1.2) {
      this.zoomPin = null;
      return;
    }
    this.camera.updateMatrixWorld();
    this.v2.set(pin.nx, pin.ny);
    this.ray.setFromCamera(this.v2, this.camera);
    this.sphere.radius = RG + this.cur.alt;
    const q = this.ray.ray.intersectSphere(this.sphere, this.t3);
    if (!q) return;
    q.normalize();
    // the camera turns by the rotation that brings what is under the cursor (q) onto the pin
    this.q0.setFromUnitVectors(q, pin.p);
    this.cur.dir.applyQuaternion(this.q0).normalize();
    this.aim.dir.applyQuaternion(this.q0).normalize();
  }

  private onUp = (e: PointerEvent) => {
    this.touches.delete(e.pointerId);
    if (this.touches.size < 2) this.pinch = null;
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    this.canvas.style.cursor = this.hover ? 'pointer' : 'grab';
    if (!this.walkCity && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) {
      const a = this.pick(e.clientX, e.clientY);
      if (a) this.opts.onPick(a.kind === 'country' ? { kind: 'country', id: a.id } : a.kind === 'city' ? { kind: 'city', id: a.city! } : { kind: a.kind, id: a.id });
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.interrupt();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (this.walkCity) {
      this.walker.camDist = THREE.MathUtils.clamp(this.walker.camDist * Math.exp(dy * 0.0012), 1.6, 9);
      return;
    }
    this.zoomTo(this.aim.dist * Math.exp(dy * 0.0016), e.clientX, e.clientY);
  };

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === this.size.w && h === this.size.h) return;
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.started && this.tw >= 1 && (this.focus.kind === 'globe' || this.focus.kind === 'country')) this.aim.dist = this.goalFor(this.focus).dist;
  }
}
