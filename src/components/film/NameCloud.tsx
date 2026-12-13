'use client';

/**
 * The name as an embedding space.
 *
 * Thousands of data points start as a 3D cloud of clusters, coloured by cluster like a k-means
 * plot, slowly turning in space. They fly into place and settle as the letters of the name: the
 * data resolves into an identity. Each point is linked to its nearest neighbour, and that graph
 * shows wherever the cloud is loose: in the opening cloud, and under the cursor.
 *
 *  · Hover: a lens. Points near the cursor lift toward you, spread apart and light up their
 *    nearest-neighbour links in amber; the letters close again behind the cursor.
 *  · Click: re-cluster. The name breaks back into the cloud and re-forms.
 *  · Scroll: the name dissolves back into the turning cloud as the intro leaves the screen.
 *
 * Targets are sampled from the real <h1> (same font, same line boxes), so the DOM text stays the
 * source of truth for layout, SEO and screen readers. Raw WebGL2: one buffer, two draws
 * (neighbour links as lines, points as soft sprites), additive blending.
 */
import { useEffect, useRef } from 'react';

const N_TRAIL = 16;

const VS = `#version 300 es
precision highp float;
in vec2 aTarget;   // pixel position inside the letters
in vec3 aCloud;    // position in the 3D cluster cloud (unit-ish)
in vec4 aSeed;     // delay, size, colour pick, phase
in float aCluster; // cluster id 0..6
uniform vec2 uRes; uniform float uDpr; uniform float uForm; uniform float uScroll; uniform float uTime;
uniform vec4 uTrail[${N_TRAIL}];
uniform highp int uMode; // 0 points, 1 lines
out vec4 vCol;
out float vLens;
vec3 clusterCol(float k){
  vec3 c[7]=vec3[7](vec3(.50,.72,.80), vec3(1.,.68,.26), vec3(.93,.94,.93), vec3(.36,.55,.66), vec3(.86,.56,.32), vec3(.62,.80,.78), vec3(.70,.74,.86));
  return c[int(k)];
}
void main(){
  // where the cloud sits on screen, and how it turns
  float ang=uTime*.12+uScroll*2.4;
  float ca=cos(ang), sa=sin(ang);
  vec3 q=aCloud;
  q=vec3(q.x*ca+q.z*sa, q.y, -q.x*sa+q.z*ca);
  float tilt=.35; q=vec3(q.x, q.y*cos(tilt)-q.z*sin(tilt), q.y*sin(tilt)+q.z*cos(tilt));
  float persp=2.6/(2.6-q.z);
  float S=min(uRes.x,uRes.y)*.34*(1.+uScroll*.5);
  vec2 cloud=uRes*.5+q.xy*S*persp*vec2(1.25,1.);

  // formation: each point leaves at its own time, along a curved path
  float f=smoothstep(aSeed.x, aSeed.x+.42, uForm);
  f=f*f*(3.-2.*f);
  float m=f*(1.-smoothstep(.04,.8,uScroll));
  vec2 tgt=aTarget+vec2(sin(uTime*.9+aSeed.w*6.28), cos(uTime*.7+aSeed.w*6.28))*.7*uDpr;
  vec2 d=tgt-cloud;
  vec2 perp=normalize(vec2(-d.y,d.x)+1e-4)*length(d)*.18*(aSeed.w-.5);
  vec2 p=mix(cloud,tgt,m)+perp*sin(3.14159*m);
  float z=mix(q.z, 0., m);

  // the lens: the cursor's recent path pushes points apart and lifts them
  float lens=0.;
  for(int i=0;i<${N_TRAIL};i++){
    vec4 t=uTrail[i];
    if(t.z<.003) continue;
    vec2 dv=p-t.xy;
    float r2=dot(dv,dv);
    float w=t.z*exp(-r2/(t.w*t.w));
    p+=normalize(dv+1e-4)*w*t.w*.42;
    lens=max(lens,w);
  }
  z+=lens*.9;

  float depth=clamp(1.+z*.55,.35,2.2);
  vec3 base=mix(clusterCol(aCluster), vec3(.93,.94,.93), m);
  // a sprinkle of amber stays in the name
  base=mix(base, vec3(1.,.68,.26), step(.93,aSeed.z)*m*.9);
  base=mix(base, vec3(1.,.72,.32), lens*.85);
  float a=mix(.55,.95,m)*clamp(depth,.4,1.3);
  if(uMode==1){
    // links: visible where the structure is loose (cloud) or under the lens
    a=(1.-m)*.22+lens*.75;
  }
  vCol=vec4(base,a);
  vLens=lens;
  gl_PointSize=(1.15+aSeed.y*1.5)*uDpr*depth*mix(1.25,1.,m)+lens*2.5*uDpr;
  gl_Position=vec4((p/uRes*2.-1.)*vec2(1.,-1.),0.,1.);
}`;

