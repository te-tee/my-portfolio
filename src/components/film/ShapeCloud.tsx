'use client';

/**
 * The intro: a point cloud that finds a shape, then converges on the name.
 *
 * Thousands of points start as a loose 3D cloud turning in the middle of the screen. They gather
 * into a shape (a black hole, a robot, a neural network or a loss landscape), hold it for a beat,
 * then descend onto the letters of the name. Every move is a damped spring with momentum, so the
 * points overshoot a little and settle, the way an optimiser does; the corner readout follows
 * the loss down to "converged".
 *
 *  · Hover: pushes points aside, gently; the name dents but never comes apart.
 *  · Click: the name breaks into the next shape, then converges again.
 *  · Scroll: the points condense into a small robot at the bottom of the screen, gradually, as you
 *    scroll on into the next section; the canvas is fixed to the viewport so the name can scroll away
 *    while the robot stays. Companion.tsx then takes over with the same dots in the same box.
 *
 * Name targets are sampled from the real <h1> (same font, same line boxes), so the DOM text stays the
 * source of truth for layout, SEO and screen readers. Raw WebGL2, one buffer, one draw: additive light on the dark theme,
 * ink-like points on the light one.
 */
import { useEffect, useRef } from 'react';
import { BOT_DOTS, botBox, botDotR } from '@/lib/robot';

const N_TRAIL = 12;
export const SHAPES = [
  { en: 'Black hole', de: 'Schwarzes Loch' },
  { en: 'Robot', de: 'Roboter' },
  { en: 'Neural network', de: 'Neuronales Netz' },
  { en: 'Loss landscape', de: 'Verlustlandschaft' },
];

