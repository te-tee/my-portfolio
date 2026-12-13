'use client';

/**
 * Contour-ripple hovers: when the mouse enters any link or button, a few irregular contour rings
 * spread from the cursor and fade, like dropping a learner onto the map. One delegated listener
 * for the whole site (no per-component wiring), one fixed SVG layer, WAAPI animations that clean
 * up after themselves. Mouse only, never under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { blobPath } from '@/lib/transitions';

const TARGET = 'a[href], button, [role="button"]';
const MAX_LIVE = 18; // cap so fast sweeps over a toolbar never pile up

export default function HoverRipples() {
  const layer = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const svg = layer.current;
    if (!svg || reduced) return;
    let current: Element | null = null;

    const ripple = (x: number, y: number) => {
      if (svg.childElementCount > MAX_LIVE) return;
      const seed = Math.random() * 10;
      for (let i = 0; i < 3; i++) {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', blobPath(x, y, 30 + i * 14, seed + i * 0.6));
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', 'var(--accent)');
        p.setAttribute('stroke-width', i === 0 ? '1.3' : '0.9');
        p.setAttribute('vector-effect', 'non-scaling-stroke');
        p.style.transformOrigin = `${x}px ${y}px`;
        svg.appendChild(p);
        p.animate(
          { transform: ['scale(0.25)', 'scale(1)'], opacity: [0, i === 0 ? 0.75 : 0.45, 0] },
          { duration: 900 + i * 180, delay: i * 70, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
        ).finished.finally(() => p.remove());
      }
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const hit = (e.target as Element | null)?.closest?.(TARGET) ?? null;
      if (hit === current) return;
      current = hit;
      if (hit && !hit.closest('[data-no-ripple]')) ripple(e.clientX, e.clientY);
    };
    document.addEventListener('pointerover', onOver, { passive: true });
    return () => document.removeEventListener('pointerover', onOver);
  }, [reduced]);

  return <svg ref={layer} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full overflow-visible" />;
}