const FS = `#version 300 es
precision highp float;
in vec4 vCol; in float vLens;
uniform highp int uMode;
out vec4 o;
void main(){
  float a=vCol.a;
  if(uMode==0){
    vec2 c=gl_PointCoord-.5;
    float r=length(c);
    a*=smoothstep(.5,.12,r);
  }
  o=vec4(vCol.rgb*a,a);
}`;

export type CloudState = { points: number; clusters: number; phase: 'cloud' | 'forming' | 'formed' };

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

export default function NameCloud({
  source,
  onState,
  className,
}: {
  /** the element whose [data-line] children are rasterised as the target shape */
  source: React.RefObject<HTMLElement | null>;
  onState?: (s: CloudState) => void;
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
    const gl = c.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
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
      console.warn('[name-cloud]', e);
      return;
    }
    gl.useProgram(prog);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = { res: U('uRes'), dpr: U('uDpr'), form: U('uForm'), scroll: U('uScroll'), time: U('uTime'), trail: U('uTrail'), mode: U('uMode') };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // additive: overlapping points glow

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const software = dbg ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) : false;
    // software rendering can't hold thousands of animated sprites: show the formed name, still
    const reduced = software || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    const ibo = gl.createBuffer();
    let N = 0, nLines = 0;
    let W = 0, H = 0, dpr = 1;
    let CLUSTERS = 7;
    const off = document.createElement('canvas');
    const octx = off.getContext('2d', { willReadFrequently: true })!;

    /** rasterise the DOM title, sample points inside the letters, build the cloud and the kNN links */
    const build = () => {
      const r = c.getBoundingClientRect();
      dpr = software ? 0.75 : Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width * dpr));
      H = Math.max(1, Math.round(r.height * dpr));
      c.width = W;
      c.height = H;
      // sample on a cheaper 1x raster, then scale to device pixels
      const sw = Math.max(1, Math.round(r.width)), sh = Math.max(1, Math.round(r.height));
      off.width = sw;
      off.height = sh;
      octx.clearRect(0, 0, sw, sh);
      octx.fillStyle = '#fff';
      octx.textBaseline = 'alphabetic';
      // every glyph is its own cluster: record each line's band and the x cut between its glyphs
      const bands: { top: number; bottom: number; cuts: number[]; first: number }[] = [];
      let glyphs = 0;
      const spaces = new Set<number>();
      src.querySelectorAll<HTMLElement>('[data-line]').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width) return;
        const cs = getComputedStyle(el);
        octx.save();
        const ctxAny = octx as CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };
        if ('fontStretch' in ctxAny) ctxAny.fontStretch = 'expanded';
        if ('letterSpacing' in ctxAny) ctxAny.letterSpacing = cs.letterSpacing;
        octx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const text = el.textContent || '';
        const m = octx.measureText(text);
        const sx = m.width > 0 ? b.width / m.width : 1;
        const x = b.left - r.left;
        const y = b.top - r.top + (b.height + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2;
        const cuts: number[] = [];
        for (let i = 1; i <= text.length; i++) cuts.push(x + octx.measureText(text.slice(0, i)).width * sx);
        for (let i = 0; i < text.length; i++) if (/\s/.test(text[i])) spaces.add(glyphs + i);
        bands.push({ top: b.top - r.top, bottom: b.bottom - r.top, cuts, first: glyphs });
        glyphs += text.length;
        octx.translate(x, y);
        octx.scale(sx, 1);
        octx.fillText(text, 0, 0);
        octx.restore();
      });
      const img = octx.getImageData(0, 0, sw, sh).data;
      const inside: number[] = [];
      for (let y = 0; y < sh; y += 1) for (let x = 0; x < sw; x += 1) if (img[(y * sw + x) * 4 + 3] > 140) inside.push(x, y);
      const area = inside.length / 2;
      if (!area) return false;
      const glyphOf = (x: number, y: number) => {
        let bi = 0, bd = Infinity;
        bands.forEach((bb, i) => {
          const d = y < bb.top ? bb.top - y : y > bb.bottom ? y - bb.bottom : 0;
          if (d < bd) {
            bd = d;
            bi = i;
          }
        });
        const bb = bands[bi];
        let g = 0;
        while (g < bb.cuts.length - 1 && x > bb.cuts[g]) g++;
        while (g > 0 && spaces.has(bb.first + g)) g--; // a glyph's edge can spill past its advance
        return bb.first + g;
      };
      // density: roughly one point per ~6 px² of letter, capped by device
      const cap = software ? 2600 : window.innerWidth < 768 ? 5000 : 14000;
      N = Math.min(cap, Math.max(800, Math.round(area / 6)));
      const R = rand(7);
      // per glyph: bounds (for a local frame) and a cluster centre + orientation in 3D
      const gx0 = new Float32Array(glyphs).fill(Infinity), gx1 = new Float32Array(glyphs).fill(-Infinity);
      const gy0 = new Float32Array(glyphs).fill(Infinity), gy1 = new Float32Array(glyphs).fill(-Infinity);
      const pts = new Float32Array(N * 2), gid = new Int32Array(N);
      for (let i = 0; i < N; i++) {
        const j = Math.floor(R() * area);
        const px = inside[j * 2] + R(), py = inside[j * 2 + 1] + R();
        const g = glyphOf(px, py);
        pts[i * 2] = px;
        pts[i * 2 + 1] = py;
        gid[i] = g;
        gx0[g] = Math.min(gx0[g], px);
        gx1[g] = Math.max(gx1[g], px);
        gy0[g] = Math.min(gy0[g], py);
        gy1[g] = Math.max(gy1[g], py);
      }
      CLUSTERS = 0;
      for (let g = 0; g < glyphs; g++) if (gx1[g] > gx0[g]) CLUSTERS++;
      const frames = Array.from({ length: glyphs }, (_, k) => {
        // centres on a loose ring, in reading order, so the cloud still hints at the name's order
        const a = (k / Math.max(1, glyphs)) * Math.PI * 2 + (R() - 0.5) * 0.4;
        const rr = 0.62 + R() * 0.28;
        const c = [Math.cos(a) * rr, (R() - 0.5) * 0.7, Math.sin(a) * rr];
        const yaw = R() * Math.PI * 2, pitch = (R() - 0.5) * 1.6;
        return { c, cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch) };
      });
      const data = new Float32Array(N * 10);
      const tx = new Float32Array(N), ty = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const px = pts[i * 2] * dpr, py = pts[i * 2 + 1] * dpr;
        tx[i] = px;
        ty[i] = py;
        const g = gid[i];
        const f = frames[g];
        // the glyph, shrunk and turned in 3D, then blurred: a cluster that keeps its neighbourhoods
        const sz = Math.max(gx1[g] - gx0[g], gy1[g] - gy0[g], 1);
        const lx = ((pts[i * 2] - (gx0[g] + gx1[g]) / 2) / sz) * 0.36;
        const ly = ((pts[i * 2 + 1] - (gy0[g] + gy1[g]) / 2) / sz) * 0.36;
        const lz = gauss(R) * 0.05;
        let x = lx * f.cy + lz * f.sy, z = -lx * f.sy + lz * f.cy;
        const y = ly * f.cp - z * f.sp;
        z = ly * f.sp + z * f.cp;
        x += gauss(R) * 0.025;
        // delay: a left-to-right sweep with scatter, so the name assembles like it is being read
        const delay = Math.min(0.56, (px / W) * 0.38 + R() * 0.18);
        data.set([px, py, f.c[0] + x, f.c[1] - y, f.c[2] + z, delay, R(), R(), R(), g % 7], i * 10);
      }
      // nearest-neighbour links on a spatial grid
      const cell = 14 * dpr;
      const gw = Math.ceil(W / cell) + 1;
      const grid = new Map<number, number[]>();
      for (let i = 0; i < N; i++) {
        const key = Math.floor(ty[i] / cell) * gw + Math.floor(tx[i] / cell);
        const g = grid.get(key);
        if (g) g.push(i);
        else grid.set(key, [i]);
      }
      const idx: number[] = [];
      for (let i = 0; i < N; i++) {
        const cx = Math.floor(tx[i] / cell), cy = Math.floor(ty[i] / cell);
        let best = -1, bd = Infinity;
        for (let oy = -1; oy <= 1; oy++)
          for (let ox = -1; ox <= 1; ox++) {
            const g = grid.get((cy + oy) * gw + cx + ox);
            if (!g) continue;
            for (const j of g) {
              if (j === i) continue;
              const dd = (tx[j] - tx[i]) ** 2 + (ty[j] - ty[i]) ** 2;
              if (dd < bd && dd > 4 * dpr * dpr) {
                bd = dd;
                best = j;
              }
            }
          }
        if (best >= 0) idx.push(i, best);
      }
      nLines = idx.length;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const F = 4, stride = 10 * F;
      const attr = (name: string, size: number, offset: number) => {
        const l = gl.getAttribLocation(prog, name);
        if (l < 0) return;
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, offset * F);
      };
      attr('aTarget', 2, 0);
      attr('aCloud', 3, 2);
      attr('aSeed', 4, 5);
      attr('aCluster', 1, 9);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.res, W, H);
      gl.uniform1f(u.dpr, dpr);
      return true;
    };

    // state
    let form = reduced ? 1 : -0.22; // a beat as a cloud, then 0 → 1 over ~3 s
    let scroll = 0;
    const trail = new Float32Array(N_TRAIL * 4);
    let ti = 0, lastX = -1, lastY = -1;
    const section = c.closest('section');

    const draw = (time: number) => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.form, form);
      gl.uniform1f(u.scroll, scroll);
      gl.uniform1f(u.time, reduced ? 0 : time);
      gl.uniform4fv(u.trail, trail);
      gl.bindVertexArray(vao);
      gl.uniform1i(u.mode, 1);
      gl.drawElements(gl.LINES, nLines, gl.UNSIGNED_INT, 0);
      gl.uniform1i(u.mode, 0);
      gl.drawArrays(gl.POINTS, 0, N);
    };

    const phase = (): CloudState['phase'] => (form <= 0.02 ? 'cloud' : form < 1 ? 'forming' : 'formed');
    let raf = 0, visible = true, last = performance.now(), lastPhase = '';
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (form < 1) form = Math.min(1, form + dt / 3.0);
      for (let i = 0; i < N_TRAIL; i++) trail[i * 4 + 2] *= Math.pow(0.12, dt); // the lens closes behind you
      scroll = section ? parseFloat(section.style.getPropertyValue('--k') || '0') || 0 : 0;
      draw(now / 1000);
      const ph = phase();
      if (ph !== lastPhase) {
        lastPhase = ph;
        if (ph === 'formed') src.dataset.formed = '1';
        else delete src.dataset.formed;
        cb.current?.({ points: N, clusters: CLUSTERS, phase: ph });
      }
      if (!reduced) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      if (lastX >= 0 && Math.hypot(x - lastX, y - lastY) < 8 * dpr) return;
      lastX = x;
      lastY = y;
      trail.set([x, y, e.pointerType === 'touch' ? 0.8 : 1, (e.pointerType === 'touch' ? 60 : 80) * dpr], ti * 4);
      ti = (ti + 1) % N_TRAIL;
    };
    const onClick = () => {
      if (reduced) return;
      form = -0.35; // hold in the cloud for a beat, then re-form
      lastPhase = '';
    };
    const host = c.parentElement!;
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('click', onClick);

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
      if (Math.abs(w - rw) < 2) return; // mobile URL-bar height changes: keep the points
      rw = w;
      if (build()) draw(performance.now() / 1000);
    });

    let alive = true;
    document.fonts.ready.then(() => {
      if (!alive) return;
      if (!build()) return;
      rw = c.getBoundingClientRect().width;
      ro.observe(c);
      draw(0);
      c.dataset.ready = '1';
      src.dataset.gl = '1';
      cb.current?.({ points: N, clusters: CLUSTERS, phase: phase() });
      kick();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('click', onClick);
      delete src.dataset.gl;
      delete src.dataset.formed;
      gl.deleteProgram(prog);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteVertexArray(vao);
    };
  }, [source]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