const VS = `#version 300 es
precision highp float;
in vec2 aName;     // device px inside the letters
in vec3 aScatter;  // loose cloud, unit space
in vec3 aS0; in vec3 aI0;
in vec3 aS1; in vec3 aI1;
in vec3 aS2; in vec3 aI2;
in vec3 aS3; in vec3 aI3;
in vec3 aBot;      // device px of this point's robot dot, part (-1: not part of the robot)
in vec4 aSeed;     // delay, size, colour, spring
uniform vec2 uRes; uniform vec2 uOff; uniform vec2 uFrame; uniform float uDpr; uniform float uScale;
uniform highp int uShape; uniform highp int uPhase; uniform float uT; uniform float uFromName;
uniform float uTime; uniform float uAng; uniform float uBlink; uniform float uPush;
uniform float uBot; uniform float uBotHide; uniform vec2 uBotC; uniform float uBotR;
uniform vec4 uTrail[${N_TRAIL}];
uniform float uLight; // 1 on the light theme
out vec4 vCol;

// set at the top of main(), per theme
vec3 AMBER; vec3 PAPER; vec3 CYAN; vec3 EMBER; vec3 CHEEK;

vec3 rotY(vec3 q,float a){float c=cos(a),s=sin(a);return vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);}
vec3 rotX(vec3 q,float a){float c=cos(a),s=sin(a);return vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);}

// a damped spring with momentum: 1 at the start, overshoots a little, settles at 0
float damp(float s){
  if(s<=0.) return 1.;
  float g=3.1+aSeed.w*1.6, w=5.2+aSeed.w*2.6;
  return exp(-g*s)*cos(w*s);
}

// the current shape, on screen: xy in device px, z depth, colour, alpha
void shape(out vec2 sp, out float z, out vec3 col, out float al){
  vec3 q; vec3 inf;
  if(uShape==0){q=aS0;inf=aI0;} else if(uShape==1){q=aS1;inf=aI1;} else if(uShape==2){q=aS2;inf=aI2;} else {q=aS3;inf=aI3;}
  col=PAPER; al=1.;
  if(uShape==0){
    // black hole: the disk swirls faster inside and is brighter on the side coming towards you
    if(inf.x<.5){
      q=rotY(q,uTime*inf.y);
      float r=length(q.xz);
      float hot=smoothstep(1.6,.75,r);
      col=mix(EMBER,mix(AMBER,PAPER,.55),hot);
      al=(.55+.45*hot)*(1.+.7*q.x/max(r,.01));
    } else if(inf.x<1.5){ col=mix(AMBER,PAPER,.7); al=1.2; }
    else { col=AMBER*.9; al=.45; }
    q=rotX(q,.2+sin(uTime*.3)*.03);
    // the shadow hides the far side of the disk
    if(inf.x<.5 && q.z<0. && length(q.xy)<.72) al=0.;
  } else if(uShape==1){
    // robot: eyes blink, head looks around
    if(inf.x==1.) q.y=inf.y+(q.y-inf.y)*uBlink;
    q=rotY(q,sin(uTime*.55)*.55);
    q=rotX(q,.1+sin(uTime*.4)*.06);
    col = inf.x==1. ? AMBER : inf.x==2. ? AMBER : inf.x==3. ? CYAN : inf.x==4. ? mix(CYAN,PAPER,.5) : mix(PAPER,CYAN,.35);
    al = inf.x==1. ? 1.5 : inf.x==2. ? 1.4 : inf.x==4. ? .35 : .8;
  } else if(uShape==2){
    // neural network: signals travel along the connections, layer to layer
    q=rotY(q,uAng); q=rotX(q,.28);
    if(inf.x==1.){
      float t=inf.y, ph=inf.z;
      float pulse=smoothstep(.93,1.,1.-abs(fract(t*1.-uTime*.55+ph)-.5)*2.);
      col=mix(CYAN*.8,AMBER,pulse); al=.38+pulse*1.3;
    } else { col=PAPER; al=1.25; }
  } else {
    // loss landscape: a wireframe surface, and gradient descent rolling down into the minimum
    q=rotY(q,sin(uTime*.3)*.32); q=rotX(q,.5);
    if(uFrame.x<uFrame.y) q*=.8; // narrow screens: keep the whole surface in view
    if(inf.x<.5){
      col=mix(CYAN,mix(AMBER,PAPER,.35),smoothstep(.2,1.,inf.y)); al=.42+inf.y*.3;
    } else if(inf.x<1.5){
      float flow=smoothstep(.86,1.,1.-abs(fract(inf.y*1.6-uTime*.32)-.5)*2.);
      col=mix(AMBER,PAPER,flow*.55); al=1.05+flow*.7;
    } else { col=AMBER; al=1.3+.3*sin(uTime*3.); }
  }
  float persp=3./(3.-q.z);
  sp=uOff+uFrame*.5+vec2(q.x,-q.y)*uScale*persp;
  z=q.z;
}

void main(){
  AMBER=mix(vec3(1.,.68,.26),vec3(.78,.42,.0),uLight);
  PAPER=mix(vec3(.93,.94,.93),vec3(.05,.07,.08),uLight);
  CYAN=mix(vec3(.52,.78,.88),vec3(.09,.4,.5),uLight);
  EMBER=mix(vec3(.95,.45,.16),vec3(.82,.3,.05),uLight);
  CHEEK=mix(vec3(1.,.55,.59),vec3(.88,.37,.47),uLight);
  vec2 sp; float sz; vec3 sc; float sa;
  shape(sp,sz,sc,sa);

  // the loose cloud, circling
  vec3 c=rotX(rotY(aScatter,uAng*1.6),.3);
  float cp=3./(3.-c.z);
  vec2 cloud=uOff+uFrame*.5+vec2(c.x,-c.y)*uScale*cp;
  vec3 cloudCol=mix(CYAN,PAPER,aSeed.z);

  vec3 nameCol=mix(PAPER,AMBER,step(.94,aSeed.z)*.85);
  vec2 name=uOff+aName+vec2(sin(uTime*.9+aSeed.z*40.),cos(uTime*.7+aSeed.z*40.))*.6*uDpr;

  vec2 p; vec3 col; float al; float z; float nameness;
  if(uPhase==0){
    // gather: from the cloud (or the name) into the shape
    float g=damp(uT-aSeed.x*.55);
    vec2 A=mix(cloud,name,uFromName);
    vec3 Ac=mix(cloudCol,nameCol,uFromName);
    p=sp+(A-sp)*g;
    float m=clamp(1.-g,0.,1.);
    col=mix(Ac,sc,m); al=mix(mix(.6,.95,uFromName),sa,m);
    z=mix(mix(c.z,0.,uFromName),sz,m);
    nameness=uFromName*clamp(g,0.,1.);
  } else {
    // converge: from the shape onto the letters, in a left-to-right sweep
    float d=(aName.x/uFrame.x)*.55+aSeed.x*.3;
    float g=damp(uT-d);
    p=name+(sp-name)*g;
    float m=clamp(1.-g,0.,1.);
    col=mix(sc,nameCol,m); al=mix(sa,.95,m);
    z=mix(sz,0.,m);
    nameness=m;
  }

  // the cursor's recent path pushes points aside; the name only dents
  float lens=0.;
  for(int i=0;i<${N_TRAIL};i++){
    vec4 t=uTrail[i];
    if(t.z<.003) continue;
    vec2 dv=p-t.xy;
    float w=t.z*exp(-dot(dv,dv)/(t.w*t.w));
    p+=normalize(dv+1e-4)*w*t.w*mix(uPush,uPush*.42,nameness);
    lens=max(lens,w);
  }
  col=mix(col,AMBER,lens*.6);

  float depth=clamp(1.+z*.5,.4,2.);
  float size=(1.1+aSeed.y*1.4)*uDpr*depth;
  al*=clamp(depth,.45,1.3);

  // scroll: everything condenses into the little robot
  float r=smoothstep(aSeed.x*.45,aSeed.x*.45+.4,uBot);
  if(r>0.){
    vec2 bp = aBot.z>=0. ? aBot.xy : uBotC;
    vec3 bc = aBot.z==1.||aBot.z==2.||aBot.z==4. ? AMBER : aBot.z==3. ? CYAN : aBot.z==5. ? CHEEK : PAPER;
    p=mix(p,bp,r);
    col=mix(col,bc,r);
    size=mix(size,uBotR*2.,r);
    al=mix(al, aBot.z>=0. ? (aBot.z==0. ? .9 : 1.) : 0., r);
  }
  al*=1.-uBotHide;

  // light: no glow to lean on, so points are a little larger and fully opaque ink
  vCol=vec4(col,uLight>.5 ? clamp(al*1.35,0.,1.) : clamp(al,0.,1.6));
  gl_PointSize=max(size*(1.+uLight*.18*(1.-r)),1.);
  gl_Position=vec4((p/uRes*2.-1.)*vec2(1.,-1.),0.,1.);
}`;

