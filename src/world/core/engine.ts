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
import { GradeShader } from './grade';
import type { Place, Shot } from './types';

export type Quality = 'high' | 'low';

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
      for (const k of TEX_KEYS) (rec[k] as THREE.Texture | undefined)?.dispose?.();
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      for (const u of Object.values(uniforms ?? {})) {
        const v = u.value as THREE.Texture | null | undefined;
        if (v && v.isTexture) v.dispose();
      }
      mat.dispose();
    }
  });
}

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 6000);
  readonly scene = new THREE.Scene();
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private aoPass: GTAOPass | null = null;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private sky = new Sky();
  private sun = new THREE.DirectionalLight(0xffffff, 3);
  private place: Place | null = null;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private skyEnvRT: THREE.WebGLRenderTarget | null = null;
  private clock = new THREE.Clock();
  private raf = 0;
  private running = false;
  private quality: Quality;
  // walking camera state
  private yaw = 0;
  private pitch = 0;
  private keys = new Set<string>();
  private walkForward = false;
  private drag: { x: number; y: number } | null = null;
  private bob = 0;
  walking = false;

  constructor(private canvas: HTMLCanvasElement, opts: { quality?: Quality } = {}) {
    this.quality = opts.quality ?? 'high';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality === 'high' ? 1.5 : 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target);
    this.sky.scale.setScalar(5000);

    const size = this.size();
    const rt = new THREE.WebGLRenderTarget(size.w, size.h, { type: THREE.HalfFloatType, samples: this.quality === 'high' ? 4 : 0 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.w, size.h), 0.3, 0.6, 0.9);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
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
      this.aoPass = new GTAOPass(this.scene, this.camera, w, h);
      this.aoPass.updateGtaoMaterial({ radius: p.ao.radius, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 12, distanceFallOff: 1 });
      this.aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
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
    if (gr.grain !== undefined) g.uGrain.value = gr.grain;

    this.buildEnvironment(p);
    if (p.shots[0]) this.setShot(p.shots[0]);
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

  private bindInput() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.drag = { x: e.clientX, y: e.clientY };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const k = 0.0032 * (60 / this.camera.fov);
      this.yaw -= (e.clientX - this.drag.x) * k;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch - (e.clientY - this.drag.y) * k));
      this.drag = { x: e.clientX, y: e.clientY };
      this.applyLook();
    });
    const up = () => (this.drag = null);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    window.addEventListener('resize', this.resize);
  }

  private onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      if (e.type === 'keydown') this.keys.add(k);
      else this.keys.delete(k);
    }
  };

  /** Touch: hold a button to walk forward. */
  setWalkForward(on: boolean) {
    this.walkForward = on;
  }

  private stepWalk(dt: number) {
    const p = this.place;
    if (!p?.ground) return;
    let f = 0;
    let s = 0;
    if (this.keys.has('w') || this.keys.has('arrowup') || this.walkForward) f += 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) f -= 1;
    if (this.keys.has('a')) s -= 1;
    if (this.keys.has('d')) s += 1;
    if (this.keys.has('arrowleft')) this.yaw += dt * 1.6;
    if (this.keys.has('arrowright')) this.yaw -= dt * 1.6;
    this.applyLook();
    this.walking = f !== 0 || s !== 0;
    if (!this.walking) return;
    const speed = this.keys.has('shift') ? 6.5 : 2.6;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const move = fwd.multiplyScalar(f).add(right.multiplyScalar(s)).normalize().multiplyScalar(speed * dt);
    const pos = this.camera.position;
    const eye = p.eye ?? 1.65;
    for (const [dx, dz] of [
      [move.x, move.z],
      [move.x, 0],
      [0, move.z],
    ]) {
      const g = p.ground(pos.x + dx, pos.z + dz);
      if (g !== null) {
        pos.x += dx;
        pos.z += dz;
        this.bob += dt * speed * 2.2;
        pos.y = THREE.MathUtils.lerp(pos.y, g + eye + Math.sin(this.bob) * 0.035, 0.25);
        break;
      }
    }
  }

  renderOnce(dt = 1 / 60) {
    const t = this.clock.elapsedTime;
    this.stepWalk(dt);
    this.place?.update?.(t, dt, this.camera);
    this.grade.uniforms.uTime.value = t;
    this.composer.render(dt);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    const loop = () => {
      if (!this.running) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      this.renderOnce(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    window.removeEventListener('resize', this.resize);
    this.place?.dispose?.();
    disposeTree(this.scene);
    this.envRT?.dispose();
    this.skyEnvRT?.dispose();
    this.pmrem.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
