'use client';

/**
 * The intro background: a live classifier.
 *
 * Two classes of samples (two interleaving moons) and a kernel classifier fitted to them on
 * every frame: the score at any point is the kernel-weighted vote of the samples around it.
 * The whole screen is the input space:
 *  · thousands of unlabelled points, each coloured by the class the model predicts for it,
 *  · contour lines of the score, like a topographic map,
 *  · the decision boundary itself (score = 0), glowing.
 * The cursor is a probe of the opposite class to whatever the model predicts under it, so the
 * boundary bends around it as it moves; a click drops a real sample and the model refits.
 *
 * Two passes: the score is computed on a coarse float texture (it is smooth), then the screen
 * pass draws dots, contours and the boundary from that texture at full resolution.
 */
import { useEffect, useRef } from 'react';

const MAX = 64;

const VS = `#version 300 es
in vec2 aPos;
void main(){ gl_Position=vec4(aPos,0.,1.); }`;

// pass 1: score field on a coarse grid. Units: CSS px / viewport height, origin at centre.
const FS_SCORE = `#version 300 es
precision highp float;
uniform vec2 uRes;      // coarse texture size
uniform float uAspect;  // width / height
uniform vec4 uS[${MAX}]; // x, y, label (±1 · weight), alpha
uniform int uN;
uniform float uSigma;
out vec4 o;
void main(){
  vec2 p=vec2((gl_FragCoord.x/uRes.x-.5)*uAspect, (gl_FragCoord.y/uRes.y-.5));
  float dmin=1e9;
  for(int i=0;i<${MAX};i++){ if(i>=uN) break; if(uS[i].w<.001) continue; vec2 d=p-uS[i].xy; dmin=min(dmin,dot(d,d)); }
  // adaptive bandwidth: wider far from the data, so the boundary stays smooth out there
  float num=0., den=1e-6, k2=.5/(uSigma*uSigma+dmin*.35);
  for(int i=0;i<${MAX};i++){
    if(i>=uN) break;
    vec4 s=uS[i];
    if(s.w<.001) continue;
    vec2 d=p-s.xy;
    float k=exp(-(dot(d,d)-dmin)*k2)*s.w;   // shifted so far-away pixels don't underflow
    num+=k*s.z; den+=k*abs(s.z);
  }
  // support: how close the nearest sample is. Far from all data the model has no opinion
  o=vec4(num/den, exp(-dmin/(2.*.16*.16)), 0., 1.);
}`;

