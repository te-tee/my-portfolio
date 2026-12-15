/**
 * The world renderer: one WebGL2 renderer, a physical sky and sun, a local reflection probe,
 * cinematic post-processing (ambient occlusion, bloom, filmic tone mapping, grade) and a simple
 * walking camera. Places (Yangon, the meadow, later Hildesheim) plug in as `Place` objects.
 */
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { GradeShader } from './grade';
import type { Place, Shot } from './types';
import { makeWalker, type Walker } from './walker';

export type Quality = 'high' | 'low';
export type ViewMode = 'diorama' | 'street';

/** The minimap's picture of a place: a 2D canvas of the ground rectangle [x0, z0, x1, z1] seen from above. */
export type MapShot = { image: HTMLCanvasElement; bounds: [number, number, number, number]; radius: number; base: string };

const TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap'] as const;

/** Free the GPU memory of everything under a node: geometry, materials and their textures. */
function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mats = ([] as (THREE.Material | undefined)[]).concat(m.material as THREE.Material | THREE.Material[] | undefined);
    for (const mat of mats) {
      if (!mat) continue;
      const rec = mat as unknown as Record<string, unknown>;
      for (const k of TEX_KEYS) {
        const tex = rec[k] as THREE.Texture | undefined;
        if (tex && !tex.userData?.keep) tex.dispose();
      }
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      for (const u of Object.values(uniforms ?? {})) {
        const v = u.value as THREE.Texture | null | undefined;
        if (v && v.isTexture && !v.userData?.keep) v.dispose();
      }
      mat.dispose();
    }
  });
}

/**
 * Clears any NaN or infinite pixel before bloom. Some GPUs (Apple's among them) turn an edge-case
 * shader value into NaN, and bloom's blur then smears one bad pixel into large black blocks.
 */
