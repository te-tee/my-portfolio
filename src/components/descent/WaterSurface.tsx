'use client';

/**
 * A water surface behind a section: a real 2D wave-equation height field, lit like water, so
 * ripples read as depth (lit crests, shaded troughs, a soft specular glint), not flat rings.
 * - Raindrops land now and then; the cursor stirs the surface; a click drops a bigger stone.
 * - When the page's traveller lands on the contact badge ('descent:landed'), it hits the water.
 * Simulated on a coarse grid and drawn into a tiny canvas that the browser scales up smoothly
 * (the blur is free and looks like water). Colours come from the section's own CSS variables,
 * so it follows the inverted contact panel in both themes. Pauses off-screen; off under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks';

const DAMP = 0.986;

const rgb = (css: string) => {
  const h = css.trim().replace('#', '');
  if (h.length !== 6) return [128, 128, 128];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export default function WaterSurface({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const small = document.createElement('canvas');
    const sctx = small.getContext('2d')!;

    let cell = 7, nx = 0, ny = 0, w = 0, h = 0;
    let cur = new Float32Array(0), prev = new Float32Array(0);
    let img: ImageData | null = null;
    let raf = 0, visible = false, last = performance.now(), rainIn = 0.6, acc = 0;
    let light = [255, 255, 255], shade = [0, 0, 0];

    const colours = () => {
      const s = getComputedStyle(host);
      light = rgb(s.getPropertyValue('--paper'));
      // shadows are a deeper version of the panel itself
      const ink = rgb(s.getPropertyValue('--ink'));
      shade = ink.map((c) => Math.round(c * 0.35));
    };

    const resize = () => {
      const r = host.getBoundingClientRect();
      w = r.width;
      h = r.height;
      cell = w < 768 ? 9 : 7;
      nx = Math.max(8, Math.ceil(w / cell));
      ny = Math.max(8, Math.ceil(h / cell));
      cur = new Float32Array(nx * ny);
      prev = new Float32Array(nx * ny);
      small.width = nx;
      small.height = ny;
      img = sctx.createImageData(nx, ny);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      colours();
    };

    /** Push the surface down in a soft disc (a drop or a stone). */
    const drop = (px: number, py: number, radius: number, strength: number) => {
      const cx = px / cell, cy = py / cell, r = radius / cell;
      const x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(nx - 2, Math.ceil(cx + r));
      const y0 = Math.max(1, Math.floor(cy - r)), y1 = Math.min(ny - 2, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x - cx, y - cy) / r;
          if (d < 1) cur[y * nx + x] -= strength * (0.5 + 0.5 * Math.cos(d * Math.PI));
        }
    };

    const step = () => {
      // wave equation (two-buffer form): next = avg(neighbours)·2 − previous, damped
      for (let y = 1; y < ny - 1; y++) {
        const row = y * nx;
        for (let x = 1; x < nx - 1; x++) {
          const i = row + x;
          prev[i] = ((cur[i - 1] + cur[i + 1] + cur[i - nx] + cur[i + nx]) * 0.5 - prev[i]) * DAMP;
        }
      }
      const t = prev;
      prev = cur;
      cur = t;
    };

    const draw = () => {
      if (!img) return;
      const d = img.data;
      // light comes from the upper left; slope facing it = crest highlight, away = trough shade
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = y * nx + x;
          const gx = cur[i + 1] - cur[i - 1];
          const gy = cur[i + nx] - cur[i - nx];
          const s = -(gx * 0.7 + gy * 0.7); // dot with light direction
          const o = i * 4;
          if (s > 0) {
            const spec = Math.min(1, s * 0.9) ** 1.4;
            d[o] = light[0];
            d[o + 1] = light[1];
            d[o + 2] = light[2];
            d[o + 3] = Math.min(255, spec * 150);
          } else {
            const k = Math.min(1, -s * 0.9);
            d[o] = shade[0];
            d[o + 1] = shade[1];
            d[o + 2] = shade[2];
            d[o + 3] = Math.min(255, k * 140);
          }
        }
      }
      sctx.putImageData(img, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      // occasional rain
      rainIn -= dt;
      if (rainIn <= 0) {
        drop(Math.random() * w, Math.random() * h, 10 + Math.random() * 14, 2.2 + Math.random() * 2);
        rainIn = 1.6 + Math.random() * 2.6;
      }
      // fixed simulation rate (~60 Hz) regardless of display refresh
      acc += dt;
      let n = 0;
      while (acc >= 1 / 60 && n < 3) {
        step();
        acc -= 1 / 60;
        n++;
      }
      draw();
    };

    // input: stir with the mouse, a click drops a stone, the traveller lands with a splash
    let lastStir = 0;
    const local = (e: { clientX: number; clientY: number }) => {
      const r = host.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !visible) return;
      const now = performance.now();
      if (now - lastStir < 40) return;
      lastStir = now;
      const p = local(e);
      if (p.inside) drop(p.x, p.y, 12, 0.9);
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      if (p.inside && visible) drop(p.x, p.y, 22, 5);
    };
    const onLanded = () => {
      const a = document.querySelector('[data-descent-land]');
      if (!a) return;
      const r = a.getBoundingClientRect();
      const p = local({ clientX: r.left + r.width / 2, clientY: r.top + 8 });
      drop(p.x, p.y, 30, 7);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(host);
    const mo = new MutationObserver(colours);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('descent:landed', onLanded);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('descent:landed', onLanded);
    };
  }, [reduced]);

  return <canvas ref={ref} aria-hidden className={className ?? 'pointer-events-none absolute inset-0 -z-10 h-full w-full'} />;
}