// pass 2: the picture
const FS_DRAW = `#version 300 es
precision highp float;
uniform sampler2D uF;
uniform vec2 uRes;      // canvas px
uniform float uDpr;
uniform float uAspect;
uniform float uTime;
uniform vec4 uS[${MAX}];
uniform int uN;
uniform int uProbe;     // index of the cursor probe, -1 if none
uniform vec4 uRipple;   // x, y (field units), age s, strength
uniform float uFade;
out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
const vec3 A=vec3(.42,.66,.78);   // steel
const vec3 B=vec3(1.,.68,.26);    // amber
vec2 toField(vec2 px){ return vec2((px.x/uRes.x-.5)*uAspect, (px.y/uRes.y-.5)); }
void main(){
  vec2 px=gl_FragCoord.xy;
  vec2 uv=px/uRes;
  vec2 F=texture(uF,uv).rg;
  float g=F.r;
  float sup=smoothstep(.02,.5,F.g);   // 0 far from any sample, 1 near the data
  vec2 p=toField(px);
  float fw=max(fwidth(g),1e-4);
  // where the coarse field jumps within a pixel, lines would smear into blocks: fade them there
  float sharp=1.-smoothstep(.06,.2,fw);
  vec3 col=vec3(0.); float a=0.;

  // ripple after a refit: a ring that lifts the contours as it passes
  float rip=0.;
  if(uRipple.w>0.){
    float r=uRipple.z*.55;
    float dd=length(p-uRipple.xy);
    rip=exp(-pow((dd-r)*28.,2.))*uRipple.w*exp(-uRipple.z*1.2);
  }

  float conf=clamp(abs(g),0.,1.);
  vec3 side=g<0.?A:B;
  // (no area fill: dots and contours carry the classes)

  // contours every .2 of score
  float lv=g/.2;
  // (the ±1 level is skipped: a region that is all one class sits exactly on it)
  float cl=(1.-smoothstep(0.,1.1,abs(fract(lv-.5)-.5)/(fw/.2)))*sharp*(1.-smoothstep(.9,.97,abs(g)));
  float ca=cl*(.10+.10*(1.-conf))*sup+cl*rip*.8;
  col+=mix(side,vec3(.93,.94,.93),.35)*ca; a+=ca;

  // the boundary: a crisp line and a wide glow
  float line=exp(-pow(g/(fw*1.3),2.))*sharp;
  float glow=exp(-abs(g)*7.)*.22+exp(-abs(g)*22.)*.25;
  vec3 bc=mix(vec3(.93,.94,.93),B,.35+.25*sin(uTime*.6+p.x*3.));
  float bw=(line*.9+glow)*(.15+.85*sup);
  col+=bc*bw; a+=bw;

  // unlabelled points: a jittered grid, each coloured by its prediction
  float cell=22.*uDpr;
  vec2 cid=floor(px/cell);
  float hsh=h21(cid);
  vec2 jit=vec2(h21(cid+7.1),h21(cid+3.7))-.5;
  vec2 cen=(cid+.5+jit*.7+.12*vec2(sin(uTime*.35+hsh*6.28),cos(uTime*.3+hsh*9.)))*cell;
  vec2 Fc=texture(uF,cen/uRes).rg;
  float gc=Fc.r, sc=smoothstep(.02,.5,Fc.g);
  float dr=length(px-cen)/uDpr;
  float rad=.75+.65*clamp(abs(gc),0.,1.)+rip*1.5;
  float dot1=1.-smoothstep(rad-.6,rad+.6,dr);
  vec3 dc=mix(vec3(.62,.67,.68),gc<0.?A:B,sc);
  float da=dot1*(.22+.5*clamp(abs(gc),0.,1.)*sc);
  // points right on the margin flicker as the model hesitates
  da*=mix(1.,.55+.45*sin(uTime*3.+hsh*20.),1.-smoothstep(.0,.25,abs(gc)));
  col+=dc*da; a+=da;

  // labelled samples: steel rings and amber discs; the probe is a crosshair
  for(int i=0;i<${MAX};i++){
    if(i>=uN) break;
    vec4 s=uS[i];
    if(s.w<.001) continue;
    float d=length(p-s.xy)*uRes.y/uDpr; // css px
    if(i==uProbe){
      float ring=1.-smoothstep(.8,1.8,abs(d-14.));
      float cross=(1.-smoothstep(.5,1.4,min(abs((p-s.xy).x),abs((p-s.xy).y))*uRes.y/uDpr))*step(d,26.)*step(18.,d);
      vec3 pc=s.z<0.?A:B;
      col+=pc*(ring+cross)*s.w; a+=(ring+cross)*s.w*.9;
      continue;
    }
    float big=abs(s.z)>1.2?1.:0.; // user-placed samples are a bit larger
    float r0=4.2+big*1.6;
    if(s.z<0.){
      float ring=1.-smoothstep(.7,1.6,abs(d-r0));
      col+=A*ring*s.w*1.1; a+=ring*s.w;
    } else {
      float disc=1.-smoothstep(r0-1.,r0+.6,d);
      col+=B*disc*s.w; a+=disc*s.w;
    }
    float halo=exp(-d*d/(2.*14.*14.))*.10*s.w;
    col+=(s.z<0.?A:B)*halo; a+=halo;
  }
  a=clamp(a,0.,1.)*uFade;
  o=vec4(min(col,vec3(1.))*uFade,a);
}`;

export type FieldState = { samples: number; accuracy: number };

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

type Sample = { x: number; y: number; label: number; born: number; ph: number; user?: boolean };