const FS = `#version 300 es
precision highp float;
in vec4 vCol;
out vec4 o;
void main(){
  vec2 c=gl_PointCoord-.5;
  float a=vCol.a*smoothstep(.5,.2,length(c));
  o=vec4(vCol.rgb*a,a);
}`;

export type CloudState = { points: number; shape: number; phase: 'shape' | 'converging' | 'converged'; loss: number };

const rand = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

type Pt = [number, number, number, number, number, number]; // x y z part p1 p2

/** the four shapes, in unit space (y up), N points each */
function buildShapes(N: number, R: () => number): Pt[][] {
  const pick = (w: number[]) => {
    const r = R() * w.reduce((a, b) => a + b, 0);
    let acc = 0;
    for (let i = 0; i < w.length; i++) if ((acc += w[i]) >= r) return i;
    return w.length - 1;
  };

  // 0 · black hole: a swirling disk (part 0), the photon ring (1) and a faint lensed halo (2)
  const hole: Pt[] = [];
  for (let i = 0; i < N; i++) {
    const k = pick([62, 22, 16]);
    if (k === 0) {
      const r = 0.78 + Math.pow(R(), 1.7) * 0.95;
      const a = R() * Math.PI * 2;
      hole.push([Math.cos(a) * r, gauss(R) * 0.012 * r, Math.sin(a) * r, 0, 0.9 / Math.pow(r, 1.5), 0]);
    } else if (k === 1) {
      const a = R() * Math.PI * 2, r = 0.6 + gauss(R) * 0.018;
      hole.push([Math.cos(a) * r, Math.sin(a) * r, 0, 1, 0, 0]);
    } else {
      const a = R() * Math.PI * 2, r = 0.68 + Math.pow(R(), 2) * 0.3;
      hole.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.92, -0.05, 2, 0, 0]);
    }
  }

  // 1 · robot head: a rounded shell, two eyes, a smile, antenna, ears
  const A = 0.95, B = 0.78, C = 0.5, P = 4;
  const bot: Pt[] = [];
  for (let i = 0; i < N; i++) {
    const k = pick([50, 16, 6, 4, 4, 5, 10]);
    if (k === 0) {
      // superellipsoid surface
      let x = gauss(R), y = gauss(R), z = gauss(R);
      const t = Math.pow(Math.abs(x / A) ** P + Math.abs(y / B) ** P + Math.abs(z / C) ** P, -1 / P);
      x *= t;
      y *= t;
      z *= t;
      bot.push([x, y, z, 0, 0, 0]);
    } else if (k === 1) {
      const side = R() < 0.5 ? -1 : 1;
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.17;
      bot.push([side * 0.36 + Math.cos(a) * r, 0.1 + Math.sin(a) * r * 1.15, C + 0.03, 1, 0.1, 0]);
    } else if (k === 2) {
      const a = Math.PI * (1.15 + R() * 0.7), r = 0.28 + gauss(R) * 0.012;
      bot.push([Math.cos(a) * r, -0.18 + Math.sin(a) * r, C + 0.03, 3, 0, 0]);
    } else if (k === 3) {
      const t = R();
      bot.push([gauss(R) * 0.012, B + t * 0.3, gauss(R) * 0.012, 0, 0, 0]);
    } else if (k === 4) {
      const u = gauss(R), v = gauss(R), w = gauss(R), l = Math.hypot(u, v, w) || 1, r = 0.085 * Math.cbrt(R());
      bot.push([(u / l) * r, B + 0.4 + (v / l) * r, (w / l) * r, 2, 0, 0]);
    } else if (k === 5) {
      const side = R() < 0.5 ? -1 : 1, a = R() * Math.PI * 2, r = 0.16 * Math.sqrt(R());
      bot.push([side * (A + 0.02 + R() * 0.08), 0.02 + Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0]);
    } else {
      // a faint face plate so the front reads as a face
      bot.push([(R() * 2 - 1) * A * 0.82, (R() * 2 - 1) * B * 0.78, C + 0.01, 4, 0, 0]);
    }
  }

  // 2 · neural network: 4 layers of nodes on rings, every node linked to the next layer
  const layers = [4, 6, 6, 3], xs = [-1.05, -0.35, 0.35, 1.05], rad = [0.52, 0.74, 0.74, 0.4];
  const nodes = layers.map((n, l) => Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2 + l * 0.4;
    return [xs[l], Math.cos(a) * rad[l], Math.sin(a) * rad[l]];
  }));
  const edges: [number[], number[], number][] = [];
  for (let l = 0; l < 3; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) edges.push([a, b, edges.length]);
  const allNodes = nodes.flat();
  const net: Pt[] = [];
  for (let i = 0; i < N; i++) {
    if (R() < 0.3) {
      const n = allNodes[Math.floor(R() * allNodes.length)];
      const u = gauss(R), v = gauss(R), w = gauss(R), l = Math.hypot(u, v, w) || 1, r = 0.065 * Math.cbrt(R());
      net.push([n[0] + (u / l) * r, n[1] + (v / l) * r, n[2] + (w / l) * r, 0, 0, 0]);
    } else {
      const [a, b, e] = edges[Math.floor(R() * edges.length)];
      const t = R();
      net.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + gauss(R) * 0.004, a[2] + (b[2] - a[2]) * t, 1, t, ((e * 37) % 11) / 11]);
    }
  }

  // 3 · loss landscape: a wireframe surface with a deep and a shallow basin (part 0), the path of
  //     gradient descent with momentum from a high corner into the deep basin (1), the minimum (2)
  const loss = (a: number, b: number) =>
    1.05 -
    0.95 * Math.exp(-((a - 0.4) ** 2 + (b + 0.15) ** 2) / 0.32) -
    0.45 * Math.exp(-((a + 0.62) ** 2 + (b - 0.42) ** 2) / 0.12) +
    0.08 * Math.sin(a * 3.1) * Math.cos(b * 2.7) +
    0.12 * (a * a + b * b);
  const LO = -0.1, HI = 1.45;
  const height = (a: number, b: number) => (loss(a, b) - LO) / (HI - LO); // 0..1
  const surf = (a: number, b: number): [number, number, number] => [a, height(a, b) * 0.95 - 0.55, b];
  const descent: number[][] = [];
  {
    let a = -1.1, b = -0.8, va = 0, vb = 0;
    const e = 1e-3;
    for (let s = 0; s < 900; s++) {
      const ga = (loss(a + e, b) - loss(a - e, b)) / (2 * e), gb = (loss(a, b + e) - loss(a, b - e)) / (2 * e);
      va = va * 0.9 - ga * 0.006;
      vb = vb * 0.9 - gb * 0.006;
      a += va;
      b += vb;
      descent.push([a, b]);
    }
  }
  const end = descent[descent.length - 1];
  const land: Pt[] = [];
  const GA = 17, GB = 13, A0 = 1.25, B0 = 0.95;
  for (let i = 0; i < N; i++) {
    const k = pick([74, 21, 5]);
    if (k === 0) {
      let a: number, b: number;
      if (R() < 0.55) {
        a = -A0 + (Math.floor(R() * GA) / (GA - 1)) * A0 * 2;
        b = (R() * 2 - 1) * B0;
      } else {
        a = (R() * 2 - 1) * A0;
        b = -B0 + (Math.floor(R() * GB) / (GB - 1)) * B0 * 2;
      }
      const [x, y, z] = surf(a, b);
      land.push([x, y + gauss(R) * 0.004, z, 0, height(a, b), 0]);
    } else if (k === 1) {
      // more samples early on, where it moves fast, so the path reads as a smooth line
      const t = Math.pow(R(), 1.6);
      const [a, b] = descent[Math.floor(t * (descent.length - 1))];
      const [x, y, z] = surf(a, b);
      land.push([x + gauss(R) * 0.006, y + 0.035 + gauss(R) * 0.006, z + gauss(R) * 0.006, 1, t, 0]);
    } else {
      const u = gauss(R), v = gauss(R), w = gauss(R), l = Math.hypot(u, v, w) || 1, r = 0.07 * Math.cbrt(R());
      const [x, y, z] = surf(end[0], end[1]);
      land.push([x + (u / l) * r, y + 0.07 + (v / l) * r, z + (w / l) * r, 2, 0, 0]);
    }
  }

  return [hole, bot, net, land];
}

