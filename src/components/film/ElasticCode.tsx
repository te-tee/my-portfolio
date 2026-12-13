'use client';

/**
 * The intro: the name, made of code, and made of rubber.
 *
 * About 3,000 small monospace characters are packed into the letters of the name on a fine grid,
 * like ASCII art: from afar it reads as solid letters, up close it is code. Every character is tied
 * to its home by a damped spring, so the whole name behaves like a soft body:
 *  · Intro: characters stream down from above, left to right, and settle into the letters.
 *  · Hover: the cursor pushes characters aside and leaves a dent that follows it.
 *  · Drag: grab part of a letter and stretch it; let go and it snaps back with a wobble.
 *  · Click: a shockwave ripples out through the name.
 * While a character is displaced it scrambles through other characters; at rest it returns to its
 * own. When everything is still and nobody is touching it, nothing is drawn.
 *
 * WebGL2: one instanced draw (a quad per character, glyphs from a small atlas). Physics in JS.
 */
import { useEffect, useRef } from 'react';

export type ElasticState = { glyphs: number; displaced: number; settled: boolean };

const CHARS = '{}[]()<>/\\;:=+-*%&#@$!?01xyz';

const VS = `#version 300 es
in vec2 aCorner;            // 0..1 quad corner
in vec4 aInst;              // x, y (css px), glyph index, heat 0..1
in float aAlpha;
uniform vec2 uRes;          // css px
uniform float uSize;        // glyph cell, css px
uniform float uCols;        // atlas columns
out vec2 vUv;
out float vHeat;
out float vAlpha;
void main(){
  vec2 p=aInst.xy+(aCorner-.5)*uSize*(1.3+aInst.w*.4);
  gl_Position=vec4(p/uRes*2.-1.,0.,1.);
  gl_Position.y=-gl_Position.y;
  float g=aInst.z;
  vec2 cell=vec2(mod(g,uCols), floor(g/uCols));
  vUv=(cell+aCorner)/vec2(uCols, ceil(${CHARS.length}.0/uCols));
  vHeat=aInst.w;
  vAlpha=aAlpha;
}`;

const FS = `#version 300 es
precision mediump float;
uniform sampler2D uAtlas;
in vec2 vUv; in float vHeat; in float vAlpha;
out vec4 o;
void main(){
  float a=texture(uAtlas,vUv).a*vAlpha;
  vec3 rest=vec3(.93,.94,.93);
  vec3 hot=vec3(1.,.68,.26);
  vec3 c=mix(rest,hot,smoothstep(0.,.6,vHeat));
  o=vec4(c*a,a);
}`;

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

