'use client';

/**
 * The lake: a night sky over still water, a low shoreline, a thin moon, and paper lanterns
 * floating on the surface (a nod to Thadingyut, Myanmar's festival of lights).
 *
 * Raw WebGL2, two programs:
 *  1. a full-screen pass for sky, stars, shoreline and water; the water carries broken, rippling
 *     reflections of every lantern and the moon, and under the visitor's lamp it shows a faint
 *     measurement grid, the "evidence" under the surface;
 *  2. instanced quads for the lanterns themselves (paper body, flame, halo), additive glow.
 *
 * Interaction: lanterns near the pointer burn brighter; a click (or Enter on the canvas) releases
 * a sky lantern that rises from the water and drifts away. Everything pauses off-screen and when
 * the tab is hidden; reduced motion renders still frames. No WebGL2 → a CSS gradient fallback.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { mulberry32 } from '@/lib/utils';

const MAXL = 48;

const BG_VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const BG_FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uHorizon; uniform float uFade;
uniform vec4 uLan[${MAXL}]; uniform int uCount; uniform vec3 uMoon; uniform float uScale;
out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
vec3 skyCol(float y){
  vec3 top=vec3(.012,.016,.045), mid=vec3(.05,.045,.13), hor=vec3(.36,.15,.17);
  vec3 c=mix(top,mid,smoothstep(0.,.75,y));
  return mix(c,hor,pow(smoothstep(.55,1.,y),1.6)*.9);
}
float stars(vec2 px, float cell, float density, float t){
  vec2 c=floor(px/cell); vec2 f=px-c*cell;
  float h=hash(c); if(h>density) return 0.;
  vec2 pos=vec2(hash(c+3.1),hash(c+7.7))*cell;
  float r=mix(.5,1.5,hash(c+1.3));
  float d=length(f-pos);
  float tw=.6+.4*sin(t*(1.+3.*hash(c+9.))+h*40.);
  return smoothstep(r,0.,d)*tw*mix(.35,1.,hash(c+5.));
}
void main(){
  vec2 px=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  float hy=uHorizon*uRes.y;
  float s=uScale;
  vec3 lanCol=vec3(1.,.62,.28);
  vec3 col;
  float mouseOn=step(0.,uMouse.x);
  if(px.y<hy){
    float y=px.y/hy;
    col=skyCol(y);
    // milky band
    float band=fbm(vec2(px.x*.0025+px.y*.0012, px.y*.004)+3.)*smoothstep(.0,.6,1.-abs(px.y/hy-.35-px.x/uRes.x*.25)*2.2);
    col+=vec3(.06,.05,.11)*band;
    float st=stars(px,38.*s,.22,uTime)+stars(px+17.,14.*s,.08,uTime*1.3)*.6;
    col+=vec3(.9,.92,1.)*st*smoothstep(1.,.55,y);
    // moon: a thin crescent with a halo
    vec2 m=uMoon.xy; float mr=uMoon.z;
    float dm=length(px-m);
    float disk=smoothstep(mr,mr-1.2,dm);
    float bite=smoothstep(mr*.98,mr*.98-1.2,length(px-m-vec2(mr*.38,-mr*.2)));
    col+=vec3(1.,.95,.85)*max(0.,disk-bite)*.95;
    col+=vec3(.55,.6,.85)*exp(-dm/(mr*3.5))*.16;
    // shoreline: low hills with a few far windows
    float hill=hy-(fbm(vec2(px.x*.0035/s,1.7))*34.+fbm(vec2(px.x*.012/s,4.))*10.+4.)*s;
    if(px.y>hill){
      col=mix(vec3(.018,.02,.04),col,.12);
      vec2 wc=floor(vec2(px.x/(5.*s), (px.y-hill)/(3.*s)));
      float win=step(.993,hash(wc+floor(px.x/400.)))*step(px.y,hill+6.*s);
      col+=vec3(1.,.7,.35)*win*.5;
    }
    // lamp in the sky: a faint warm haze
    col+=vec3(1.,.7,.4)*exp(-length(px-uMouse)/(160.*s))*.06*mouseOn;
  } else {
    float d=(px.y-hy)/max(1.,uRes.y-hy);
    float k=1./(d+.06);
    vec2 w=vec2((px.x-uRes.x*.5)*k/uRes.x, k);
    // reflected sky, darker and bluer with depth
    col=skyCol(1.-min(1.,d*1.4))*mix(.55,.18,d)+vec3(.004,.006,.014);
    float rip=fbm(vec2(w.x*6., w.y*1.4-uTime*.16));
    float rip2=noise(vec2(px.x*.02/s, px.y*.45/s-uTime*1.6));
    // horizon sheen
    col+=vec3(.4,.2,.22)*exp(-d*28.)*.35;
    // glints of starlight
    float gl=pow(noise(vec2(w.x*40., w.y*12.-uTime*.5)),12.)*(1.-d)*.9;
    col+=vec3(.7,.75,1.)*gl*.4;
    // moon reflection: a broken column
    float mx=uMoon.x+(rip-.5)*40.*s*(d+.2);
    float mcol=exp(-pow((px.x-mx)/(uMoon.z*(1.1+d*3.)),2.))*smoothstep(.25,.75,rip2)*exp(-d*2.2);
    col+=vec3(.75,.78,.95)*mcol*.35;
    // lantern reflections
    for(int i=0;i<${MAXL};i++){
      if(i>=uCount) break;
      vec4 L=uLan[i];
      float dy=px.y-L.y;
      if(dy<-L.z*.3) continue;
      float dx=px.x-L.x+(rip-.5)*L.z*2.2*min(1.,dy/(L.z*2.)+.2);
      if(abs(dx)>L.z*3.) continue;
      float len=L.z*(5.+d*4.);
      float streak=exp(-dx*dx/(L.z*L.z*.22))*exp(-max(0.,dy)/len);
      float br=smoothstep(.28,.8,noise(vec2(px.x*.06/s, px.y*.55/s-uTime*2.1+float(i)*3.)));
      col+=lanCol*streak*br*L.w*.85;
      // soft pool of light on the water around the lantern
      col+=lanCol*exp(-(dx*dx)/(L.z*L.z*6.)-(dy*dy)/(L.z*L.z*.6))*L.w*.22;
    }
    // the lamp on the water: a warm pool and a measurement grid that only shows inside it
    if(mouseOn>0.){
      vec2 dm=(px-uMouse)/vec2(1.,.55);
      float pool=exp(-dot(dm,dm)/pow(150.*s,2.));
      col+=vec3(1.,.66,.33)*pool*.12;
      vec2 gw=vec2(w.x*14., w.y*1.8);
      vec2 gf=abs(fract(gw)-.5)/fwidth(gw);
      float grid=1.-min(min(gf.x,gf.y),1.);
      col+=vec3(.55,.75,1.)*grid*pool*pool*.28;
    }
    col*=1.-d*.25;
  }
  // vignette, grain, fade on scroll
  vec2 uv=px/uRes;
  col*=mix(1.,.55,pow(length((uv-vec2(.5,.45))*vec2(1.05,1.25)),2.2));
  col+=(hash(px+fract(uTime)*91.)-.5)*.018;
  col*=1.-uFade;
  o=vec4(pow(max(col,0.),vec3(.95)),1.);
}`;

const LAN_VS = `#version 300 es
in vec2 corner; in vec4 a; in vec4 b;
uniform vec2 uRes;
out vec2 vP; out vec4 vA; out vec4 vB;
void main(){
  float ext=a.z*3.2;
  vec2 pos=a.xy+corner*ext;
  vP=corner*3.2; vA=a; vB=b;
  gl_Position=vec4(pos.x/uRes.x*2.-1., 1.-pos.y/uRes.y*2., 0., 1.);
}`;

// local space: units of lantern size, y down. b.x = kind (0 floating, 1 sky), b.y = seed, b.z = alpha
const LAN_FS = `#version 300 es
precision highp float;
in vec2 vP; in vec4 vA; in vec4 vB;
uniform float uTime; uniform float uFade;
out vec4 o;
float sdBox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 p=vP; float kind=vB.x; float seed=vB.y; float alpha=vB.z; float glow=vA.w;
  float fl=.85+.15*sin(uTime*11.+seed*40.)*sin(uTime*7.3+seed*13.);
  vec3 col=vec3(0.); float a=0.;
  if(kind<.5){
    // floating lantern: a small paper box on a dark base
    vec2 q=p-vec2(0.,-.55);
    float w=.62+q.y*.08;
    float d=sdBox(q,vec2(w,.5),.08);
    float body=smoothstep(.04,-.02,d);
    float inner=smoothstep(.6,-.4,length(q-vec2(0.,.25)));
    vec3 paper=mix(vec3(.95,.38,.12),vec3(1.,.86,.55),inner*fl);
    float rib=.85+.15*smoothstep(.0,.08,abs(fract(q.x*2.2+.5)-.5));
    col=paper*rib*body*(.65+.6*glow);
    a=body;
    // base
    float base=smoothstep(.03,-.02,sdBox(p-vec2(0.,.03),vec2(.72,.06),.03));
    col=mix(col,vec3(.12,.05,.03),base); a=max(a,base);
    float halo=exp(-length(p-vec2(0.,-.5))*1.5)*(.55+.9*glow)*fl;
    col+=vec3(1.,.55,.22)*halo*.55;
  } else {
    // sky lantern: tall paper balloon, open at the bottom with the flame showing
    vec2 q=p-vec2(0.,-.2);
    float w=mix(.62,.46,smoothstep(-1.,.9,q.y));
    float d=sdBox(q,vec2(w,.95),.32);
    float body=smoothstep(.04,-.02,d);
    float inner=smoothstep(1.2,-.2,length(q-vec2(0.,.75)));
    vec3 paper=mix(vec3(.85,.3,.1),vec3(1.,.88,.6),inner*fl);
    col=paper*body*(.7+.5*glow);
    a=body;
    float flame=exp(-length((p-vec2(0.,.62))*vec2(3.,2.))*2.)*fl;
    col+=vec3(1.,.9,.7)*flame*.8;
    float halo=exp(-length(q)*1.2)*(.5+.8*glow)*fl;
    col+=vec3(1.,.5,.2)*halo*.5;
  }
  col*=alpha*(1.-uFade); a*=alpha*(1.-uFade);
  o=vec4(col,a*.92);
}`;

type Floating = { wx: number; d: number; vx: number; seed: number; glow: number };
type SkyL = { x: number; y: number; size: number; vy: number; seed: number; age: number; life: number; glow: number };

export type LakeHandle = { release: (x?: number, y?: number) => void };

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error((type === gl.VERTEX_SHADER ? 'vs: ' : 'fs: ') + (gl.getShaderInfoLog(sh) || 'compile failed'));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  return prog;
}

const LanternLake = forwardRef<LakeHandle, { fade?: React.RefObject<number>; onRelease?: (n: number) => void; className?: string }>(function LanternLake(
  { fade, onRelease, className },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<LakeHandle>({ release: () => {} });
  const [fallback, setFallback] = useState(false);
  useImperativeHandle(ref, () => ({ release: (x, y) => api.current.release(x, y) }), []);
  const onReleaseRef = useRef(onRelease);
  useEffect(() => {
    onReleaseRef.current = onRelease;
  });

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const gl = c.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) {
      setFallback(true);
      return;
    }
    let bg: WebGLProgram, lp: WebGLProgram;
    try {
      bg = compile(gl, BG_VS, BG_FS);
      lp = compile(gl, LAN_VS, LAN_FS);
    } catch (e) {
      console.warn('[lake]', e);
      setFallback(true);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    // Without a GPU (software rasteriser) or on low-end devices: fewer pixels, fewer frames.
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
    const lowEnd = software || (navigator.hardwareConcurrency || 8) <= 4;
    const frameGap = software ? 66 : lowEnd || small ? 33 : 0;

    // geometry
    const tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const bgVao = gl.createVertexArray();
    gl.bindVertexArray(bgVao);
    const bgP = gl.getAttribLocation(bg, 'p');
    gl.enableVertexAttribArray(bgP);
    gl.vertexAttribPointer(bgP, 2, gl.FLOAT, false, 0, 0);

    const lanVao = gl.createVertexArray();
    gl.bindVertexArray(lanVao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const cLoc = gl.getAttribLocation(lp, 'corner');
    gl.enableVertexAttribArray(cLoc);
    gl.vertexAttribPointer(cLoc, 2, gl.FLOAT, false, 0, 0);
    const inst = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    const aLoc = gl.getAttribLocation(lp, 'a');
    const bLoc = gl.getAttribLocation(lp, 'b');
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(aLoc, 1);
    gl.enableVertexAttribArray(bLoc);
    gl.vertexAttribPointer(bLoc, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(bLoc, 1);
    gl.bindVertexArray(null);

    const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const ub = {
      res: U(bg, 'uRes'), time: U(bg, 'uTime'), mouse: U(bg, 'uMouse'), hor: U(bg, 'uHorizon'), fade: U(bg, 'uFade'),
      lan: U(bg, 'uLan'), count: U(bg, 'uCount'), moon: U(bg, 'uMoon'), scale: U(bg, 'uScale'),
    };
    const ul = { res: U(lp, 'uRes'), time: U(lp, 'uTime'), fade: U(lp, 'uFade') };

    // scene state
    let W = 0, H = 0, dpr = 1, S = 1;
    const HOR = 0.6;
    const rnd = mulberry32(11);
    const nFloat = small ? 15 : 26;
    const floats: Floating[] = Array.from({ length: nFloat }, () => ({
      wx: rnd() * 2.8 - 1.4,
      d: 0.06 + Math.pow(rnd(), 1.4) * 0.9,
      vx: (0.006 + rnd() * 0.012) * (rnd() < 0.5 ? -1 : 1),
      seed: rnd(),
      glow: 0,
    }));
    const skies: SkyL[] = [];
    // a few already in the air, far and small
    for (let i = 0; i < (small ? 4 : 7); i++) {
      skies.push({ x: rnd(), y: 0.08 + rnd() * 0.38, size: 3 + rnd() * 4, vy: 3 + rnd() * 4, seed: rnd(), age: 0, life: 1e9, glow: 0 });
    }
    let released = 0;
    const mouse = { x: -1, y: -1 };

    const project = (f: Floating) => {
      const hy = H * HOR;
      const y = hy + f.d * (H - hy);
      const spread = 0.3 + f.d * 1.0;
      const x = W / 2 + f.wx * W * 0.5 * spread;
      const size = (3.5 + f.d * 20) * S;
      return { x, y, size };
    };

    const resize = () => {
      const r = c.getBoundingClientRect();
      dpr = software ? 0.5 : Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : small ? 1.25 : 1.5);
      W = r.width;
      H = r.height;
      S = Math.max(0.7, Math.min(1.4, Math.min(W, H * 1.6) / 1100));
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) frame(performance.now());
    });
    ro.observe(c);

    api.current.release = (x?: number, y?: number) => {
      const hy = H * HOR;
      const px = x ?? W * (0.35 + Math.random() * 0.5);
      const py = y !== undefined ? Math.max(y, hy + 4) : hy + (H - hy) * 0.5;
      const d = (py - hy) / (H - hy);
      skies.push({ x: px / W, y: py / H, size: (6 + d * 16) * S, vy: 18 + Math.random() * 10, seed: Math.random(), age: 0, life: 26, glow: 1 });
      if (skies.length > 34) skies.splice(0, skies.length - 34);
      released++;
      onReleaseRef.current?.(released);
      if (reduced) {
        // no flight under reduced motion: the lantern appears already aloft
        const s = skies[skies.length - 1];
        s.y = Math.max(0.1, s.y - 0.35);
        frame(performance.now());
      }
    };

    const instData = new Float32Array((MAXL + 40) * 8);
    const lanU = new Float32Array(MAXL * 4);
    const t0 = performance.now();
    let last = t0;

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = reduced ? 12 : (now - t0) / 1000;
      const fadeV = fade?.current ?? 0;
      gl!.viewport(0, 0, c!.width, c!.height);

      // simulate
      let n = 0, nl = 0;
      const near = (x: number, y: number) => (mouse.x < 0 ? 0 : Math.exp(-((x - mouse.x) ** 2 + (y - mouse.y) ** 2) / (150 * 150)));
      for (const f of floats) {
        if (!reduced) {
          f.wx += f.vx * dt;
          if (f.wx > 1.5) f.wx = -1.5;
          if (f.wx < -1.5) f.wx = 1.5;
        }
        const pr = project(f);
        const bob = reduced ? 0 : Math.sin(t * 1.3 + f.seed * 20) * pr.size * 0.06;
        f.glow += (near(pr.x, pr.y) - f.glow) * Math.min(1, dt * 6);
        if (pr.x < -60 || pr.x > W + 60) continue;
        instData.set([pr.x, pr.y + bob, pr.size, f.glow, 0, f.seed, 1, 0], n * 8);
        n++;
        if (nl < MAXL) {
          lanU.set([pr.x * dpr, (pr.y + bob) * dpr, pr.size * dpr, 0.55 + f.glow * 0.8], nl * 4);
          nl++;
        }
      }
      for (let i = skies.length - 1; i >= 0; i--) {
        const s = skies[i];
        if (!reduced) {
          s.age += dt;
          s.y -= (s.vy * dt) / H;
          s.x += (Math.sin(s.age * 0.7 + s.seed * 9) * 6 * dt) / W;
          s.size *= 1 - dt * 0.018;
        }
        if (s.y < -0.05 || s.age > s.life) {
          skies.splice(i, 1);
          continue;
        }
        const x = s.x * W, y = s.y * H;
        const a = Math.min(1, s.age * 1.5 + (s.life > 1e8 ? 1 : 0)) * Math.min(1, (s.y + 0.02) / 0.12);
        s.glow += (Math.max(near(x, y), s.life > 1e8 ? 0 : Math.max(0, 1 - s.age / 3)) - s.glow) * Math.min(1, dt * 5);
        instData.set([x, y, s.size, s.glow, 1, s.seed, a, 0], n * 8);
        n++;
        // reflection anchor: mirrored about the horizon line, faint
        const hy = H * HOR;
        const ry = hy + (hy - y) * 0.35;
        if (nl < MAXL && y > hy * 0.35) {
          lanU.set([x * dpr, ry * dpr, s.size * 0.7 * dpr, 0.35 * a], nl * 4);
          nl++;
        }
      }

      // background
      gl!.disable(gl!.BLEND);
      gl!.useProgram(bg);
      gl!.bindVertexArray(bgVao);
      gl!.uniform2f(ub.res, c!.width, c!.height);
      gl!.uniform1f(ub.time, t);
      gl!.uniform2f(ub.mouse, mouse.x < 0 ? -1e4 : mouse.x * dpr, mouse.y < 0 ? -1e4 : mouse.y * dpr);
      gl!.uniform1f(ub.hor, HOR);
      gl!.uniform1f(ub.fade, fadeV);
      gl!.uniform1f(ub.scale, S * dpr);
      gl!.uniform3f(ub.moon, W * 0.78 * dpr, H * 0.2 * dpr, 15 * S * dpr);
      gl!.uniform4fv(ub.lan, lanU);
      gl!.uniform1i(ub.count, nl);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);

      // lanterns
      gl!.enable(gl!.BLEND);
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
      gl!.useProgram(lp);
      gl!.bindVertexArray(lanVao);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, inst);
      gl!.bufferData(gl!.ARRAY_BUFFER, instData.subarray(0, n * 8), gl!.DYNAMIC_DRAW);
      gl!.uniform2f(ul.res, W, H);
      gl!.uniform1f(ul.time, t);
      gl!.uniform1f(ul.fade, fadeV);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, n);
    }

    // pointer
    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      if (reduced) frame(performance.now());
    };
    const onLeave = () => {
      mouse.x = mouse.y = -1;
    };
    const host = c.parentElement!;
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);

    // run only while visible
    let raf = 0, visible = true;
    let started = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduced && started) raf = requestAnimationFrame(loop);
      started = true;
    });
    io.observe(c);
    let lastDraw = 0;
    function loop(now: number) {
      raf = 0;
      if (!visible) return;
      if (!document.hidden && now - lastDraw >= frameGap) {
        lastDraw = now;
        frame(now);
      }
      raf = requestAnimationFrame(loop);
    }
    // first frame right away (it is the hero's backdrop), the animation once the page has settled
    frame(performance.now());
    let idle = 0;
    if (!reduced) {
      const start = () => {
        if (!raf && visible) raf = requestAnimationFrame(loop);
      };
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      idle = ric ? ric(start, { timeout: 1200 }) : window.setTimeout(start, 300);
    }

    return () => {
      cancelAnimationFrame(raf);
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (cic) cic(idle);
      else window.clearTimeout(idle);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      // free GPU objects; the context itself is kept (React may re-run this effect on the same canvas)
      gl.deleteProgram(bg);
      gl.deleteProgram(lp);
      [tri, quad, inst].forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(bgVao);
      gl.deleteVertexArray(lanVao);
    };
  }, [fade]);

  return (
    <div className={className}>
      {fallback ? (
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#03040a_0%,#0d0c22_45%,#3a1a22_60%,#07080f_61%,#05060c_100%)]">
          <span className="css-lantern bob absolute top-[70%] left-[62%] text-[22px]" />
          <span className="css-lantern bob absolute top-[66%] left-[40%] text-[12px] [animation-delay:-2s]" />
          <span className="css-lantern bob absolute top-[80%] left-[78%] text-[34px] [animation-delay:-1s]" />
        </div>
      ) : (
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
});

export default LanternLake;
