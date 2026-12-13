/**
 * The festival world: one renderer, one scene, a camera rig that glides between the map, a city,
 * a festival and a food, and HTML labels pinned to 3D anchors.
 *
 * Smoothness: each city is three merged draw calls, particles move on the GPU, nothing allocates
 * per frame, shaders are compiled before the first frame, and the pixel ratio steps down if the
 * device cannot hold the frame rate (and back up when it can).
 */
import * as THREE from 'three';
import type { CityId, Country } from '@/content/festivals';
import { haloPoints, type Bucket } from './kit';
import { glowMats, haloMat, landMat, makeShared, particles, routeMat, toon, voidMat, waterMat, type Shared } from './materials';
import { buildGermany, toXZ } from './germany';
import { CITY_BUILDERS, FOOD_YAW, type CityBuild } from './cities';
import { PL, R } from './parts';
import { foodKit } from './foods';
import { Robot } from './robot';

export type Focus = { kind: 'overview' } | { kind: 'city'; id: CityId } | { kind: 'festival'; id: string } | { kind: 'food'; id: string };

type Anchor = { id: string; kind: 'city' | 'festival' | 'food'; city: CityId; pos: THREE.Vector3; hit: THREE.Vector3; r: number };
type Cam = { tx: number; ty: number; tz: number; dist: number; yaw: number; pitch: number };

