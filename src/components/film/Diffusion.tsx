'use client';

/**
 * The title, sampled like an image model samples: the name is the clean image x₀, and over 50
 * denoising steps the frame goes from pure Gaussian noise to the name,
 *   x_t = √ᾱ_t · x₀ + √(1 − ᾱ_t) · ε     (cosine schedule, fresh ε every step)
 * At high noise the frame is also decoded in coarse blocks, like a latent being upsampled.
 * The pointer re-injects noise where it moves; the frame heals behind it. Click to re-sample.
 *
 * The clean image is rasterised from the real <h1> (same font, same line boxes), so the DOM text
 * stays the source of truth for layout, SEO and screen readers. Raw WebGL2, one pass.
 */
import { useEffect, useRef } from 'react';

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const N_TRAIL = 24;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uText; uniform vec2 uRes; uniform float uSigma; uniform float uStep; uniform float uSeed;
uniform vec4 uTrail[${N_TRAIL}]; uniform float uTime; uniform vec3 uAccent;
out vec4 o;
float h(vec2 p){ p=fract(p*vec2(443.897,441.423)+uSeed); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
float gauss(vec2 p){ // sum of uniforms ≈ normal, unit variance
  return (h(p)+h(p+17.3)+h(p+31.7)+h(p+47.1)-2.)*1.732;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  float s=uSigma;
  for(int i=0;i<${N_TRAIL};i++){
    vec4 t=uTrail[i];
    if(t.z<.002) continue;
    vec2 d=px-t.xy;
    s=max(s, t.z*exp(-dot(d,d)/(t.w*t.w)));
  }
  s=clamp(s,0.,1.);
  // the noise lives only in a soft halo around the letters (blurred coverage from the mip chain),
  // so the rest of the screen stays calm and the background shows through
  vec2 uv=px/uRes;
  float halo=max(textureLod(uText,uv,3.).r*1.6, textureLod(uText,uv,4.5).r*1.8);
  float region=smoothstep(.06,.55,halo);
  s*=region;
  // coarse "latent" blocks at high noise
  float b=floor(mix(1.,7.,pow(s,1.8)));
  vec2 q=(floor(px/b)+.5)*b;
  float m=textureLod(uText, q/uRes, 0.).r;
  float x0=m*2.-1.;
  float eps=gauss(floor(q/max(1.,b*.5))+uStep*7.13);
  float ab=1.-s*s;
  float xt=sqrt(ab)*x0+s*eps*.85;
  float v=clamp(xt*.5+.5,0.,1.);
  // keep the frame cinematic-dark: compress the static, keep the clean title bright
  v=mix(pow(v,2.2)*.5, v, 1.-s);
  vec3 paper=vec3(.929,.941,.933);
  // the grade: noise sits in cold steel-teal, a few samples catch the warm amber
  vec3 cold=vec3(.52,.70,.76);
  vec3 col=mix(paper, cold, s*.7)*v;
  col=mix(col, uAccent*v*1.15, s*.32*step(.62,h(q+uStep)));
  // faint grain inside the halo only
  col=max(col+(h(px+fract(uTime)*91.7)-.5)*.035*region, 0.);
  float a=clamp(max(max(col.r,col.g),col.b)*1.25, 0., 1.)*smoothstep(0.,.35,region+ (1.-s));
  o=vec4(min(col,vec3(a)),a); // premultiplied
}`;

export type DiffusionState = { step: number; sigma: number; seed: number };

export default function Diffusion({
  source,
  onState,
  className,
}: {
  /** the element whose text lines are rasterised as x₀ (children with [data-line]) */
  source: React.RefObject<HTMLElement | null>;
  onState?: (s: DiffusionState) => void;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onState);
  useEffect(() => {
    cb.current = onState;
  });

  useEffect(() => {
    const c = canvas.current, src = source.current;
    if (!c || !src) return;
    const gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    } catch (e) {
      console.warn('[diffusion]', e);
      return;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = { res: U('uRes'), sigma: U('uSigma'), step: U('uStep'), seed: U('uSeed'), trail: U('uTrail'), time: U('uTime'), text: U('uText'), accent: U('uAccent') };
    gl.uniform3f(u.accent, 1, 0.678, 0.259);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const off = document.createElement('canvas');
    const octx = off.getContext('2d')!;

    let W = 0, H = 0, dpr = 1;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const software = dbg ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) : false;

    /** rasterise the DOM title into the texture: same font, each [data-line] fitted to its box */
    const raster = () => {
      const r = c.getBoundingClientRect();
      dpr = software ? 0.6 : Math.min(window.devicePixelRatio || 1, 1.75);
      W = Math.max(1, Math.round(r.width * dpr));
      H = Math.max(1, Math.round(r.height * dpr));
      c.width = off.width = W;
      c.height = off.height = H;
      octx.fillStyle = '#000';
      octx.fillRect(0, 0, W, H);
      octx.fillStyle = '#fff';
      octx.textBaseline = 'alphabetic';
      src.querySelectorAll<HTMLElement>('[data-line]').forEach((el) => {
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const size = parseFloat(cs.fontSize) * dpr;
        octx.save();
        const ctxAny = octx as CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };
        if ('fontStretch' in ctxAny) ctxAny.fontStretch = 'expanded';
        if ('letterSpacing' in ctxAny) ctxAny.letterSpacing = `${parseFloat(cs.letterSpacing || '0') * dpr}px`;
        octx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
        const text = el.textContent || '';
        const m = octx.measureText(text);
        const targetW = b.width * dpr;
        const sx = m.width > 0 ? targetW / m.width : 1;
        // baseline: the line box bottom minus the descent share of the em box
        const x = (b.left - r.left) * dpr;
        const y = (b.top - r.top) * dpr + (b.height * dpr + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2;
        octx.translate(x, y);
        octx.scale(sx, 1);
        octx.fillText(text, 0, 0);
        octx.restore();
      });
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.res, W, H);
    };

    // sampling state
    const STEPS = 50;
    let step = reduced ? 0 : STEPS;
    let seed = Math.random();
    let acc = 0;
    const sigmaAt = (k: number) => {
      const tt = k / STEPS;
      const ab = Math.cos(((tt + 0.008) / 1.008) * (Math.PI / 2)) ** 2;
      return Math.sqrt(Math.max(0, 1 - ab));
    };
    const trail = new Float32Array(N_TRAIL * 4);
    let ti = 0;
    let lastX = -1, lastY = -1;

    const draw = (time: number) => {
      gl.uniform1f(u.sigma, sigmaAt(step));
      gl.uniform1f(u.step, step + seed * 100);
      gl.uniform1f(u.seed, seed);
      gl.uniform1f(u.time, time);
      gl.uniform4fv(u.trail, trail);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let raf = 0, visible = true, last = performance.now();
    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // ~22 steps per second: fast enough to read as motion, slow enough to see the sampling
      if (step > 0) {
        acc += dt;
        while (acc > 0.045 && step > 0) {
          acc -= 0.045;
          step--;
        }
      }
      let active = step > 0;
      for (let i = 0; i < N_TRAIL; i++) {
        trail[i * 4 + 2] *= Math.pow(0.08, dt); // heal
        if (trail[i * 4 + 2] > 0.003) active = true;
      }
      if (!document.hidden) draw(now / 1000);
      cb.current?.({ step, sigma: sigmaAt(step), seed });
      if (active) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible && !reduced) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      if (lastX >= 0 && Math.hypot(x - lastX, y - lastY) < 10 * dpr) return;
      lastX = x;
      lastY = y;
      trail.set([x, y, e.pointerType === 'touch' ? 0.7 : 0.85, (e.pointerType === 'touch' ? 70 : 95) * dpr], ti * 4);
      ti = (ti + 1) % N_TRAIL;
      kick();
    };
    const onClick = () => {
      if (reduced) return;
      seed = Math.random();
      step = STEPS;
      kick();
    };
    const host = c.parentElement!;
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('click', onClick);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(c);
    const ro = new ResizeObserver(() => {
      raster();
      draw(performance.now() / 1000);
    });

    let alive = true;
    document.fonts.ready.then(() => {
      if (!alive) return;
      raster();
      ro.observe(c);
      draw(0);
      c.dataset.ready = '1';
      src.dataset.gl = '1';
      cb.current?.({ step, sigma: sigmaAt(step), seed });
      kick();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('click', onClick);
      delete src.dataset.gl;
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
      gl.deleteTexture(tex);
      gl.deleteVertexArray(vao);
    };
  }, [source]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
