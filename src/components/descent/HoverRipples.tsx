'use client';

/**
 * Contour-ripple hovers: when the mouse enters a link or button, two irregular contour rings
 * spread from the cursor inside it and fade, like dropping a learner onto the map. The rings are
 * clipped to the element's own box and corner radius, so a row of buttons never fills with rings.
 * One delegated listener for the whole site, one fixed SVG layer, WAAPI animations that clean up
 * after themselves. Mouse only, never under reduced motion.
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
    let uid = 0;
    const NS = 'http://www.w3.org/2000/svg';

    const ripple = (x: number, y: number, el: Element) => {
      if (svg.childElementCount > MAX_LIVE) return;
      const box = el.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) return;
      // clip to the element: same box, same corner radius (pills stay pills)
      const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, box.height / 2);
      const id = `rp-${++uid}`;
      const clip = document.createElementNS(NS, 'clipPath');
      clip.id = id;
      const rect = document.createElementNS(NS, 'rect');
      for (const [k, v] of Object.entries({ x: box.left, y: box.top, width: box.width, height: box.height, rx: radius })) rect.setAttribute(k, String(v));
      clip.appendChild(rect);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('clip-path', `url(#${id})`);
      svg.append(clip, g);
      // rings sized to the element, so small icons and wide cards both get a proportionate ripple
      const size = Math.max(box.width, box.height) * 0.55;
      const seed = Math.random() * 10;
      let left = 2;
      for (let i = 0; i < 2; i++) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', blobPath(x, y, size * (0.75 + i * 0.45), seed + i * 0.6));
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', 'var(--accent)');
        p.setAttribute('stroke-width', i === 0 ? '1.3' : '0.9');
        p.setAttribute('vector-effect', 'non-scaling-stroke');
        p.style.transformOrigin = `${x}px ${y}px`;
        g.appendChild(p);
        p.animate(
          { transform: ['scale(0.25)', 'scale(1)'], opacity: [0, i === 0 ? 0.75 : 0.45, 0] },
          { duration: 900 + i * 180, delay: i * 70, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
        ).finished.finally(() => {
          if (--left === 0) {
            g.remove();
            clip.remove();
          }
        });
      }
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const hit = (e.target as Element | null)?.closest?.(TARGET) ?? null;
      if (hit === current) return;
      current = hit;
      if (hit && !hit.closest('[data-no-ripple]')) ripple(e.clientX, e.clientY, hit);
    };
    document.addEventListener('pointerover', onOver, { passive: true });
    return () => document.removeEventListener('pointerover', onOver);
  }, [reduced]);

  return <svg ref={layer} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full overflow-visible" />;
}