const DAY = {
  bg: new THREE.Color('#e7e1d3'),
  dot: new THREE.Color('#d3cab6'),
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
  dot: new THREE.Color('#14232b'),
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

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export type WorldOpts = {
  night: boolean;
  reduced: boolean;
  onPick: (f: Focus) => void;
  onHover?: (id: string | null) => void;
};

export class World {
  renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.5, 3000);
  private sh: Shared = makeShared();
  private hemi = new THREE.HemisphereLight();
  private sun = new THREE.DirectionalLight();
  private mats: Record<Bucket, THREE.Material>;
  private haloM: THREE.ShaderMaterial;
  private voidM: THREE.ShaderMaterial;
  private waterM: THREE.ShaderMaterial;
  private routeM: THREE.ShaderMaterial;
  private landLine: { value: THREE.Color };
  private cities = new Map<CityId, { build: CityBuild; origin: THREE.Vector3 }>();
  private foods = new Map<string, { obj: THREE.Group; base: THREE.Vector3; spin: number }>();
  private anchors: Anchor[] = [];
  private labels = new Map<string, HTMLElement>();
  private labelState = new Map<string, string>();
  private robot: Robot;

  private cur: Cam = { tx: 0, ty: 0, tz: 0, dist: 400, yaw: 0, pitch: 1.0 };
  private from: Cam = { ...this.cur };
  private to: Cam = { ...this.cur };
  private lift = 0;
  private tw = 1;
  private twDur = 1;
  private user = { yaw: 0, pitch: 0, zoom: 0, px: 0, pz: 0 };
  private userT = { yaw: 0, pitch: 0, zoom: 0, px: 0, pz: 0 };
  private focus: Focus = { kind: 'overview' };
  private night = 0;
  private nightT = 0;
  private inset = { x: 0, y: 0 };
  private insetT = { x: 0, y: 0 };
  private size = { w: 1, h: 1 };
  private dpr = 1;
  private maxDpr = 1;
  private frameEma = 1 / 60;
  private slowFor = 0;
  private fastFor = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private disposed = false;
  private hover: string | null = null;
  private ptr = { x: 0, y: 0, inside: false, moved: false };
  private drag: { id: number; x: number; y: number; sx: number; sy: number; pan: boolean } | null = null;
  private pinch: { d: number; zoom: number } | null = null;
  private touches = new Map<number, { x: number; y: number }>();
  private ray = new THREE.Raycaster();
  private v = new THREE.Vector3();
  private v2 = new THREE.Vector2();
  private ro!: ResizeObserver;
  private country: Country;
  private opts: WorldOpts;
  private canvas: HTMLCanvasElement;
  private shadowHalf = 0;
  private started = false;
  /** longest simulated step; ?capture lifts it so slow software renderers still reach the end of a flight */
  private maxDt = typeof location !== 'undefined' && location.search.includes('capture') ? 0.6 : 0.05;
  ready: Promise<void>;

  constructor(canvas: HTMLCanvasElement, country: Country, opts: WorldOpts) {
    this.canvas = canvas;
    this.country = country;
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr);

    this.night = this.nightT = opts.night ? 1 : 0;
    this.sh.night.value = this.night;

    // lights
    this.scene.add(this.hemi);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog(DAY.bg.clone(), 300, 900);
    this.scene.background = DAY.bg.clone();

    // materials
    const glow = glowMats();
    this.mats = { solid: toon(), win: glow.win, lamp: glow.lamp };
    this.haloM = haloMat(this.sh);
    this.voidM = voidMat(this.sh);
    this.waterM = waterMat(this.sh);
    this.routeM = routeMat(this.sh);

    // map
    const cityXZ = country.cities.map((c) => {
      const [x, z] = toXZ(...c.at);
      const nudge: Record<string, [number, number]> = { koeln: [5, 0], muenchen: [0, -5] };
      const [nx, nz] = nudge[c.id] ?? [0, 0];
      return { id: c.id, x: x + nx, z: z + nz };
    });
    const map = buildGermany(cityXZ.map((c) => ({ x: c.x, z: c.z, r: R + 2 })));
    const land = landMat(
      cityXZ.map((c) => new THREE.Vector3(c.x, c.z, 1.2)),
      this.sh,
    );
    this.landLine = land.line;
    const landMesh = new THREE.Mesh(map.land, land.mat);
    landMesh.receiveShadow = true;
    landMesh.castShadow = true;
    this.scene.add(landMesh);
    map.rivers.forEach((g) => {
      const m = new THREE.Mesh(g, this.waterM);
      m.renderOrder = 1;
      this.scene.add(m);
    });
    const mapDeco = map.kit.build(this.mats);
    if (map.kit.halos.length) mapDeco.add(haloPoints(map.kit.halos, this.haloM));
    this.scene.add(mapDeco);
    const voidPlane = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), this.voidM);
    voidPlane.rotation.x = -Math.PI / 2;
    voidPlane.position.y = -6;
    voidPlane.receiveShadow = false;
    this.scene.add(voidPlane);

    // cities
    const ctx = { mats: this.mats, halo: this.haloM };
    for (const c of cityXZ) {
      const build = CITY_BUILDERS[c.id as CityId](ctx);
      const origin = new THREE.Vector3(c.x, PL, c.z);
      const g = build.kit.build(this.mats);
      if (build.kit.halos.length) g.add(haloPoints(build.kit.halos, this.haloM));
      build.dynamic.forEach((d) => g.add(d));
      if (build.water) {
        const w = new THREE.Mesh(build.water, this.waterM);
        g.add(w);
      }
      for (const p of build.particles) {
        const pts = particles(p.kind, p.n, p.r, p.h, this.sh, p.palette);
        pts.position.set(p.x, p.kind === 'smoke' ? 2 : 0, p.z);
        g.add(pts);
      }
      g.position.copy(origin);
      g.updateMatrixWorld(true);
      this.scene.add(g);
      this.cities.set(c.id as CityId, { build, origin });
      const meta = country.cities.find((x) => x.id === c.id)!;
      this.anchors.push({ id: c.id, kind: 'city', city: meta.id, pos: new THREE.Vector3(c.x, PL + 24, c.z), hit: new THREE.Vector3(c.x, PL, c.z), r: R + 1 });
      for (const [fid, p] of Object.entries(build.festival)) {
        const pos = p.clone().add(origin);
        this.anchors.push({ id: fid, kind: 'festival', city: meta.id, pos: pos.clone().setY(pos.y + 3.2), hit: pos, r: 4.2 });
      }
      for (const [fid, p] of Object.entries(build.food)) {
        const base = p.clone().add(origin);
        const fk = foodKit(fid);
        const obj = fk.build(this.mats);
        obj.position.copy(base).setY(base.y + 0.55);
        obj.scale.setScalar(1.05);
        this.scene.add(obj);
        this.foods.set(fid, { obj, base, spin: Math.random() * 6 });
        this.anchors.push({ id: fid, kind: 'food', city: meta.id, pos: base.clone().setY(base.y + 3.4), hit: base.clone().setY(base.y + 1.2), r: 2.0 });
      }
    }

    // the route: Hildesheim → Köln → München, arcing over the map
    {
      const order = country.cities.map((c) => cityXZ.find((x) => x.id === c.id)!);
      for (let i = 0; i < order.length - 1; i++) {
        const a = new THREE.Vector3(order[i].x, PL, order[i].z), b = new THREE.Vector3(order[i + 1].x, PL, order[i + 1].z);
        const dir = b.clone().sub(a).setY(0).normalize();
        const a1 = a.clone().addScaledVector(dir, R + 1.5);
        const b1 = b.clone().addScaledVector(dir, -(R + 1.5));
        const mid = a1.clone().lerp(b1, 0.5);
        mid.y = 4 + a1.distanceTo(b1) * 0.12;
        const seg = new THREE.QuadraticBezierCurve3(a1, mid, b1);
        const len = seg.getLength();
        const tube = new THREE.TubeGeometry(seg, 120, 0.26, 6, false);
        const m = this.routeM.clone();
        m.uniforms = { ...this.routeM.uniforms, uLen: { value: len } };
        const mesh = new THREE.Mesh(tube, m);
        this.scene.add(mesh);
      }
    }

    // the robot
    const robotMat = toon({ vertexColors: false });
    this.robot = new Robot(robotMat, this.haloM);
    this.scene.add(this.robot.group);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    // start high above, ready to descend
    const ov = this.goalFor({ kind: 'overview' });
    this.cur = { ...ov, dist: ov.dist * 2.4, pitch: 1.42, yaw: ov.yaw - 0.5 };
    this.from = { ...this.cur };
    this.to = { ...this.cur };
    const first = this.cities.get(country.cities[0].id)!;
    this.robot.place(first.origin.clone().setY(PL + 30), 6);

    // events
    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContext);
    canvas.addEventListener('pointerleave', this.onLeave);

    this.applyNight();
    this.place();
    this.ready = this.warm();
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __world: World }).__world = this;
  }

  /** compile every shader and upload every buffer before the first visible frame */
  private async warm() {
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch {
      this.renderer.compile(this.scene, this.camera);
    }
    this.renderer.render(this.scene, this.camera);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ------------------------------------------------------------------ public API */

  start() {
    this.started = true;
    this.setFocus(this.focus, false, 3.4);
  }

  setFocus(f: Focus, instant = false, dur?: number) {
    const prevCity = this.cityOf(this.focus);
    this.focus = f;
    const goal = this.goalFor(f);
    // fold the user's orbit into the starting point, then hand control back to the tween
    this.from = this.applied();
    this.user = { yaw: 0, pitch: 0, zoom: 0, px: 0, pz: 0 };
    this.userT = { ...this.user };
    this.to = goal;
    this.to.yaw = this.from.yaw + angDiff(this.from.yaw, goal.yaw);
    const travel = Math.hypot(goal.tx - this.from.tx, goal.tz - this.from.tz);
    const nextCity = this.cityOf(f);
    const crossing = prevCity !== nextCity && prevCity && nextCity;
    this.lift = crossing ? Math.min(160, travel * 0.75) : 0;
    this.twDur = dur ?? (crossing ? 2.6 : f.kind === 'overview' || !prevCity ? 2.1 : 1.35);
    if (instant || this.opts.reduced) this.twDur = 0.001;
    this.tw = 0;
    this.labelState.clear();
  }

  setNight(n: boolean) {
    this.nightT = n ? 1 : 0;
    if (this.opts.reduced) this.night = this.nightT;
  }

  /** pixels covered by UI on the right (desktop panel) and bottom (mobile sheet) */
  setInset(x: number, y: number) {
    this.insetT = { x, y };
  }

  registerLabel(id: string, el: HTMLElement | null) {
    if (el) this.labels.set(id, el);
    else this.labels.delete(id);
    this.labelState.delete(id);
  }

  zoomBy(f: number) {
    this.userT.zoom = THREE.MathUtils.clamp(this.userT.zoom + f, -0.7, 0.6);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContext);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
    this.renderer.dispose();
  }

  /* ------------------------------------------------------------------ camera */

  private cityOf(f: Focus): CityId | null {
    if (f.kind === 'overview') return null;
    if (f.kind === 'city') return f.id;
    if (f.kind === 'festival') return this.country.festivals.find((x) => x.id === f.id)?.city ?? null;
    return this.country.foods.find((x) => x.id === f.id)?.city ?? null;
  }

  private goalFor(f: Focus): Cam {
    const aspect = this.size.w / this.size.h || 1.6;
    const narrow = aspect < 0.9;
    if (f.kind === 'overview') {
      const d = 430 / Math.min(1, aspect * 0.7);
      return { tx: 0, ty: 0, tz: 4, dist: Math.min(d, 1100), yaw: 0.0, pitch: 1.08 };
    }
    if (f.kind === 'city') {
      const c = this.cities.get(f.id)!;
      return { tx: c.origin.x, ty: c.origin.y + 2, tz: c.origin.z + 1.5, dist: narrow ? 112 : 84, yaw: c.build.yaw, pitch: 0.92 };
    }
    const a = this.anchors.find((x) => x.id === f.id)!;
    const city = this.cities.get(a.city)!;
    if (f.kind === 'festival') return { tx: a.hit.x, ty: a.hit.y, tz: a.hit.z + 1, dist: narrow ? 44 : 32, yaw: city.build.yaw + 0.25, pitch: 0.7 };
    return { tx: a.hit.x, ty: a.hit.y + 0.2, tz: a.hit.z, dist: narrow ? 16 : 11.5, yaw: city.build.yaw + FOOD_YAW, pitch: 0.56 };
  }

  /** current camera with the user's orbit applied */
  private applied(): Cam {
    const c = this.cur, u = this.user;
    return {
      tx: c.tx + u.px,
      ty: c.ty,
      tz: c.tz + u.pz,
      dist: c.dist * Math.exp(u.zoom),
      yaw: c.yaw + u.yaw,
      pitch: THREE.MathUtils.clamp(c.pitch + u.pitch, 0.22, 1.45),
    };
  }

  private step(dt: number) {
    // tween
    if (this.tw < 1) {
      this.tw = Math.min(1, this.tw + dt / this.twDur);
      const e = ease(this.tw);
      const f = this.from, t = this.to;
      this.cur.tx = f.tx + (t.tx - f.tx) * e;
      this.cur.ty = f.ty + (t.ty - f.ty) * e;
      this.cur.tz = f.tz + (t.tz - f.tz) * e;
      this.cur.yaw = f.yaw + (t.yaw - f.yaw) * e;
      this.cur.pitch = f.pitch + (t.pitch - f.pitch) * e;
      // distance eases in log space so zooming feels even; it rises mid-flight between cities
      this.cur.dist = Math.exp(Math.log(f.dist) + (Math.log(t.dist) - Math.log(f.dist)) * e) + this.lift * Math.sin(Math.PI * e);
    }
    // user orbit, damped
    const k = 1 - Math.exp(-dt * 9);
    const u = this.user, ut = this.userT;
    u.yaw += (ut.yaw - u.yaw) * k;
    u.pitch += (ut.pitch - u.pitch) * k;
    u.zoom += (ut.zoom - u.zoom) * k;
    u.px += (ut.px - u.px) * k;
    u.pz += (ut.pz - u.pz) * k;
    // the overview drifts slowly by itself
    const idle = this.focus.kind === 'overview' && this.tw >= 1 && !this.drag && !this.opts.reduced ? Math.sin(this.time * 0.07) * 0.06 : 0;
    const a = this.applied();
    a.yaw += idle;
    const cp = Math.cos(a.pitch);
    this.camera.position.set(a.tx + Math.sin(a.yaw) * cp * a.dist, a.ty + Math.sin(a.pitch) * a.dist, a.tz + Math.cos(a.yaw) * cp * a.dist);
    this.v.set(a.tx, a.ty, a.tz);
    this.camera.lookAt(this.v);
    this.camera.near = Math.max(0.3, a.dist * 0.02);
    this.camera.far = a.dist * 6 + 400;
    // UI insets shift the picture so the subject stays in the open area
    this.inset.x += (this.insetT.x - this.inset.x) * k * 0.6;
    this.inset.y += (this.insetT.y - this.inset.y) * k * 0.6;
    const { w, h } = this.size;
    this.camera.setViewOffset(w, h, this.inset.x / 2, this.inset.y / 2, w, h);
    this.camera.updateProjectionMatrix();
    // fog follows the distance
    const fog = this.scene.fog as THREE.Fog;
    fog.near = a.dist * 1.25;
    fog.far = a.dist * 3.4 + 120;
    // sun and shadow frustum follow the target
    const half = THREE.MathUtils.clamp(a.dist * 0.7, 14, 200);
    if (Math.abs(half - this.shadowHalf) > half * 0.04) {
      this.shadowHalf = half;
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.near = 1;
      sc.far = half * 4 + 200;
      sc.updateProjectionMatrix();
    }
    // snap the light to shadow texels so edges do not shimmer while the camera moves
    const texel = (this.shadowHalf * 2) / 2048;
    const sx = Math.round(a.tx / texel) * texel, sz = Math.round(a.tz / texel) * texel;
    this.sun.target.position.set(sx, 0, sz);
    this.sun.position.set(sx - 0.45 * (this.shadowHalf + 80), 1.0 * (this.shadowHalf + 80), sz + 0.62 * (this.shadowHalf + 80));
    this.sun.target.updateMatrixWorld();
    this.sh.pxScale.value = (h * this.dpr) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    return a;
  }

  private place() {
    this.step(0);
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
    const cam = this.step(dt);
    for (const c of this.cities.values()) c.build.update(this.time, dt);
    // food: slow turn and bob; the focused one turns a little faster and grows
    for (const [id, f] of this.foods) {
      const on = this.focus.kind === 'food' && this.focus.id === id;
      f.spin += dt * (on ? 0.55 : 0.3);
      f.obj.rotation.y = f.spin;
      f.obj.position.y = f.base.y + 0.55 + Math.sin(this.time * 1.4 + f.spin) * 0.08;
      const s = f.obj.scale.x + ((on ? 1.25 : 1.05) - f.obj.scale.x) * (1 - Math.exp(-dt * 4));
      f.obj.scale.setScalar(s);
    }
    this.updateRobot(cam);
    this.robot.update(this.time, dt, cam.yaw, this.opts.reduced);
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
    if (this.ptr.moved) {
      this.ptr.moved = false;
      this.updateHover();
    }
  };

  private updateRobot(cam: Cam) {
    const f = this.focus;
    // beside the subject, on the right of the screen
    const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    if (f.kind === 'overview') {
      const first = this.cities.get(this.country.cities[0].id)!;
      this.robot.goal.set(first.origin.x + rx * 34, PL + 22, first.origin.z + rz * 34);
      this.robot.scaleGoal = 8;
      return;
    }
    if (f.kind === 'city') {
      const c = this.cities.get(f.id)!;
      const fid = Object.keys(c.build.festival)[0];
      const a = this.anchors.find((x) => x.id === fid)!;
      this.robot.goal.set(a.hit.x + rx * 6, a.hit.y + 7, a.hit.z + rz * 6);
      this.robot.scaleGoal = 2.2;
      return;
    }
    const a = this.anchors.find((x) => x.id === f.id)!;
    if (f.kind === 'festival') {
      this.robot.goal.set(a.hit.x + rx * 4.2, a.hit.y + 3.2, a.hit.z + rz * 4.2 + 1.5);
      this.robot.scaleGoal = 1.1;
    } else {
      this.robot.goal.set(a.hit.x + rx * 2.6, a.hit.y + 1.6, a.hit.z + rz * 2.6 + 0.6);
      this.robot.scaleGoal = 0.62;
    }
  }

  /** step the pixel ratio down when frames run long, back up when there is headroom */
  private adapt(raw: number) {
    if (raw > 0.25) return; // tab switch or a hiccup: ignore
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
    if (this.slowFor > 1.2 && this.dpr > 0.75) {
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

  private applyNight() {
    const n = this.night;
    this.sh.night.value = n;
    const bg = this.scene.background as THREE.Color;
    bg.copy(DAY.bg).lerp(NIGHT.bg, n);
    (this.scene.fog as THREE.Fog).color.copy(bg);
    this.voidM.uniforms.uBg.value.copy(bg);
    this.voidM.uniforms.uDot.value.copy(DAY.dot).lerp(NIGHT.dot, n);
    this.hemi.color.copy(DAY.sky).lerp(NIGHT.sky, n);
    this.hemi.groundColor.copy(DAY.ground).lerp(NIGHT.ground, n);
    this.hemi.intensity = DAY.hemi + (NIGHT.hemi - DAY.hemi) * n;
    this.sun.color.copy(DAY.sun).lerp(NIGHT.sun, n);
    this.sun.intensity = DAY.sunI + (NIGHT.sunI - DAY.sunI) * n;
    (this.mats.win as THREE.MeshBasicMaterial).color.copy(DAY.win).lerp(NIGHT.win, n);
    (this.mats.lamp as THREE.MeshBasicMaterial).color.copy(DAY.lamp).lerp(NIGHT.lamp, n);
    this.landLine.value.copy(DAY.line).lerp(NIGHT.line, n);
    this.routeM.uniforms.uColor.value.copy(DAY.route).lerp(NIGHT.route, n);
  }

  /* ------------------------------------------------------------------ labels & picking */

  private visibleAnchors(): Anchor[] {
    const city = this.cityOf(this.focus);
    if (!city) return this.anchors.filter((a) => a.kind === 'city');
    return this.anchors.filter((a) => a.kind !== 'city' && a.city === city);
  }

  private updateLabels() {
    const vis = new Set(this.visibleAnchors().map((a) => a.id));
    const active = this.focus.kind === 'festival' || this.focus.kind === 'food' ? this.focus.id : null;
    const { w, h } = this.size;
    const settled = this.tw > 0.55;
    for (const a of this.anchors) {
      const el = this.labels.get(a.id);
      if (!el) continue;
      this.v.copy(a.pos).project(this.camera);
      const x = (this.v.x * 0.5 + 0.5) * w;
      const y = (-this.v.y * 0.5 + 0.5) * h;
      const onScreen = this.v.z < 1 && x > -40 && x < w + 40 && y > 40 && y < h + 40;
      const show = vis.has(a.id) && onScreen && settled && !(active === a.id && a.kind === 'food');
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

  private pick(cx: number, cy: number): Anchor | null {
    const r = this.canvas.getBoundingClientRect();
    this.v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.camera);
    let best: Anchor | null = null;
    let bestD = Infinity;
    for (const a of this.visibleAnchors()) {
      const d = this.ray.ray.distanceSqToPoint(a.hit);
      if (d < a.r * a.r) {
        const along = this.v.copy(a.hit).sub(this.ray.ray.origin).dot(this.ray.ray.direction);
        // prefer the smaller targets (food over festival) when they overlap
        const score = along + (a.kind === 'food' ? -40 : 0);
        if (score < bestD) {
          bestD = score;
          best = a;
        }
      }
    }
    return best;
  }

  private updateHover() {
    if (!this.ptr.inside || this.drag) return this.setHover(null);
    const a = this.pick(this.ptr.x, this.ptr.y);
    this.setHover(a ? a.id : null);
  }

  private setHover(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    this.canvas.style.cursor = id ? 'pointer' : this.drag ? 'grabbing' : 'grab';
    this.opts.onHover?.(id);
  }

  private onContext = (e: Event) => e.preventDefault();
  private onLeave = () => {
    this.ptr.inside = false;
    this.setHover(null);
  };

  private onDown = (e: PointerEvent) => {
    this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.touches.size === 2) {
      const [a, b] = [...this.touches.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: this.userT.zoom };
      this.drag = null;
      return;
    }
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
      this.userT.zoom = THREE.MathUtils.clamp(this.pinch.zoom - Math.log(d / this.pinch.d), -0.7, 0.6);
      return;
    }
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    if (d.pan) {
      const a = this.applied();
      const s = a.dist * 0.0016;
      const c = Math.cos(a.yaw), sn = Math.sin(a.yaw);
      this.userT.px -= (dx * c + dy * sn / Math.max(0.4, Math.sin(a.pitch))) * s;
      this.userT.pz -= (-dx * sn + dy * c / Math.max(0.4, Math.sin(a.pitch))) * s;
      const lim = this.focus.kind === 'overview' ? 140 : 26;
      const l = Math.hypot(this.userT.px, this.userT.pz);
      if (l > lim) {
        this.userT.px *= lim / l;
        this.userT.pz *= lim / l;
      }
    } else {
      this.userT.yaw -= dx * 0.0055;
      const base = this.cur.pitch;
      this.userT.pitch = THREE.MathUtils.clamp(this.userT.pitch + dy * 0.004, 0.22 - base, 1.42 - base);
    }
  };

  private onUp = (e: PointerEvent) => {
    this.touches.delete(e.pointerId);
    if (this.touches.size < 2) this.pinch = null;
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    this.canvas.style.cursor = this.hover ? 'pointer' : 'grab';
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) {
      const a = this.pick(e.clientX, e.clientY);
      if (a) this.opts.onPick(a.kind === 'city' ? { kind: 'city', id: a.city } : { kind: a.kind, id: a.id });
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    this.userT.zoom = THREE.MathUtils.clamp(this.userT.zoom + dy * 0.0012, -0.7, 0.6);
  };

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === this.size.w && h === this.size.h) return;
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // keep the goal framing right for the new aspect
    if (this.started && this.tw >= 1) {
      const g = this.goalFor(this.focus);
      this.cur.dist = g.dist;
    }
  }
}