export default function ElasticCode({
  source,
  onState,
  className,
}: {
  /** the element whose [data-line] children give the letter shapes */
  source: React.RefObject<HTMLElement | null>;
  onState?: (s: ElasticState) => void;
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
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    } catch (e) {
      console.warn('[elastic-code]', e);
      return;
    }
    gl.useProgram(prog);
    const u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      size: gl.getUniformLocation(prog, 'uSize'),
      cols: gl.getUniformLocation(prog, 'uCols'),
      atlas: gl.getUniformLocation(prog, 'uAtlas'),
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // geometry: one quad, instanced
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const lc = gl.getAttribLocation(prog, 'aCorner');
    gl.enableVertexAttribArray(lc);
    gl.vertexAttribPointer(lc, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    const li = gl.getAttribLocation(prog, 'aInst'), la = gl.getAttribLocation(prog, 'aAlpha');
    gl.enableVertexAttribArray(li);
    gl.vertexAttribPointer(li, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(li, 1);
    gl.enableVertexAttribArray(la);
    gl.vertexAttribPointer(la, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(la, 1);

    // glyph atlas
    const COLS = 8, CELLPX = 64;
    const buildAtlas = () => {
      const a = document.createElement('canvas');
      const rows = Math.ceil(CHARS.length / COLS);
      a.width = COLS * CELLPX;
      a.height = rows * CELLPX;
      const x = a.getContext('2d')!;
      const mono = getComputedStyle(document.documentElement).getPropertyValue('--font-geist-mono').trim() || 'ui-monospace';
      x.font = `700 ${CELLPX * 0.82}px ${mono}, ui-monospace, monospace`;
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (let i = 0; i < CHARS.length; i++) x.fillText(CHARS[i], (i % COLS + 0.5) * CELLPX, (Math.floor(i / COLS) + 0.54) * CELLPX);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };
    let atlas: WebGLTexture | null = null;

    // state
    let W = 0, H = 0, dpr = 1, N = 0, size = 10;
    let hx = new Float32Array(0), hy = new Float32Array(0), x = new Float32Array(0), y = new Float32Array(0);
    let vx = new Float32Array(0), vy = new Float32Array(0), home = new Uint8Array(0), glyph = new Float32Array(0);
    let maxDelay = 0;
    let delay = new Float32Array(0), grabW = new Float32Array(0), shade = new Float32Array(0);
    let inst = new Float32Array(0);
    const R = rand(3);

    /** sample the letters on a grid sized so the name holds about `target` characters */
    const build = () => {
      const r = c.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      const off = document.createElement('canvas');
      off.width = Math.ceil(W);
      off.height = Math.ceil(H);
      const o = off.getContext('2d', { willReadFrequently: true })!;
      o.fillStyle = '#fff';
      o.textBaseline = 'alphabetic';
      let any = false;
      src.querySelectorAll<HTMLElement>('[data-line]').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width) return;
        any = true;
        const cs = getComputedStyle(el);
        o.save();
        const ox = o as CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };
        if ('fontStretch' in ox) ox.fontStretch = 'expanded';
        if ('letterSpacing' in ox) ox.letterSpacing = cs.letterSpacing;
        o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const text = el.textContent || '';
        const m = o.measureText(text);
        const sx = m.width > 0 ? b.width / m.width : 1;
        o.translate(b.left - r.left, b.top - r.top + (b.height + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2);
        o.scale(sx, 1);
        o.fillText(text, 0, 0);
        o.restore();
      });
      if (!any) return false;
      const img = o.getImageData(0, 0, off.width, off.height).data;
      let area = 0;
      for (let i = 3; i < img.length; i += 4) if (img[i] > 127) area++;
      const target = W < 768 ? 1600 : 3600;
      size = Math.min(16, Math.max(W < 768 ? 4.5 : 6, Math.sqrt(area / target)));
      const pts: number[] = [];
      for (let gy = size / 2; gy < H; gy += size)
        for (let gx = size / 2; gx < W; gx += size) {
          const a = img[(Math.floor(gy) * off.width + Math.floor(gx)) * 4 + 3];
          if (a > 127) pts.push(gx, gy);
        }
      N = pts.length / 2;
      hx = new Float32Array(N);
      hy = new Float32Array(N);
      x = new Float32Array(N);
      y = new Float32Array(N);
      vx = new Float32Array(N);
      vy = new Float32Array(N);
      home = new Uint8Array(N);
      glyph = new Float32Array(N);
      delay = new Float32Array(N);
      grabW = new Float32Array(N);
      shade = new Float32Array(N);
      inst = new Float32Array(N * 5);
      for (let i = 0; i < N; i++) {
        hx[i] = pts[i * 2];
        hy[i] = pts[i * 2 + 1];
        home[i] = Math.floor(R() * CHARS.length);
        glyph[i] = home[i];
        shade[i] = 0.8 + R() * 0.2;
        if (reduced) {
          x[i] = hx[i];
          y[i] = hy[i];
          delay[i] = -1;
        } else {
          // the stream: each character falls from above its column, left to right
          x[i] = hx[i] + (R() - 0.5) * 30;
          y[i] = -20 - R() * H * 0.6;
          delay[i] = (hx[i] / W) * 1.1 + R() * 0.55;
          maxDelay = Math.max(maxDelay, delay[i]);
          vy[i] = 4 + R() * 4;
        }
      }
      gl.viewport(0, 0, c.width, c.height);
      gl.useProgram(prog);
      gl.uniform2f(u.res, W, H);
      gl.uniform1f(u.size, size);
      gl.uniform1f(u.cols, COLS);
      return true;
    };

    // interaction
    let pointer: { x: number; y: number; vx: number; vy: number } | null = null;
    let grab: { x: number; y: number; moved: number } | null = null;
    const waves: { x: number; y: number; t: number }[] = [];
    let scroll = 0;
    const section = c.closest('section');

    let t = 0, lastNow = 0, still = 0, lastRep = '';
    const K = 0.055, DAMP = 0.86;
    const step = (now: number) => {
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 1 / 60;
      lastNow = now;
      t += dt;
      const f = dt * 60; // frame-rate independence for the per-frame constants
      scroll = section ? parseFloat(section.style.getPropertyValue('--k') || '0') || 0 : 0;
      const cx = W / 2, cy = H / 2;
      let moving = 0, displaced = 0;
      for (const w of waves) w.t += dt;
      while (waves.length && waves[0].t > 2.2) waves.shift();
      for (let i = 0; i < N; i++) {
        if (delay[i] > 0 && t < delay[i]) continue;
        // home, pushed apart as the intro scrolls away
        const tx = hx[i] + (hx[i] - cx) * scroll * 0.5, ty = hy[i] + (hy[i] - cy) * scroll * 0.9 - scroll * 120;
        let ax = (tx - x[i]) * K * (1 - grabW[i]), ay = (ty - y[i]) * K * (1 - grabW[i]);
        if (pointer && !grab) {
          const dx = x[i] - pointer.x, dy = y[i] - pointer.y, d2 = dx * dx + dy * dy, RR = 95;
          if (d2 < RR * RR) {
            const d = Math.sqrt(d2) + 1e-3, k = (1 - d / RR) ** 2;
            ax += (dx / d) * k * 3.2 + pointer.vx * k * 0.12;
            ay += (dy / d) * k * 3.2 + pointer.vy * k * 0.12;
          }
        }
        for (const w of waves) {
          const dx = x[i] - w.x, dy = y[i] - w.y, d = Math.hypot(dx, dy) + 1e-3;
          const front = w.t * 900, band = Math.exp(-(((d - front) / 40) ** 2));
          if (band > 0.02) {
            const s = band * 7 * Math.exp(-w.t * 1.4);
            ax += (dx / d) * s;
            ay += (dy / d) * s;
          }
        }
        vx[i] = (vx[i] + ax * f) * Math.pow(DAMP, f);
        vy[i] = (vy[i] + ay * f) * Math.pow(DAMP, f);
        x[i] += vx[i] * f;
        y[i] += vy[i] * f;
        const off = Math.hypot(x[i] - tx, y[i] - ty);
        const sp = Math.abs(vx[i]) + Math.abs(vy[i]);
        if (sp > 0.02 || off > 0.4) moving++;
        if (off > 6) {
          displaced++;
          // displaced characters scramble; at rest they return to their own
          if (R() < 0.25) glyph[i] = Math.floor(R() * CHARS.length);
        } else glyph[i] = home[i];
      }
      if (t > maxDelay + 0.8 && !src.dataset.formed) src.dataset.formed = '1';
      still = moving === 0 && t > maxDelay + 0.5 && !pointer && !grab && !waves.length ? still + 1 : 0;
      const rep = `${displaced > 0 ? Math.round(displaced / 10) * 10 : 0}|${still > 0}`;
      if (rep !== lastRep) {
        lastRep = rep;
        cb.current?.({ glyphs: N, displaced: displaced > 0 ? Math.max(10, Math.round(displaced / 10) * 10) : 0, settled: displaced === 0 });
      }
    };

    const draw = () => {
      let n = 0;
      for (let i = 0; i < N; i++) {
        if (delay[i] > 0 && t < delay[i]) continue;
        const tx = hx[i], ty = hy[i];
        const off = Math.hypot(x[i] - tx, y[i] - ty);
        const heat = Math.min(1, off / 60 + (Math.abs(vx[i]) + Math.abs(vy[i])) / 14);
        const fadeIn = delay[i] > 0 ? Math.min(1, (t - delay[i]) / 0.3) : 1;
        inst.set([x[i], y[i], glyph[i], heat, shade[i] * fadeIn * (0.85 + heat * 0.3)], n * 5);
        n++;
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, n * 5), gl.DYNAMIC_DRAW);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.uniform1i(u.atlas, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    };

    let raf = 0, visible = true;
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) {
        lastNow = 0;
        return;
      }
      step(now);
      draw();
      if (still > 30) return; // at rest and untouched: stop until something happens
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      still = 0;
      if (!raf && visible && !reduced) {
        lastNow = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    const stage = c.parentElement!;
    const local = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      const p = local(e);
      pointer = { x: p.x, y: p.y, vx: pointer ? p.x - pointer.x : 0, vy: pointer ? p.y - pointer.y : 0 };
      if (grab) {
        const dx = p.x - grab.x, dy = p.y - grab.y;
        grab.moved += Math.abs(dx) + Math.abs(dy);
        for (let i = 0; i < N; i++)
          if (grabW[i] > 0) {
            x[i] += dx * grabW[i];
            y[i] += dy * grabW[i];
            vx[i] = dx * grabW[i] * 0.5;
            vy[i] = dy * grabW[i] * 0.5;
          }
        grab.x = p.x;
        grab.y = p.y;
      }
      kick();
    };
    const onDown = (e: PointerEvent) => {
      if (reduced || e.button !== 0) return;
      const p = local(e);
      grab = { x: p.x, y: p.y, moved: 0 };
      const RG = 150;
      for (let i = 0; i < N; i++) {
        const d = Math.hypot(x[i] - p.x, y[i] - p.y);
        grabW[i] = d < RG ? (1 - d / RG) ** 1.2 : 0;
      }
      kick();
    };
    const onUp = (e: PointerEvent) => {
      if (!grab) return;
      const p = local(e);
      // a click (barely moved) is a shockwave; a drag lets go and snaps back
      if (grab.moved < 6) waves.push({ x: p.x, y: p.y, t: 0 });
      grabW.fill(0);
      grab = null;
      kick();
    };
    const onLeave = () => {
      pointer = null;
      if (grab) {
        grabW.fill(0);
        grab = null;
      }
    };
    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    stage.addEventListener('pointerleave', onLeave);
    const onScroll = () => kick();
    window.addEventListener('scroll', onScroll, { passive: true });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    const onVis = () => kick();
    let alive = true, rw = 0;
    const ro = new ResizeObserver(() => {
      const nw = c.getBoundingClientRect().width;
      if (Math.abs(nw - rw) < 2) return;
      rw = nw;
      if (!build()) return;
      t = 99; // no second intro on resize
      maxDelay = 0;
      for (let i = 0; i < N; i++) {
        x[i] = hx[i];
        y[i] = hy[i];
        delay[i] = -1;
      }
      draw();
      kick();
    });

    document.fonts.ready.then(() => {
      if (!alive) return;
      atlas = buildAtlas();
      if (!build()) return;
      rw = c.getBoundingClientRect().width;
      ro.observe(c);
      io.observe(c);
      document.addEventListener('visibilitychange', onVis);
      src.dataset.gl = '1';
      if (reduced) src.dataset.formed = '1';
      c.dataset.ready = '1';
      cb.current?.({ glyphs: N, displaced: 0, settled: true });
      draw();
      kick();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
      delete src.dataset.gl;
      delete src.dataset.formed;
      gl.deleteProgram(prog);
      gl.deleteBuffer(qb);
      gl.deleteBuffer(ib);
      gl.deleteVertexArray(vao);
      if (atlas) gl.deleteTexture(atlas);
    };
  }, [source]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
