"use client";

/**
 * The living background: a slow, domain-warped fog in the site's grade (steel-teal with a warm
 * amber core), a faint field of drifting dust, and a soft light that follows the pointer.
 * Each section has its own mood: as you scroll, the light moves and the colours shift.
 *
 * One full-screen WebGL2 pass at a fraction of the screen resolution (fog is soft, so it upsamples
 * cleanly), ~30 fps, paused when the tab is hidden. Reduced motion or a software renderer: one
 * still frame. No WebGL: a CSS gradient stands in.
 */
import { useEffect, useRef } from "react";
import { afterLeader } from "@/components/film/Leader";

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uPtr; uniform float uScroll;
uniform vec3 uA; uniform vec3 uB; uniform vec2 uFocus; uniform float uLight;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 q=uv; q.x*=uRes.x/uRes.y;
  float t=uTime*.035;
  // domain-warped fog
  vec2 w=vec2(fbm(q*1.6+vec2(t,-t*.7)+uScroll*.6), fbm(q*1.6+vec2(-t*.8,t)+5.2-uScroll*.4));
  float f=fbm(q*1.3+w*1.8+vec2(0.,uScroll*.9));
  // a broad key light that sits where the section wants it, plus the pointer's soft light
  vec2 fc=uFocus; fc.x*=uRes.x/uRes.y;
  vec2 pc=uPtr; pc.x*=uRes.x/uRes.y;
  float key=exp(-dot(q-fc,q-fc)*1.6);
  float ptr=exp(-dot(q-pc,q-pc)*7.);
  float fog=smoothstep(.35,.95,f)*(.16+.22*key);
  float core=pow(smoothstep(.5,1.,f),2.)*key*.32;
  vec3 col;
  if(uLight>.5){
    // light: warm paper, the fog a cool tint and the core a soft amber wash
    col=vec3(.953,.945,.925);
    col=mix(col,uA*1.25,fog*.55);
    col=mix(col,uB*.95+.04,core*.5);
    col=mix(col,uA*1.3,ptr*.04);
  } else {
    col=vec3(.024,.035,.043);
    col+=uA*fog;
    col+=uB*core;
    col+=uA*ptr*.06+uB*ptr*f*.05;
  }
  // dust: sparse points drifting upward, a few catch the light
  vec2 g=gl_FragCoord.xy/(9.*max(1.,uRes.y/900.))+vec2(0.,uTime*1.2);
  vec2 id=floor(g); vec2 fr=fract(g)-.5;
  float r=h(id);
  float d=length(fr-vec2(h(id+3.1)-.5,h(id+7.7)-.5)*.6);
  float star=step(.985,r)*smoothstep(.09,0.,d)*(.45+.55*sin(uTime*.8+r*60.));
  vec2 vc=uv-.5;
  if(uLight>.5){
    col-=vec3(.35,.3,.25)*star*(.08+.2*key);
    col*=1.-dot(vc,vc)*.12;
  } else {
    col+=mix(uA,vec3(1.),.5)*star*(.12+.35*key);
    // vignette
    col*=1.-dot(vc,vc)*.9;
  }
  // fine dither so the gradients never band
  col+=(h(gl_FragCoord.xy+fract(uTime))-.5)/255.;
  o=vec4(col,1.);
}`;

// Per-section mood: two colours (fog, warm core) and where the key light sits (x, y in 0..1).
const MOODS: Record<
  string,
  {
    a: [number, number, number];
    b: [number, number, number];
    f: [number, number];
  }
> = {
  top: { a: [0.3, 0.46, 0.52], b: [1, 0.62, 0.26], f: [0.5, 0.55] },
  about: { a: [0.26, 0.42, 0.5], b: [1, 0.58, 0.24], f: [0.18, 0.62] },
  work: { a: [0.22, 0.4, 0.46], b: [0.95, 0.55, 0.22], f: [0.82, 0.5] },
  journey: { a: [0.2, 0.36, 0.48], b: [0.9, 0.5, 0.2], f: [0.3, 0.35] },
  skills: { a: [0.28, 0.4, 0.44], b: [0.85, 0.55, 0.3], f: [0.7, 0.4] },
  contact: { a: [0.3, 0.44, 0.5], b: [1, 0.64, 0.28], f: [0.5, 0.48] },
  page: { a: [0.26, 0.42, 0.5], b: [1, 0.6, 0.26], f: [0.75, 0.75] },
};
const ORDER = [
  "top",
  "about",
  "work",
  "journey",
  "skills",
  "contact",
];

function initAmbient(c: HTMLCanvasElement): (() => void) | undefined {
  const gl = c.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: "low-power",
    // keep the last frame: page snapshots (the theme flood) and Safari's compositor read it back
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    c.dataset.fallback = "1";
    return;
  }
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const fs = sh(gl.FRAGMENT_SHADER, FS);
  const pr = gl.createProgram()!;
  gl.attachShader(pr, vs);
  gl.attachShader(pr, fs);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    c.dataset.fallback = "1";
    return;
  }
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const loc = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const u = {
    res: U("uRes"),
    time: U("uTime"),
    ptr: U("uPtr"),
    scroll: U("uScroll"),
    a: U("uA"),
    b: U("uB"),
    focus: U("uFocus"),
    light: U("uLight"),
  };

  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = dbg
    ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
    : "";
  const soft = /swiftshader|llvmpipe|software/i.test(renderer);
  const still =
    soft || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scale = soft ? 0.18 : 0.35;

  const resize = () => {
    c.width = Math.max(2, Math.round(window.innerWidth * scale));
    c.height = Math.max(2, Math.round(window.innerHeight * scale));
    gl.viewport(0, 0, c.width, c.height);
    gl.uniform2f(u.res, c.width, c.height);
  };
  resize();

  // eased state
  const cur = {
    a: [...MOODS.top.a],
    b: [...MOODS.top.b],
    f: [...MOODS.top.f],
    px: 0.5,
    py: 0.5,
    s: 0,
  };
  const tgt = { px: 0.5, py: 0.5 };
  const onPtr = (e: PointerEvent) => {
    tgt.px = e.clientX / window.innerWidth;
    tgt.py = 1 - e.clientY / window.innerHeight;
  };
  window.addEventListener("pointermove", onPtr, { passive: true });

  const moodNow = () => {
    if (
      location.pathname.replace(/\/$/, "").split("/").length > 2 &&
      !document.getElementById("top")
    )
      return MOODS.page;
    let id = "top";
    const mid = window.innerHeight * 0.5;
    for (const k of ORDER) {
      const el = document.getElementById(k);
      if (el && el.getBoundingClientRect().top <= mid) id = k;
    }
    return MOODS[id] ?? MOODS.page;
  };

  let raf = 0;
  let last = 0;
  const t0 = performance.now();
  const draw = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    const m = moodNow();
    const k = 1 - Math.pow(0.18, dt); // ~1.2 s to settle
    for (let i = 0; i < 3; i++) {
      cur.a[i] += (m.a[i] - cur.a[i]) * k;
      cur.b[i] += (m.b[i] - cur.b[i]) * k;
    }
    for (let i = 0; i < 2; i++) cur.f[i] += (m.f[i] - cur.f[i]) * k;
    cur.px += (tgt.px - cur.px) * (1 - Math.pow(0.02, dt));
    cur.py += (tgt.py - cur.py) * (1 - Math.pow(0.02, dt));
    const sc = window.scrollY / Math.max(1, window.innerHeight);
    cur.s += (sc - cur.s) * (1 - Math.pow(0.05, dt));
    gl.uniform1f(u.time, still ? 12 : (now - t0) / 1000);
    gl.uniform2f(u.ptr, cur.px, cur.py);
    gl.uniform1f(u.scroll, cur.s * 0.35);
    gl.uniform3f(u.a, cur.a[0], cur.a[1], cur.a[2]);
    gl.uniform3f(u.b, cur.b[0], cur.b[1], cur.b[2]);
    gl.uniform2f(u.focus, cur.f[0], cur.f[1]);
    gl.uniform1f(u.light, document.documentElement.dataset.theme === "light" ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.dataset.ready = "1";
  };
  // resizing clears the canvas (phones resize on every URL-bar show/hide): draw again at once
  const onResize = () => {
    resize();
    draw(performance.now());
  };
  window.addEventListener("resize", onResize);
  // a theme switch repaints at once, so the new theme's snapshot already has the new colours
  const mo = new MutationObserver(() => draw(performance.now()));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 32) return; // ~30 fps is plenty for fog
    draw(now);
    last = now;
  };
  if (still) {
    // re-draw only when the section changes
    // still mode: snap straight to the section's mood and draw one frame
    const snap = () => {
      const m = moodNow();
      cur.a = [...m.a];
      cur.b = [...m.b];
      cur.f = [...m.f];
      cur.px = tgt.px;
      cur.py = tgt.py;
      cur.s = window.scrollY / Math.max(1, window.innerHeight);
      draw(performance.now());
    };
    let prev = moodNow();
    snap();
    const onScroll = () => {
      const m = moodNow();
      if (m === prev) return;
      prev = m;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(snap);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPtr);
      window.removeEventListener("resize", onResize);
      gl.deleteProgram(pr);
      gl.deleteBuffer(buf);
    };
  }
  const onVis = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  };
  document.addEventListener("visibilitychange", onVis);
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    mo.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    window.removeEventListener("pointermove", onPtr);
    window.removeEventListener("resize", onResize);
    gl.deleteProgram(pr);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteBuffer(buf);
  };
}

export default function Ambient() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    const start = () => {
      if (ref.current) stop = initAmbient(ref.current);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let id = 0;
    // after the countdown: its compile and first frames must not make the 3 · 2 · 1 stutter
    const cancel = afterLeader(() => {
      id = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 300);
    });
    return () => {
      cancel();
      if (w.cancelIdleCallback) w.cancelIdleCallback(id);
      else window.clearTimeout(id);
      stop?.();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="ambient pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-0 transition-opacity duration-[1600ms] data-[ready='1']:opacity-100"
    />
  );
}
