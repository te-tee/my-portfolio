'use client';

/**
 * Text that paints itself in when its section arrives: an accent-coloured edge sweeps through it
 * in reading order and leaves the final colour behind (see .paint in globals.css).
 * The trick: an inline span with background-clip: text and box-decoration-break: slice, so one
 * gradient runs across all its line fragments end to end, which is reading order. Moving the
 * background-position moves the brush.
 * While it paints, the text sits under a water-ripple filter (turbulence → displacement + a touch of
 * blur) that calms to nothing as the brush finishes, like ink settling after a drop.
 * Re-paints after a language switch while on screen. Instant and filter-free under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { cx } from '@/lib/utils';

const NS = 'http://www.w3.org/2000/svg';
let defs: SVGDefsElement | null = null;
let uid = 0;

/** One hidden <svg><defs> for every paint filter on the page. */
function filterHost() {
  if (defs?.isConnected) return defs;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  defs = document.createElementNS(NS, 'defs');
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

/** A private ripple filter for one element; returns a setter for its strength (1 → 0). */
function rippleFilter() {
  const id = `paint-water-${++uid}`;
  const f = document.createElementNS(NS, 'filter');
  f.id = id;
  for (const [k, v] of Object.entries({ x: '-4%', y: '-30%', width: '108%', height: '160%' })) f.setAttribute(k, v);
  const turb = document.createElementNS(NS, 'feTurbulence');
  turb.setAttribute('type', 'fractalNoise');
  turb.setAttribute('numOctaves', '2');
  turb.setAttribute('seed', String(uid % 97));
  const disp = document.createElementNS(NS, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');
  const blur = document.createElementNS(NS, 'feGaussianBlur');
  f.append(turb, disp, blur);
  filterHost().appendChild(f);
  const set = (k: number, t: number) => {
    // ripples drift (frequency breathes) while their amplitude dies away
    turb.setAttribute('baseFrequency', `${(0.008 + 0.003 * Math.sin(t * 2.1)).toFixed(4)} ${(0.05 + 0.012 * Math.sin(t * 1.7)).toFixed(4)}`);
    disp.setAttribute('scale', (k * 9).toFixed(2));
    blur.setAttribute('stdDeviation', (k * 0.9).toFixed(2));
  };
  return { url: `url(#${id})`, set, remove: () => f.remove() };
}

export default function Paint({ children, color = 'var(--muted)', className }: { children: React.ReactNode; color?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { lang } = useLang();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.dataset.painted = '1';
      return;
    }
    // longer text, slower brush (2–4.6 s)
    const len = el.textContent?.length ?? 0;
    const dur = Math.min(4.6, 2 + len / 80);
    el.style.transitionDuration = `${dur.toFixed(2)}s`;
    // start unpainted (also after a language switch), without animating the reset
    el.style.transitionProperty = 'none';
    el.dataset.painted = '';
    void el.offsetWidth;
    el.style.transitionProperty = '';

    let raf = 0;
    let water: ReturnType<typeof rippleFilter> | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        el.dataset.painted = '1';
        water = rippleFilter();
        el.style.filter = water.url;
        const t0 = performance.now();
        const tick = (now: number) => {
          const t = (now - t0) / 1000;
          const k = Math.max(0, 1 - t / (dur * 1.05)) ** 1.6;
          water!.set(k, t);
          if (k > 0) raf = requestAnimationFrame(tick);
          else {
            el.style.filter = '';
            water!.remove();
            water = null;
          }
        };
        raf = requestAnimationFrame(tick);
      },
      { rootMargin: '0px 0px -18% 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.style.filter = '';
      water?.remove();
    };
  }, [lang, reduce]);

  return (
    <span ref={ref} className={cx('paint', className)} style={{ '--paint': color } as React.CSSProperties}>
      {children}
    </span>
  );
}