const SanitizeShader = {
  name: 'SanitizeShader',
  uniforms: { tDiffuse: { value: null as THREE.Texture | null } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = vec4(min(c.rgb, vec3(64.0)), c.a);
    }
  `,
};

/** Ambient occlusion at half resolution: a quarter of the cost, and the soft result looks the same. */
/** The layer of meshes that draw their own normals for ambient occlusion (see HalfGTAOPass). */
export const AO_OWN = 7;

class HalfGTAOPass extends GTAOPass {
  constructor(scene: THREE.Scene, camera: THREE.Camera, w: number, h: number) {
    super(scene, camera, w, h);
    // never let ambient occlusion black a pixel out: a bad sample (NaN) means no occlusion, and even
    // geometry right in front of the lens keeps 30% of its light
    this.blendMaterial.fragmentShader = /* glsl */ `
      uniform float intensity;
      uniform sampler2D tDiffuse;
      varying vec2 vUv;
      void main() {
        vec4 texel = texture2D(tDiffuse, vUv);
        float ao = texel.r;
        if (isnan(ao) || isinf(ao)) ao = 1.0;
        ao = clamp(ao, 0.3, 1.0);
        gl_FragColor = vec4(vec3(mix(1.0, ao, intensity)), 1.0);
      }`;
    this.blendMaterial.needsUpdate = true;
    // Bodies posed in their own vertex shader (the street's people) would show in their rest pose under
    // the pass's plain normal material, so they're left out of it and drawn again with their own
    // posed normal material (`userData.aoMaterial`), on layer AO_OWN, into the same buffers.
    type Render = (r: THREE.WebGLRenderer, m: THREE.Material, t: THREE.WebGLRenderTarget, c?: number, a?: number) => void;
    const self = this as unknown as { _renderOverride: Render; normalMaterial: THREE.Material };
    const base = self._renderOverride.bind(this);
    const own: THREE.Mesh[] = [];
    self._renderOverride = (r, m, t, c, a) => {
      own.length = 0;
      if (m === self.normalMaterial) {
        scene.traverseVisible((o) => {
          if (o.userData.aoMaterial) own.push(o as THREE.Mesh);
        });
      }
      for (const o of own) o.visible = false;
      base(r, m, t, c, a);
      for (const o of own) o.visible = true;
      if (!own.length) return;
      const mats = own.map((o) => o.material);
      for (const o of own) o.material = o.userData.aoMaterial;
      const mask = camera.layers.mask;
      const bg = scene.background;
      const auto = r.autoClear;
      camera.layers.set(AO_OWN);
      scene.background = null;
      r.autoClear = false;
      r.setRenderTarget(t);
      r.render(scene, camera);
      r.autoClear = auto;
      scene.background = bg;
      camera.layers.mask = mask;
      own.forEach((o, i) => (o.material = mats[i]));
    };
  }

  setSize(width: number, height: number) {
    super.setSize(Math.max(1, Math.ceil(width / 2)), Math.max(1, Math.ceil(height / 2)));
  }
}

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.25, 6000);
  readonly scene = new THREE.Scene();
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private aoPass: GTAOPass | null = null;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private sanitize = new ShaderPass(SanitizeShader);
  // resolution steps down on machines that can't keep up; it never climbs back, so it can't oscillate
  private maxRatio = 1;
  private ratio = 1;
  private pendingRatio = 0;
  private needsResize = false;
  private onWindowResize = () => {
    if (this.running) this.needsResize = true;
    else this.resize();
  };
  private slowWindows = 0;
  private frameTimes: number[] = [];
  private lastScale = 0;
  private shadowFrames = 0;
  private onVisibility = () => {
    if (document.hidden) cancelAnimationFrame(this.raf);
    else if (this.running) {
      this.last = performance.now();
      this.frameTimes.length = 0;
      this.raf = requestAnimationFrame(this.loop);
    }
  };
  // tilt-shift blur at the top and bottom of the frame, only in the diorama view: it reads as a miniature
  private tiltH = new ShaderPass(HorizontalTiltShiftShader);
  private tiltV = new ShaderPass(VerticalTiltShiftShader);
  private sky = new Sky();
  private sun = new THREE.DirectionalLight(0xffffff, 3);
  private place: Place | null = null;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private skyEnvRT: THREE.WebGLRenderTarget | null = null;
  private elapsed = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  private quality: Quality;
  // walking camera state
  private yaw = 0;
  private pitch = 0;
  private keys = new Set<string>();
  private walkForward = false;
  private drag: { x: number; y: number } | null = null;
  walking = false;
  // diorama camera state: a visible walker, a fixed downward camera that only translates to follow
  mode: ViewMode = 'street';
  private walker: Walker = makeWalker();
  private vel = new THREE.Vector3();
  private camYaw = 0;
  private camYawTarget = 0;
  private move = 0; // 0..1, smoothed, drives the motion vignette
  private baseVignette = 0.4;
  private snapCam = true;
  /** Called when the visitor walks up to (or away from) one of the place's points of interest. */
  onPoi: ((id: string | null) => void) | null = null;
  /** Called when the visitor clicks something in `place.pickables`. */
  onPick: ((id: string) => void) | null = null;
  private ray = new THREE.Raycaster();
  private downAt: { x: number; y: number } | null = null;
  private poi: string | null = null;

  constructor(private canvas: HTMLCanvasElement, opts: { quality?: Quality } = {}) {
    this.quality = opts.quality ?? 'high';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.maxRatio = Math.min(window.devicePixelRatio || 1, this.quality === 'high' ? 1.5 : 1);
    this.ratio = this.maxRatio;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // the cities are static, so the shadow map is drawn once per place, not every frame
    this.renderer.shadowMap.autoUpdate = false;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target);
    this.sky.scale.setScalar(5000);

    const size = this.size();
    const rt = new THREE.WebGLRenderTarget(size.w, size.h, { type: THREE.HalfFloatType, samples: this.quality === 'high' ? 4 : 0 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.sanitize);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.w, size.h), 0.3, 0.6, 0.9);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.tiltH);
    this.composer.addPass(this.tiltV);
    this.tiltH.uniforms.r.value = this.tiltV.uniforms.r.value = 0.45;
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.resize();
    this.bindInput();
  }

  private size() {
    const r = this.canvas.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
  }

  resize = () => {
    const { w, h } = this.size();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.grade.uniforms.uAspect.value = w / h;
    const k = 2.2 * (this.place?.diorama?.tilt ?? 1);
    this.tiltH.uniforms.h.value = k / w;
    this.tiltV.uniforms.v.value = k / h;
  };

  /** Swap in a place: sky, sun, fog, environment probe and post settings follow it. */
  setPlace(p: Place) {
    if (this.place) {
      this.scene.remove(this.place.root);
      this.place.dispose?.();
      disposeTree(this.place.root);
    }
    this.place = p;
    this.scene.add(p.root);

    // sky / background
    this.scene.remove(this.sky);
    if (p.sky) {
      const u = this.sky.material.uniforms;
      u.turbidity.value = p.sky.turbidity;
      u.rayleigh.value = p.sky.rayleigh;
      u.mieCoefficient.value = p.sky.mieCoefficient;
      u.mieDirectionalG.value = p.sky.mieDirectionalG;
      u.cloudCoverage.value = p.sky.cloudCoverage ?? 0.3;
      u.cloudDensity.value = p.sky.cloudDensity ?? 0.4;
      u.cloudElevation.value = p.sky.cloudElevation ?? 0.5;
      u.sunPosition.value.copy(p.sunDir);
      this.scene.add(this.sky);
      this.scene.background = null;
    } else {
      this.scene.background = p.background ?? null;
    }
    this.scene.fog = p.fog ? new THREE.FogExp2(p.fog.color, p.fog.density) : null;

    // sun + shadows
    this.sun.color.set(p.sunColor);
    this.sun.intensity = p.sunIntensity;
    const sh = p.shadow;
    if (sh) {
      this.sun.castShadow = true;
      this.sun.target.position.copy(sh.center);
      this.sun.position.copy(sh.center).addScaledVector(p.sunDir, sh.far * 0.5);
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -sh.half;
      c.right = c.top = sh.half;
      c.near = 1;
      c.far = sh.far;
      c.updateProjectionMatrix();
      const ms = this.quality === 'high' ? sh.mapSize : Math.min(2048, sh.mapSize);
      this.sun.shadow.mapSize.set(ms, ms);
      this.sun.shadow.bias = sh.bias ?? -0.0004;
      this.sun.shadow.normalBias = sh.normalBias ?? 0.04;
      this.sun.shadow.radius = 2;
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    } else {
      this.sun.castShadow = false;
      this.sun.position.copy(p.sunDir).multiplyScalar(100);
    }

    this.renderer.toneMapping = p.toneMapping;
    this.renderer.toneMappingExposure = p.exposure;

    // post
    if (this.aoPass) {
      this.composer.removePass(this.aoPass);
      this.aoPass.dispose();
      this.aoPass = null;
    }
    if (p.ao && this.quality === 'high') {
      const { w, h } = this.size();
      this.aoPass = new HalfGTAOPass(this.scene, this.camera, Math.ceil(w / 2), Math.ceil(h / 2));
      this.aoPass.updateGtaoMaterial({ radius: p.ao.radius, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 10, distanceFallOff: 1 });
      this.aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 });
      this.aoPass.blendIntensity = p.ao.intensity;
      this.composer.insertPass(this.aoPass, 1);
    }
    this.bloom.strength = p.bloom.strength;
    this.bloom.radius = p.bloom.radius;
    this.bloom.threshold = p.bloom.threshold;
    const g = this.grade.uniforms;
    const gr = p.grade;
    if (gr.contrast !== undefined) g.uContrast.value = gr.contrast;
    if (gr.saturation !== undefined) g.uSaturation.value = gr.saturation;
    if (gr.shadows) g.uShadows.value.set(...gr.shadows);
    if (gr.highlights) g.uHighlights.value.set(...gr.highlights);
    if (gr.vignette !== undefined) g.uVignette.value = gr.vignette;
    this.baseVignette = g.uVignette.value;
    if (gr.grain !== undefined) g.uGrain.value = gr.grain;

    this.buildEnvironment(p);
    // redraw the static shadow map for the first few frames, while textures and instances settle
    this.shadowFrames = 3;
    if (p.shots[0]) this.setShot(p.shots[0]);
    this.vel.set(0, 0, 0);
    if (p.diorama) {
      const [x, z] = p.diorama.start;
      this.walker.position.set(x, p.ground?.(x, z) ?? 0, z);
      this.walker.rotation.y = p.diorama.face ?? p.diorama.yaw ?? 0;
      this.camYaw = this.camYawTarget = p.diorama.yaw ?? 0;
      this.snapCam = true;
      // at eye level, arrive where the walker would stand, not at the place's opening view
      if (this.mode === 'street' && p.ground) {
        this.camera.position.set(x, this.walker.position.y + (p.eye ?? 1.65), z);
        this.yaw = this.walker.rotation.y;
        this.pitch = -0.05;
        this.applyLook();
      }
    }
    this.applyMode();
    this.poi = null;
    this.onPoi?.(null);
  }

  /** Diorama (third person, fixed angle, no spin, no bob) or street (first person). */
  setMode(m: ViewMode) {
    if (m === this.mode) return;
    const p = this.place;
    if (p?.diorama && p.ground) {
      if (m === 'street') {
        // step into the walker's shoes, facing the way they face
        const w = this.walker.position;
        this.camera.position.set(w.x, w.y + (p.eye ?? 1.65), w.z);
        this.yaw = this.walker.rotation.y;
        this.pitch = -0.05;
        this.applyLook();
      } else {
        const c = this.camera.position;
        const g = p.ground(c.x, c.z);
        if (g !== null) this.walker.position.set(c.x, g, c.z);
        this.walker.rotation.y = this.yaw;
        // nearest 45° heading, so the view does not jump far
        this.camYaw = this.camYawTarget = Math.round(this.yaw / (Math.PI / 4)) * (Math.PI / 4);
        this.snapCam = true;
      }
    }
    this.mode = m;
    this.vel.set(0, 0, 0);
    this.applyMode();
  }

  private applyMode() {
    const on = this.mode === 'diorama' && !!this.place?.diorama;
    this.tiltH.enabled = this.tiltV.enabled = on && (this.place?.diorama?.tilt ?? 1) > 0;
    const k = 2.2 * (this.place?.diorama?.tilt ?? 1);
    const { w, h } = this.size();
    this.tiltH.uniforms.h.value = k / w;
    this.tiltV.uniforms.v.value = k / h;
    if (on && !this.walker.parent) this.scene.add(this.walker);
    if (!on && this.walker.parent) this.scene.remove(this.walker);
    if (on) this.stepDiorama(0);
  }

  /** Turn the diorama camera by 45° steps (Q/E or the on-screen buttons). */
  rotateView(dir: -1 | 1) {
    this.camYawTarget += dir * (Math.PI / 4);
  }

  /** Sky → PMREM for image-based light, then (for streets) a cube capture of the real surroundings. */
  private buildEnvironment(p: Place) {
    this.envRT?.dispose();
    this.envRT = null;
    this.skyEnvRT?.dispose();
    this.skyEnvRT = null;
    if (p.sky) {
      const envScene = new THREE.Scene();
      const s2 = new Sky();
      s2.scale.setScalar(1000);
      Object.assign(s2.material.uniforms.turbidity, { value: this.sky.material.uniforms.turbidity.value });
      for (const k of Object.keys(this.sky.material.uniforms)) s2.material.uniforms[k].value = this.sky.material.uniforms[k].value;
      s2.material.uniforms.showSunDisc.value = 0;
      envScene.add(s2);
      this.skyEnvRT = this.pmrem.fromScene(envScene, 0, 0.1, 2000);
      this.scene.environment = this.skyEnvRT.texture;
      s2.geometry.dispose();
      s2.material.dispose();
    } else {
      this.scene.environment = null;
    }
    if (p.probe) {
      // capture the street itself so puddles and glass reflect buildings, and the canyon darkens ambient light
      const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
      const cube = new THREE.CubeCamera(1, 3000, cubeRT);
      cube.position.copy(p.probe);
      this.sky.material.uniforms.showSunDisc.value = 0;
      this.renderer.shadowMap.needsUpdate = true;
      cube.update(this.renderer, this.scene);
      this.sky.material.uniforms.showSunDisc.value = 1;
      const local = this.pmrem.fromCubemap(cubeRT.texture);
      cubeRT.dispose();
      this.envRT = local;
      this.scene.environment = local.texture;
    }
    // far, open-air surfaces (gold, distant city) keep reflecting the sky rather than the street probe
    const sky = this.skyEnvRT?.texture ?? null;
    p.root.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (mat && !Array.isArray(mat) && mat.userData?.skyEnv && sky) {
        mat.envMap = sky;
        mat.needsUpdate = true;
      }
    });
    this.scene.environmentIntensity = p.envIntensity ?? 1;
  }

  setShot(s: Shot | string) {
    const shot = typeof s === 'string' ? this.place?.shots.find((x) => x.name === s) : s;
    if (!shot) return;
    this.camera.position.set(...shot.pos);
    this.camera.fov = shot.fov ?? 50;
    this.camera.updateProjectionMatrix();
    const dir = new THREE.Vector3(...shot.look).sub(this.camera.position).normalize();
    this.yaw = Math.atan2(-dir.x, -dir.z);
    this.pitch = Math.asin(dir.y);
    this.applyLook();
  }

  private applyLook() {
    this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
  }

  /** The id of the clickable thing under a screen point, if any is in plain view. */
  private pickAt(cx: number, cy: number): string | null {
    const list = this.place?.pickables;
    if (!list?.length) return null;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = this.ray.intersectObjects(list, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.pick) o = o.parent;
    return o && o.visible ? (o.userData.pick as string) : null;
  }

  private bindInput() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.drag = { x: e.clientX, y: e.clientY };
      this.downAt = { x: e.clientX, y: e.clientY };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.drag) {
        if (e.pointerType === 'mouse') c.style.cursor = this.pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab';
        return;
      }
      if (this.mode === 'diorama') return;
      const k = 0.0032 * (60 / this.camera.fov);
      this.yaw -= (e.clientX - this.drag.x) * k;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch - (e.clientY - this.drag.y) * k));
      this.drag = { x: e.clientX, y: e.clientY };
      this.applyLook();
    });
    c.addEventListener('pointerup', (e) => {
      this.drag = null;
      const d = this.downAt;
      this.downAt = null;
      // a click, not a look-around drag
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) {
        const id = this.pickAt(e.clientX, e.clientY);
        if (id) this.onPick?.(id);
      }
    });
    c.addEventListener('pointercancel', () => {
      this.drag = null;
      this.downAt = null;
    });
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    window.addEventListener('resize', this.onWindowResize);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  private onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const typing = e.target instanceof HTMLElement && /input|textarea|select/i.test(e.target.tagName);
    if (typing || (this.inputBlocked && e.type === 'keydown')) return;
    if (e.type === 'keydown' && !e.repeat && this.mode === 'diorama' && (k === 'q' || k === 'e')) this.rotateView(k === 'q' ? 1 : -1);
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      if (e.type === 'keydown') this.keys.add(k);
      else this.keys.delete(k);
    }
  };

  /** While a page or paper is open over the world, keys belong to it, not to walking. */
  setInputBlocked(on: boolean) {
    this.inputBlocked = on;
    if (on) {
      this.keys.clear();
      this.walkForward = false;
    }
  }
  private inputBlocked = false;

  /** Touch: hold a button to walk forward. */
  setWalkForward(on: boolean) {
    this.walkForward = on;
  }

  private input() {
    const k = this.keys;
    let f = 0;
    let s = 0;
    if (k.has('w') || k.has('arrowup') || this.walkForward) f += 1;
    if (k.has('s') || k.has('arrowdown')) f -= 1;
    if (k.has('a')) s -= 1;
    if (k.has('d')) s += 1;
    return { f, s, run: k.has('shift') };
  }

  /** Move a point over the ground, sliding along walls; returns the ground height or null. */
  private slide(pos: THREE.Vector3, dx: number, dz: number) {
    const p = this.place;
    if (!p?.ground) return null;
    for (const [mx, mz] of [
      [dx, dz],
      [dx, 0],
      [0, dz],
    ]) {
      const g = p.ground(pos.x + mx, pos.z + mz);
      if (g !== null) {
        pos.x += mx;
        pos.z += mz;
        return g;
      }
    }
    return p.ground(pos.x, pos.z);
  }

  /** Eased velocity towards the wished direction: smooth starts and stops, never a jolt. */
  private ease(wish: THREE.Vector3, dt: number) {
    const rate = wish.lengthSq() > 0 ? 5 : 7;
    this.vel.lerp(wish, 1 - Math.exp(-dt * rate));
    if (this.vel.lengthSq() < 1e-5) this.vel.set(0, 0, 0);
  }

  /** First person: drag or arrow keys to turn, no head bob. */
  private stepStreet(dt: number) {
    const p = this.place;
    if (!p?.ground) return;
    const { f, s, run } = this.input();
    if (this.keys.has('arrowleft')) this.yaw += dt * 1.6;
    if (this.keys.has('arrowright')) this.yaw -= dt * 1.6;
    this.applyLook();
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = fwd.multiplyScalar(f).add(right.multiplyScalar(s));
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(run ? 6.5 : 2.6);
    this.ease(wish, dt);
    const pos = this.camera.position;
    const g = this.slide(pos, this.vel.x * dt, this.vel.z * dt);
    if (g !== null) pos.y = THREE.MathUtils.lerp(pos.y, g + (p.eye ?? 1.65), 1 - Math.exp(-dt * 10));
    this.walking = this.vel.length() > 0.2;
  }

  /**
   * Diorama: the camera sits high and back at a fixed downward angle and only translates to follow
   * the walker (lerp 0.08 per frame at 60 fps). Movement never turns the view; Q/E turn it in 45° steps.
   */
  private stepDiorama(dt: number) {
    const p = this.place;
    const d = p?.diorama;
    if (!p?.ground || !d) return;
    const { f, s, run } = this.input();
    // arrows walk too here, since there is nothing to turn
    const sx = s + (this.keys.has('arrowright') ? 1 : 0) - (this.keys.has('arrowleft') ? 1 : 0);
    this.camYaw += (this.camYawTarget - this.camYaw) * (1 - Math.exp(-dt * 5));
    const fwd = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = fwd.multiplyScalar(f).add(right.multiplyScalar(Math.sign(sx)));
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(run ? 5.5 : 2.4);
    this.ease(wish, dt);

    const w = this.walker.position;
    const g = this.slide(w, this.vel.x * dt, this.vel.z * dt);
    if (g !== null) w.y += (g - w.y) * (1 - Math.exp(-dt * 12));
    const speed = this.vel.length();
    if (speed > 0.15) {
      const want = Math.atan2(-this.vel.x, -this.vel.z);
      let diff = want - this.walker.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.walker.rotation.y += diff * (1 - Math.exp(-dt * 9));
    }
    this.walker.step(dt, speed);
    this.walking = speed > 0.2;

    const pitch = THREE.MathUtils.degToRad(d.pitch);
    const h = d.distance * Math.cos(pitch);
    const target = new THREE.Vector3(w.x + Math.sin(this.camYaw) * h, w.y + 0.9 + d.distance * Math.sin(pitch), w.z + Math.cos(this.camYaw) * h);
    d.clamp?.(target, w);
    if (this.snapCam) {
      this.camera.position.copy(target);
      this.snapCam = false;
    } else {
      this.camera.position.lerp(target, 1 - Math.pow(1 - 0.08, dt * 60));
    }
    this.camera.quaternion.setFromEuler(new THREE.Euler(-pitch, this.camYaw, 0, 'YXZ'));
    // keep the sharp band of the tilt-shift on the walker, wherever the clamp has put them on screen
    this.camera.updateMatrixWorld();
    const sy = new THREE.Vector3(w.x, w.y + 0.9, w.z).project(this.camera).y;
    const r = THREE.MathUtils.clamp((sy + 1) / 2, 0.2, 0.8);
    this.tiltH.uniforms.r.value += (r - this.tiltH.uniforms.r.value) * (dt > 0 ? 1 - Math.exp(-dt * 6) : 1);
    this.tiltV.uniforms.r.value = this.tiltH.uniforms.r.value;
  }

  renderOnce(dt = 1 / 60) {
    this.elapsed += dt;
    const t = this.elapsed;
    const max = this.mode === 'diorama' ? 2.4 : 2.6;
    if (this.mode === 'diorama' && this.place?.diorama) this.stepDiorama(dt);
    else this.stepStreet(dt);
    // a soft vignette fades in only while moving, to calm the optic flow at the edges
    this.move += (Math.min(1, this.vel.length() / max) - this.move) * (1 - Math.exp(-dt * 4));
    this.grade.uniforms.uVignette.value = this.baseVignette + 0.32 * this.move;
    this.place?.update?.(t, dt, this.camera, this.mode === 'diorama' && this.place?.diorama ? this.walker.position : this.camera.position);
    this.checkPoi();
    this.grade.uniforms.uTime.value = t;
    // while the static shadow map is drawn, every wall stands, so cut-away walls still cast their shadows
    this.place?.cutaway?.(this.shadowFrames > 0 ? null : this.camera);
    if (this.shadowFrames > 0) {
      this.shadowFrames--;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.composer.render(dt);
  }

  private checkPoi() {
    const pois = this.place?.pois;
    let near: string | null = null;
    if (pois?.length) {
      const at = this.mode === 'diorama' && this.place?.diorama ? this.walker.position : this.camera.position;
      let best = Infinity;
      for (const q of pois) {
        const d = Math.hypot(at.x - q.x, at.z - q.z);
        if (d < q.r && d < best) {
          best = d;
          near = q.id;
        }
      }
    }
    if (near !== this.poi) {
      this.poi = near;
      this.onPoi?.(near);
    }
  }

  /**
   * Photograph the current place from a point (used for the view out of the room's windows). The
   * texture is linear HDR, kept alive across place switches; free it with `freeCapture`.
   */
  capture(from: THREE.Vector3, to: THREE.Vector3, fov = 70, w = 1600, h = 900) {
    const cam = new THREE.PerspectiveCamera(fov, w / h, 0.25, 6000);
    cam.position.copy(from);
    cam.lookAt(to);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    const hadWalker = this.walker.parent === this.scene;
    this.scene.remove(this.walker);
    this.renderer.shadowMap.needsUpdate = true;
    cam.updateMatrixWorld();
    this.place?.prepare?.(cam);
    const prev = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(rt);
    this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(prev);
    if (hadWalker) this.scene.add(this.walker);
    rt.texture.userData.keep = true;
    rt.texture.userData.rt = rt;
    return rt.texture;
  }

  static freeCapture(tex: THREE.Texture | null) {
    (tex?.userData.rt as THREE.WebGLRenderTarget | undefined)?.dispose();
  }

  /** Compile every shader of the current place before it is shown, so the first frames don't stall or show gaps. */
  async warm() {
    try {
      this.scene.updateMatrixWorld(true);
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch {
      // older browsers without parallel compile: the first frame compiles instead
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.frameTimes.length = 0;
    this.lastScale = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private loop = () => {
    if (!this.running || document.hidden) return;
    const now = performance.now();
    const raw = (now - this.last) / 1000;
    const dt = Math.min(0.05, raw);
    this.last = now;
    // resizing clears the canvas, so it happens just before a frame is drawn, never just after one
    if (this.pendingRatio) {
      this.ratio = this.pendingRatio;
      this.pendingRatio = 0;
      this.renderer.setPixelRatio(this.ratio);
      this.needsResize = true;
    }
    if (this.needsResize) {
      this.needsResize = false;
      this.lastScale = now;
      this.frameTimes.length = 0;
      this.resize();
    }
    this.renderOnce(dt);
    this.frames++;
    this.lastRaw = raw;
    this.adapt(raw, now);
    this.raf = requestAnimationFrame(this.loop);
  };

  /** Lower the render resolution, a step at a time, when frames keep running slow. */
  private adapt(raw: number, now: number) {
    if (raw <= 0 || raw > 0.25) return; // tab switches and hitches say nothing about speed
    if (now - this.lastScale < 4000) return; // let a new place or size settle first
    this.frameTimes.push(raw);
    if (this.frameTimes.length < 90) return;
    const sorted = [...this.frameTimes].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    this.frameTimes.length = 0;
    // under about 38 fps twice in a row: one step down, never below 0.75 of a CSS pixel
    this.slowWindows = median > 1 / 38 ? this.slowWindows + 1 : 0;
    if (this.slowWindows < 2 || this.ratio <= 0.75) return;
    this.slowWindows = 0;
    this.lastScale = now;
    this.pendingRatio = Math.max(0.75, Math.round((this.ratio - 0.25) * 100) / 100);
  }

  private frames = 0;
  private lastRaw = 1;

  /**
   * Resolves once a new place's first frames are drawn. Those are the slow ones (the shadow map, the
   * first ambient-occlusion pass, late shader variants), so the loading screen lifts only after them,
   * over a picture that is already moving smoothly.
   */
  settled(frames = 6, maxMs = 1800) {
    const t0 = performance.now();
    const target = this.frames + frames;
    return new Promise<void>((done) => {
      const tick = () => {
        const waited = performance.now() - t0;
        if (!this.running || waited > maxMs || (this.frames >= target && this.lastRaw < 1 / 30)) done();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /** Where the visitor stands, which way they face and which way the view looks (radians, 0 = towards -z). */
  pose() {
    const dio = this.mode === 'diorama' && !!this.place?.diorama;
    const at = dio ? this.walker.position : this.camera.position;
    const o = this.poseOut;
    o.x = at.x;
    o.z = at.z;
    o.facing = dio ? this.walker.rotation.y : this.yaw;
    o.view = dio ? this.camYaw : this.yaw;
    return o;
  }
  private poseOut = { x: 0, z: 0, facing: 0, view: 0 };

  /**
   * A picture of the place straight from above, for the minimap: rendered once per place, toned the
   * way the place is, read back into a small 2D canvas. Moving things (people, traffic) are left out.
   */
  captureMap(): MapShot | null {
    const m = this.place?.map;
    if (!m) return null;
    const [x0, z0, x1, z1] = m.bounds;
    const wm = x1 - x0;
    const hm = z1 - z0;
    let ppm = m.ppm ?? 6;
    // at most about a megapixel, whatever the size of the place
    if (wm * hm * ppm * ppm > 1.1e6) ppm = Math.sqrt(1.1e6 / (wm * hm));
    const W = Math.max(1, Math.round(wm * ppm));
    const H = Math.max(1, Math.round(hm * ppm));
    const top = m.top ?? 160;
    const cam = new THREE.OrthographicCamera(-wm / 2, wm / 2, hm / 2, -hm / 2, 1, top + 60);
    cam.position.set((x0 + x1) / 2, top, (z0 + z1) / 2);
    // screen up is -z, screen right is +x: the top row of the picture is z0
    cam.up.set(0, 0, -1);
    cam.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2);
    cam.updateMatrixWorld();

    const hidden: THREE.Object3D[] = [];
    this.place!.root.traverse((o) => {
      if (o.userData.noMap && o.visible) {
        o.visible = false;
        hidden.push(o);
      }
    });
    const fog = this.scene.fog;
    const bg = this.scene.background;
    const hadSky = this.sky.parent === this.scene;
    const hadWalker = this.walker.parent === this.scene;
    this.scene.fog = null;
    this.scene.remove(this.sky, this.walker);
    this.scene.background = new THREE.Color(m.base ?? '#222');
    this.place!.cutaway?.(null);

    const hdr = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    const ldr = new THREE.WebGLRenderTarget(W, H);
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { tex: { value: hdr.texture }, exposure: { value: this.renderer.toneMappingExposure * (m.exposure ?? 1) }, aces: { value: this.renderer.toneMapping === THREE.NoToneMapping ? 0 : 1 } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        // filmic curve, then sRGB, and the rows flipped so the picture reads top-down in a 2D canvas
        fragmentShader: /* glsl */ `
          uniform sampler2D tex; uniform float exposure; uniform float aces; varying vec2 vUv;
          vec3 filmic(vec3 x) { x *= 0.6; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
          void main() {
            vec3 c = texture2D(tex, vec2(vUv.x, 1.0 - vUv.y)).rgb * exposure;
            c = aces > 0.5 ? filmic(c) : clamp(c, 0.0, 1.0);
            c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
            gl_FragColor = vec4(c, 1.0);
          }`,
        depthTest: false,
        depthWrite: false,
      }),
    );
    const quadScene = new THREE.Scene();
    quadScene.add(quad);
    const prev = this.renderer.getRenderTarget();
    const prevTone = this.renderer.toneMapping;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setRenderTarget(hdr);
    this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(ldr);
    this.renderer.render(quadScene, cam);
    const px = new Uint8Array(W * H * 4);
    this.renderer.readRenderTargetPixels(ldr, 0, 0, W, H, px);
    this.renderer.setRenderTarget(prev);
    this.renderer.toneMapping = prevTone;

    hdr.dispose();
    ldr.dispose();
    quad.geometry.dispose();
    (quad.material as THREE.Material).dispose();
    for (const o of hidden) o.visible = true;
    this.scene.fog = fog;
    this.scene.background = bg;
    if (hadSky) this.scene.add(this.sky);
    if (hadWalker) this.scene.add(this.walker);
    // the next frame redraws the shadow map from the sun again
    this.shadowFrames = Math.max(this.shadowFrames, 1);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0);
    return { image: canvas, bounds: m.bounds, radius: m.radius ?? 32, base: m.base ?? '#222' };
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    window.removeEventListener('resize', this.onWindowResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.place?.dispose?.();
    this.scene.add(this.walker);
    disposeTree(this.scene);
    this.envRT?.dispose();
    this.skyEnvRT?.dispose();
    this.pmrem.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
