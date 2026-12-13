'use client';

/**
 * A small cursor that follows the pointer with a little lag and changes state over elements
 * that declare one: data-cursor="play" | "open" | "drag" | "copy" (label from data-cursor-label).
 * Fine pointers only; the system cursor stays visible (we never hide it), so nothing is lost.
 */
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';

const LABELS: Record<string, [string, string]> = {
  play: ['View', 'Ansehen'],
  open: ['Open', 'Öffnen'],
  drag: ['Drag', 'Ziehen'],
  copy: ['Copy', 'Kopieren'],
  sample: ['Add sample', 'Hinzufügen'],
};

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ kind: string; label?: string } | null>(null);
  const { t } = useLang();

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = -100, y = -100, cx = -100, cy = -100, raf = 0;
    const loop = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      if (dot.current) dot.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (cx < -50) {
        cx = x;
        cy = y;
      }
      const target = e.target as Element | null;
      const el = target?.closest?.('[data-cursor]') as HTMLElement | null;
      // any other link or button: the dot opens into a ring
      const kind = el?.dataset.cursor ?? (target?.closest?.('a[href],button,[role="button"],label,select') ? 'link' : undefined);
      setState((prev) => (prev?.kind === kind && prev?.label === el?.dataset.cursorLabel ? prev : kind ? { kind, label: el?.dataset.cursorLabel } : null));
    };
    const onLeave = () => {
      x = y = cx = cy = -100;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const label = state && state.kind !== 'link' ? (state.label ?? (LABELS[state.kind] ? t(...LABELS[state.kind]) : state.kind)) : '';
  return (
    <div ref={dot} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[95] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div
        className={`-translate-x-1/2 -translate-y-1/2 grid place-items-center rounded-full transition-[width,height,background-color,opacity] duration-500 ease-[var(--ease-out-expo)] ${
          state?.kind === 'link'
            ? 'h-11 w-11 border border-paper/80 bg-paper/5 mix-blend-difference'
            : state
              ? 'h-[84px] w-[84px] bg-accent text-on-accent'
              : 'h-2 w-2 bg-paper mix-blend-difference'
        }`}
      >
        <span className={`slate !text-[11px] font-medium transition-opacity duration-300 ${state && state.kind !== 'link' ? 'opacity-100 delay-100' : 'opacity-0'}`}>
          {label}
          {state?.kind === 'play' && ' →'}
        </span>
      </div>
    </div>
  );
}
