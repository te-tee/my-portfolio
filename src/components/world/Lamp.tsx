'use client';

/**
 * A soft warm pool of light that follows the pointer (mouse and pen only), and the ink reveal:
 * every [data-ink] element in view gets --lx/--ly, the lamp's position in its own box, which the
 * CSS mask in globals.css uses to light up its hidden copy. One rAF per pointer move.
 */
import { useEffect, useRef } from 'react';

export default function Lamp() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lights');
      if (saved) document.documentElement.dataset.lights = saved;
    } catch {}
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let x = -999, y = -999, raf = 0;
    const update = () => {
      raf = 0;
      const g = glow.current;
      if (g) g.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const inks = document.querySelectorAll<HTMLElement>('[data-ink]');
      for (const el of inks) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) continue;
        el.style.setProperty('--lx', `${x - r.left}px`);
        el.style.setProperty('--ly', `${y - r.top}px`);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      x = e.clientX;
      y = e.clientY;
      glow.current?.classList.add('on');
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onScroll = () => {
      if (x > -999 && !raf) raf = requestAnimationFrame(update);
    };
    const onLeave = () => glow.current?.classList.remove('on');
    if (fine.matches) {
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <div ref={glow} aria-hidden className="lamp pointer-events-none fixed top-0 left-0 z-[60]" />;
}
