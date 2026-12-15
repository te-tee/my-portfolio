'use client';

/**
 * The minimap in the corner: the place photographed from straight above (once, while it loads),
 * turned so that the way you look is always up, with you as the arrow in the middle. Tap or click it
 * to make it bigger. Drawing it is one image copy a frame, so it costs next to nothing.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Engine, MapShot } from '@/world/core/engine';
import { useLang } from '@/lib/i18n';

export type MapMark = { x: number; z: number; color: string };

export default function MiniMap({ shot, engine, marks = [], hidden }: { shot: MapShot | null; engine: RefObject<Engine | null>; marks?: MapMark[]; hidden?: boolean }) {
  const { t } = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  const [big, setBig] = useState(false);
  const marksRef = useRef(marks);
  useEffect(() => {
    marksRef.current = marks;
  }, [marks]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !shot || hidden) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = '';
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const p = engine.current?.pose();
      if (!p) return;
      const css = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.round(css * dpr);
      if (canvas.width !== size) {
        canvas.width = canvas.height = size;
        last = '';
      }
      // only redraw when something moved
      const key = `${size}|${p.x.toFixed(2)}|${p.z.toFixed(2)}|${p.facing.toFixed(3)}|${p.view.toFixed(3)}|${marksRef.current.length}`;
      if (key === last) return;
      last = key;
      const [x0, z0, x1, z1] = shot.bounds;
      const c = size / 2;
      const k = size / (2 * shot.radius * (big ? 1.6 : 1));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, c - dpr, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = shot.base;
      ctx.fillRect(0, 0, size, size);
      // the way you look is up
      ctx.translate(c, c);
      ctx.rotate(p.view);
      ctx.scale(k, k);
      ctx.translate(-p.x, -p.z);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(shot.image, x0, z0, x1 - x0, z1 - z0);
      for (const m of marksRef.current) {
        ctx.beginPath();
        ctx.arc(m.x, m.z, 5 * dpr / k, 0, Math.PI * 2);
        ctx.fillStyle = m.color;
        ctx.shadowColor = m.color;
        ctx.shadowBlur = 10 * dpr;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
      // a soft edge, so the photo fades into the ring
      const fade = ctx.createRadialGradient(c, c, c * 0.62, c, c, c);
      fade.addColorStop(0, 'rgba(0,0,0,0)');
      fade.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = fade;
      ctx.beginPath();
      ctx.arc(c, c, c - dpr, 0, Math.PI * 2);
      ctx.fill();
      // you: an arrow, turned to where you face (in street view that is always straight up)
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(p.view - p.facing);
      const a = 9 * dpr;
      ctx.beginPath();
      ctx.moveTo(0, -a);
      ctx.lineTo(a * 0.72, a * 0.78);
      ctx.lineTo(0, a * 0.36);
      ctx.lineTo(-a * 0.72, a * 0.78);
      ctx.closePath();
      ctx.fillStyle = '#fff6e8';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 4 * dpr;
      ctx.fill();
      ctx.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [shot, engine, hidden, big]);

  if (!shot) return null;
  return (
    <button
      type="button"
      onClick={() => setBig((b) => !b)}
      aria-label={big ? t('Make the map smaller', 'Karte verkleinern') : t('Make the map bigger', 'Karte vergrößern')}
      className={`pointer-events-auto block shrink-0 rounded-full border border-white/50 bg-black/30 p-0 shadow-[0_6px_24px_rgba(0,0,0,0.35)] backdrop-blur transition-[width,height,opacity] duration-300 hover:border-white ${
        big ? 'h-56 w-56 md:h-64 md:w-64' : 'h-28 w-28 md:h-36 md:w-36'
      } ${hidden ? 'invisible opacity-0' : ''}`}
    >
      <canvas ref={ref} className="h-full w-full rounded-full" aria-hidden="true" />
    </button>
  );
}
