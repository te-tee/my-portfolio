'use client';

/**
 * Scene 0 · Leader. A film-leader countdown (3 · 2 · 1) with a sweeping hand, then a cut to black.
 * Pure CSS on html.leader (set before first paint, once per session, never under reduced motion);
 * this only lets any input skip it and clears the class afterwards.
 */
import { useEffect } from 'react';

export const LEADER_MS = 2100;

/**
 * Run `cb` once the countdown has gone (at once if there is none), so heavy start-up work (shader
 * compiles, big canvases) does not compete with it. Returns a cancel function.
 */
export function afterLeader(cb: () => void) {
  const root = document.documentElement;
  if (!root.classList.contains('leader')) {
    cb();
    return () => {};
  }
  const mo = new MutationObserver(() => {
    if (root.classList.contains('leader')) return;
    mo.disconnect();
    cb();
  });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
}

export default function Leader() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('leader')) return;
    const end = () => {
      root.classList.add('leader-out');
      window.setTimeout(() => root.classList.remove('leader', 'leader-out'), 700);
      off();
    };
    // the countdown is CSS and started at first paint, not now: end it on its own clock, so a slow
    // hydration never cuts it short or leaves the last number hanging
    const a = document.querySelector('.leader-n3')?.getAnimations?.()[0];
    const elapsed = typeof a?.currentTime === 'number' ? a.currentTime : 0;
    const id = window.setTimeout(end, Math.max(250, LEADER_MS - elapsed));
    const skip = () => {
      window.clearTimeout(id);
      end();
    };
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    evs.forEach((e) => window.addEventListener(e, skip, { once: true, passive: true }));
    function off() {
      evs.forEach((e) => window.removeEventListener(e, skip));
    }
    return () => {
      window.clearTimeout(id);
      off();
    };
  }, []);

  return (
    <div aria-hidden className="leader-veil fixed inset-0 z-[100] place-items-center bg-ink">
      <div className="relative aspect-square w-[min(56vmin,420px)]">
        <div className="leader-sweep absolute inset-0 rounded-full" />
        <div className="absolute inset-[6%] rounded-full border border-paper/25" />
        <div className="absolute inset-[14%] rounded-full border border-paper/15" />
        <div className="absolute top-1/2 right-0 left-0 h-px bg-paper/20" />
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-paper/20" />
        <div className="display absolute inset-0 grid place-items-center text-[min(26vmin,190px)] text-paper">
          <span className="leader-n leader-n3">3</span>
          <span className="leader-n leader-n2">2</span>
          <span className="leader-n leader-n1">1</span>
        </div>
      </div>
      <p className="slate absolute bottom-10 left-1/2 -translate-x-1/2 text-faint">Phyo Wai Lin · Portfolio 2026</p>
    </div>
  );
}