export default function ShapeCloud({
  source,
  onState,
  className,
  frame,
}: {
  /** the element whose [data-line] children are rasterised as the name */
  source: React.RefObject<HTMLElement | null>;
  /** the box the name and shapes are laid out in (the intro's sticky frame); the canvas itself is fixed */
  frame: React.RefObject<HTMLElement | null>;
  onState?: (s: CloudState) => void;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onState);
  useEffect(() => {
    cb.current = onState;
  });

  useEffect(() => {
    const c = canvas.current, src = source.current, fr = frame.current;
    if (!c || !src || !fr) return;
    const gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return;
    const compile = (type: number, s: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
      return sh;
    };
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    } catch (e) {
      console.warn('[shape-cloud]', e);
      return;
    }
    gl.useProgram(prog);
    const names = ['uRes', 'uOff', 'uFrame', 'uDpr', 'uScale', 'uShape', 'uPhase', 'uT', 'uFromName', 'uTime', 'uAng', 'uBlink', 'uPush', 'uBot', 'uBotHide', 'uBotC', 'uBotR', 'uTrail', 'uLight'] as const;
    const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<(typeof names)[number], WebGLUniformLocation | null>;
    gl.enable(gl.BLEND);

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const software = dbg ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) : false;
    // software rendering can't animate thousands of sprites: show the formed name, still
    const reduced = software || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    let N = 0, W = 0, H = 0, dpr = 1;
    const off = document.createElement('canvas');
    const octx = off.getContext('2d', { willReadFrequently: true })!;
    const STRIDE = 36;

    const build = () => {
      const cr = c.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(cr.width * dpr));
      H = Math.max(1, Math.round(cr.height * dpr));
      c.width = W;
      c.height = H;
      // the name is laid out relative to the frame, wherever the page is scrolled to
      const r = fr.getBoundingClientRect();
      const sw = Math.max(1, Math.round(r.width)), sh = Math.max(1, Math.round(r.height));
      off.width = sw;
      off.height = sh;
      octx.clearRect(0, 0, sw, sh);
      octx.fillStyle = '#fff';
      octx.textBaseline = 'alphabetic';
      let any = false;
      src.querySelectorAll<HTMLElement>('[data-line]').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width) return;
        any = true;
        const cs = getComputedStyle(el);
        octx.save();
        const ctxAny = octx as CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };
        if ('fontStretch' in ctxAny) ctxAny.fontStretch = 'expanded';
        if ('letterSpacing' in ctxAny) ctxAny.letterSpacing = cs.letterSpacing;
        octx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const text = el.textContent || '';
        const m = octx.measureText(text);
        const sx = m.width > 0 ? b.width / m.width : 1;
        octx.translate(b.left - r.left, b.top - r.top + (b.height + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2);
        octx.scale(sx, 1);
        octx.fillText(text, 0, 0);
        octx.restore();
      });
      if (!any) return false;
      const img = octx.getImageData(0, 0, sw, sh).data;
      const inside: number[] = [];
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (img[(y * sw + x) * 4 + 3] > 140) inside.push(x, y);
      const area = inside.length / 2;
      if (!area) return false;
      const cap = window.innerWidth < 768 ? 6000 : 13000;
      N = Math.max(BOT_DOTS.length + 200, Math.min(cap, Math.round(area / 5)));
      const R = rand(11);
      const shapes = buildShapes(N, R);
      const box = botBox(window.innerWidth, window.innerHeight);
      const data = new Float32Array(N * STRIDE);
      // robot dots go to a spread-out subset, so the robot gathers from the whole name
      const botOf = new Int32Array(N).fill(-1);
      const order = Array.from({ length: N }, (_, i) => i);
      for (let i = N - 1; i > 0; i--) {
        const j = Math.floor(R() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      BOT_DOTS.forEach((_, k) => (botOf[order[k]] = k));
      for (let i = 0; i < N; i++) {
        const j = Math.floor(R() * area);
        const nx = (inside[j * 2] + R()) * dpr, ny = (inside[j * 2 + 1] + R()) * dpr;
        const u1 = gauss(R), u2 = gauss(R), u3 = gauss(R), l = Math.hypot(u1, u2, u3) || 1, rr = 0.55 + Math.cbrt(R()) * 1.05;
        const o = i * STRIDE;
        data[o] = nx;
        data[o + 1] = ny;
        data.set([(u1 / l) * rr * 1.25, (u2 / l) * rr * 0.75, (u3 / l) * rr], o + 2);
        for (let s = 0; s < 4; s++) data.set(shapes[s][i], o + 5 + s * 6);
        const k = botOf[i];
        if (k >= 0) {
          const d = BOT_DOTS[k];
          data.set([(box.x + d.x * box.w) * dpr, (box.y + d.y * box.h) * dpr, d.part], o + 29);
        } else data.set([0, 0, -1], o + 29);
        data.set([R(), R(), R(), R()], o + 32);
      }
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const F = 4, stride = STRIDE * F;
      const attr = (name: string, size: number, offset: number) => {
        const loc = gl.getAttribLocation(prog, name);
        if (loc < 0) return;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset * F);
      };
      attr('aName', 2, 0);
      attr('aScatter', 3, 2);
      for (let s = 0; s < 4; s++) {
        attr(`aS${s}`, 3, 5 + s * 6);
        attr(`aI${s}`, 3, 8 + s * 6);
      }
      attr('aBot', 3, 29);
      attr('aSeed', 4, 32);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform2f(u.uFrame, r.width * dpr, r.height * dpr);
      gl.uniform1f(u.uScale, Math.min(r.width, r.height) * dpr * (r.width < r.height ? 0.36 : 0.27));
      gl.uniform2f(u.uBotC, (box.x + box.w / 2) * dpr, (box.y + box.h / 2) * dpr);
      gl.uniform1f(u.uBotR, botDotR(box.w) * dpr);
      return true;
    };

    // timeline
    let shapeIdx = 2; // always opens on the neural network; clicks cycle through the rest
    let phase: 0 | 1 = 0, T = 0, fromName = 0, ang = 0, time = 0;
    const HOLD = 3.3; // seconds from the start of a gather until the descent onto the name
    if (reduced) {
      phase = 1;
      T = 99;
    }
    let bot = 0, botHide = 0;
    const trail = new Float32Array(N_TRAIL * 4);
    let ti = 0, lastX = -1, lastY = -1;
    const root = document.documentElement;
    // how far the robot has formed: from the first scroll, until well into the next section
    const botNow = () => Math.min(1, Math.max(0, (window.scrollY - window.innerHeight * 0.04) / (window.innerHeight * 1.1)));

    const loss = () => (phase === 0 ? 1 : Math.max(0, 0.9 * Math.exp(-2.4 * Math.max(0, T - 0.35))));
    const stateNow = (): CloudState => {
      const l = loss();
      return { points: N, shape: shapeIdx, phase: phase === 0 ? 'shape' : l < 0.003 ? 'converged' : 'converging', loss: l };
    };

    const blinkAt = (t: number) => {
      const p = t % 3.4;
      return p < 0.14 ? Math.abs(p - 0.07) / 0.07 : 1;
    };

    const draw = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const light = root.dataset.theme === 'light';
      // dark: additive, dense places glow; light: ordinary alpha, points read like ink
      if (light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(u.uLight, light ? 1 : 0);
      gl.uniform1i(u.uShape, shapeIdx);
      gl.uniform1i(u.uPhase, phase);
      gl.uniform1f(u.uT, T);
      gl.uniform1f(u.uFromName, fromName);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uAng, ang);
      gl.uniform1f(u.uBlink, Math.max(0.08, blinkAt(time)));
      gl.uniform1f(u.uPush, phase === 0 ? 0.55 : 0.4);
      gl.uniform1f(u.uBot, bot);
      gl.uniform1f(u.uBotHide, botHide);
      const fr2 = fr.getBoundingClientRect();
      gl.uniform2f(u.uOff, fr2.left * dpr, fr2.top * dpr);
      gl.uniform4fv(u.uTrail, trail);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.POINTS, 0, N);
    };

    let raf = 0, last = performance.now(), lastKey = '';
    const report = () => {
      const s = stateNow();
      const key = `${s.shape}|${s.phase}|${s.loss.toFixed(3)}`;
      if (key === lastKey) return;
      lastKey = key;
      if (s.phase === 'converged') src.dataset.formed = '1';
      else delete src.dataset.formed;
      cb.current?.(s);
    };
    const loop = (now: number) => {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      T += dt;
      ang += dt * 0.32;
      if (phase === 0 && T > HOLD) {
        phase = 1;
        T = 0;
      }
      for (let i = 0; i < N_TRAIL; i++) trail[i * 4 + 2] *= Math.pow(0.08, dt);
      bot = botNow();
      const free = bot >= 1;
      botHide = free ? 1 : 0;
      draw();
      report();
      if (free) {
        // formed: hand the robot over and rest until the page scrolls back
        if (!root.dataset.bot) root.dataset.bot = 'free';
        c.style.visibility = 'hidden';
        return;
      }
      c.style.visibility = '';
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onScroll = () => {
      const b = botNow();
      if (b < 1 && root.dataset.bot === 'free') root.dataset.bot = '';
      if (b < 1) kick();
    };
    const onMove = (e: PointerEvent) => {
      if (reduced || bot > 0.02) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      if (lastX >= 0 && Math.hypot(x - lastX, y - lastY) < 7 * dpr) return;
      lastX = x;
      lastY = y;
      trail.set([x, y, 1, (e.pointerType === 'touch' ? 55 : 72) * dpr], ti * 4);
      ti = (ti + 1) % N_TRAIL;
    };
    const onClick = (e: MouseEvent) => {
      if (reduced || bot > 0.02) return;
      const el = e.target as HTMLElement;
      if (el.closest('a,button') || !el.closest('#top')) return;
      if (phase === 1 && T > 1.3) {
        // break the name into the next shape
        shapeIdx = (shapeIdx + 1) % SHAPES.length;
        phase = 0;
        T = 0;
        fromName = 1;
      } else if (phase === 0 && T > 1.4) {
        // impatient: converge now
        phase = 1;
        T = 0;
      }
      report();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });

    // static fallback: the name fades and the robot appears on scroll
    const onScrollStatic = () => {
      const b = botNow();
      root.dataset.bot = b > 0.5 ? (root.dataset.bot === 'home' ? 'home' : 'free') : '';
      c.style.opacity = String(1 - Math.min(1, b * 2));
    };
    if (reduced) window.addEventListener('scroll', onScrollStatic, { passive: true });

    const onVis = () => kick();
    // a theme switch: repaint even when the loop is resting
    const mo = new MutationObserver(() => {
      if (N) draw();
    });
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', onVis);
    let rw = 0;
    const ro = new ResizeObserver(() => {
      const w = c.getBoundingClientRect().width;
      if (Math.abs(w - rw) < 2) return; // mobile URL bar: keep the points
      rw = w;
      if (build()) draw();
    });

    let alive = true;
    document.fonts.ready.then(() => {
      if (!alive || !build()) return;
      rw = c.getBoundingClientRect().width;
      ro.observe(c);
      draw();
      c.dataset.ready = '1';
      src.dataset.gl = '1';
      report();
      if (!reduced) kick();
      else onScrollStatic();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('scroll', onScrollStatic);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
      delete src.dataset.gl;
      delete src.dataset.formed;
      delete document.documentElement.dataset.bot;
      gl.deleteProgram(prog);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
    };
  }, [source, frame]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