export default function DecisionField({ onState, className }: { onState?: (s: FieldState) => void; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onState);
  useEffect(() => {
    cb.current = onState;
  });

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const software = dbg ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) : false;
    const reduced = software || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
      return sh;
    };
    const link = (fs: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'aPos');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
      return p;
    };
    let pScore: WebGLProgram, pDraw: WebGLProgram;
    try {
      pScore = link(FS_SCORE);
      pDraw = link(FS_DRAW);
    } catch (e) {
      console.warn('[decision-field]', e);
      return;
    }
    const U = (p: WebGLProgram, names: string[]) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
    const us = U(pScore, ['uRes', 'uAspect', 'uS', 'uN', 'uSigma']);
    const ud = U(pDraw, ['uF', 'uRes', 'uDpr', 'uAspect', 'uTime', 'uS', 'uN', 'uProbe', 'uRipple', 'uFade']);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    let W = 1, H = 1, dpr = 1, TW = 1, TH = 1, aspect = 1;

    // data: two interleaving moons, rotated on portrait screens
    let base: Sample[] = [];
    const build = () => {
      const r = c.getBoundingClientRect();
      dpr = software ? 0.6 : Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, Math.round(r.width * dpr));
      H = Math.max(1, Math.round(r.height * dpr));
      c.width = W;
      c.height = H;
      aspect = r.width / Math.max(1, r.height);
      TW = Math.max(8, Math.round(r.width / 4));
      TH = Math.max(8, Math.round(r.height / 4));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, TW, TH, 0, gl.RG, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      const R = rand(11);
      const portrait = aspect < 1;
      const per = portrait ? 14 : 20;
      const span = portrait ? 0.82 : aspect * 0.86; // long axis of the moons, in field units
      const s = span / 3;
      base = [];
      for (let cls = 0; cls < 2; cls++)
        for (let i = 0; i < per; i++) {
          const t = Math.PI * ((i + 0.5) / per) + (R() - 0.5) * 0.12;
          let mx = cls ? 1 - Math.cos(t) : Math.cos(t);
          let my = cls ? 0.5 - Math.sin(t) : Math.sin(t);
          mx += (R() - 0.5) * 0.26;
          my += (R() - 0.5) * 0.26;
          // centre the pair: x ∈ [-1, 2] → [-1.5, 1.5], y ∈ [-.5, 1] → [-.75, .75]
          let x = (mx - 0.5) * s, y = (my - 0.25) * s * (portrait ? 1 : 0.82);
          if (portrait) [x, y] = [y * 1.15, x];
          base.push({ x, y, label: cls ? 1 : -1, born: 0.15 + (i / per) * 1.6 + cls * 0.12 + R() * 0.25, ph: R() * Math.PI * 2 });
        }
    };

    // state
    const user: Sample[] = [];
    let probe: { x: number; y: number; label: number; w: number } | null = null;
    let pointer: { x: number; y: number } | null = null;
    let ripple = { x: 0, y: 0, t: 99, s: 0 };
    const S = new Float32Array(MAX * 4);
    let N = 0;
    const SIGMA = 0.105;

    const scoreAt = (x: number, y: number, list: { x: number; y: number; label: number; w: number }[]) => {
      let num = 0, den = 1e-9, dmin = Infinity;
      for (const s of list) if (s.w >= 0.001) dmin = Math.min(dmin, (x - s.x) ** 2 + (y - s.y) ** 2);
      const k2 = 0.5 / (SIGMA * SIGMA + dmin * 0.35);
      for (const s of list) {
        if (s.w < 0.001) continue;
        const k = Math.exp(-((x - s.x) ** 2 + (y - s.y) ** 2 - dmin) * k2) * s.w;
        num += k * s.label;
        den += k * Math.abs(s.label);
      }
      return num / den;
    };

    let started = -1;
    let lastReport = '';
    const frame = (now: number) => {
      if (started < 0) started = now;
      const t = reduced ? 99 : (now - started) / 1000;
      const live: { x: number; y: number; label: number; w: number }[] = [];
      for (const s of base) {
        const w = Math.min(1, Math.max(0, (t - s.born) / 0.6));
        const dr = reduced ? 0 : 0.012;
        live.push({ x: s.x + Math.cos(t * 0.35 + s.ph) * dr, y: s.y + Math.sin(t * 0.3 + s.ph * 1.3) * dr, label: s.label, w: w * w * (3 - 2 * w) });
      }
      for (const s of user) {
        const w = Math.min(1, Math.max(0, (t - s.born) / 0.35));
        live.push({ x: s.x, y: s.y, label: s.label * 1.5, w });
      }
      // the probe always argues with the model: it takes the class the model does NOT predict there
      if (pointer) {
        const g0 = scoreAt(pointer.x, pointer.y, live);
        const want = g0 >= 0 ? -1 : 1;
        if (!probe) probe = { x: pointer.x, y: pointer.y, label: want, w: 0 };
        // hysteresis: only switch sides once the model is clearly on the other side
        if (Math.abs(g0) > 0.35 && want !== probe.label) probe.label = want;
        probe.x += (pointer.x - probe.x) * 0.35;
        probe.y += (pointer.y - probe.y) * 0.35;
        probe.w = Math.min(1, probe.w + 0.08);
      } else if (probe) {
        probe.w -= 0.06;
        if (probe.w <= 0) probe = null;
      }
      const all = probe ? [...live, { ...probe, label: probe.label * 2.2 }] : live;
      N = Math.min(MAX, all.length);
      for (let i = 0; i < N; i++) S.set([all[i].x, all[i].y, all[i].label, all[i].w], i * 4);
      const probeIdx = probe ? N - 1 : -1;

      // pass 1
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, TW, TH);
      gl.disable(gl.BLEND);
      gl.useProgram(pScore);
      gl.uniform2f(us.uRes, TW, TH);
      gl.uniform1f(us.uAspect, aspect);
      gl.uniform4fv(us.uS, S);
      gl.uniform1i(us.uN, N);
      gl.uniform1f(us.uSigma, SIGMA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // pass 2
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pDraw);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(ud.uF, 0);
      gl.uniform2f(ud.uRes, W, H);
      gl.uniform1f(ud.uDpr, dpr);
      gl.uniform1f(ud.uAspect, aspect);
      gl.uniform1f(ud.uTime, reduced ? 0 : t);
      gl.uniform4fv(ud.uS, S);
      gl.uniform1i(ud.uN, N);
      gl.uniform1i(ud.uProbe, probeIdx);
      ripple.t += reduced ? 0 : 1 / 60;
      gl.uniform4f(ud.uRipple, ripple.x, ripple.y, ripple.t, ripple.t < 3 ? ripple.s : 0);
      gl.uniform1f(ud.uFade, reduced ? 1 : Math.min(1, t / 0.8));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // readout: training accuracy of the fitted model on the labelled samples (probe excluded)
      const labelled = live.filter((s) => s.w > 0.5);
      let ok = 0;
      for (const s of labelled) if (Math.sign(scoreAt(s.x, s.y, all)) === Math.sign(s.label)) ok++;
      const rep = `${labelled.length}|${labelled.length ? Math.round((ok / labelled.length) * 100) : 0}`;
      if (rep !== lastReport) {
        lastReport = rep;
        cb.current?.({ samples: labelled.length, accuracy: labelled.length ? Math.round((ok / labelled.length) * 100) : 0 });
      }
    };

    // the coordinate system: field units are CSS px / viewport height, origin at centre, y up
    const toField = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width - 0.5) * aspect, y: -((e.clientY - r.top) / r.height - 0.5) };
    };
    const host = c.parentElement!;
    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      pointer = toField(e);
      kick();
    };
    const onLeave = () => {
      pointer = null;
    };
    const onClick = (e: MouseEvent) => {
      if (reduced) return;
      const p = toField(e as PointerEvent);
      const label = probe ? probe.label : scoreAt(p.x, p.y, base.map((s) => ({ ...s, w: 1 }))) >= 0 ? -1 : 1;
      user.push({ x: p.x, y: p.y, label, born: (performance.now() - started) / 1000, ph: 0, user: true });
      if (user.length > 20) user.shift();
      ripple = { x: p.x, y: p.y, t: 0, s: 1 };
      kick();
    };
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('click', onClick);

    let raf = 0, visible = true;
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      frame(now);
      if (!reduced) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(c);
    const onVis = () => kick();
    document.addEventListener('visibilitychange', onVis);
    let rw = 0;
    const ro = new ResizeObserver(() => {
      const w = c.getBoundingClientRect().width;
      if (Math.abs(w - rw) < 2) return;
      rw = w;
      build();
      if (reduced) frame(performance.now());
    });
    build();
    rw = c.getBoundingClientRect().width;
    ro.observe(c);
    frame(performance.now());
    c.dataset.ready = '1';
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('click', onClick);
      gl.deleteProgram(pScore);
      gl.deleteProgram(pDraw);
      gl.deleteTexture(tex);
      gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(vb);
      gl.deleteVertexArray(vao);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
