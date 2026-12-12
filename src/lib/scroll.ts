'use client';

/**
 * Smooth in-page scrolling, driven by JS instead of CSS `scroll-behavior: smooth`.
 * Why: Safari/iOS run native smooth scroll fast and with a fixed curve; this gives the same
 * slow ease-in-out everywhere. Duration grows with distance, any wheel/touch/key cancels it,
 * and reduced-motion users get an instant jump.
 */
import { animate } from 'motion';

let stop: (() => void) | null = null;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function smoothScrollTo(top: number) {
  stop?.();
  const from = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const to = Math.max(0, Math.min(max, top));
  const dist = Math.abs(to - from);
  if (dist < 2) return;
  if (reduced()) {
    window.scrollTo(0, to);
    return;
  }

  // 0.9 s for a short hop, up to 1.8 s for the whole page
  const duration = Math.min(1.8, 0.9 + dist / 5000);
  const controls = animate(from, to, {
    duration,
    ease: [0.65, 0, 0.25, 1],
    onUpdate: (v) => window.scrollTo(0, v),
  });
  const cancel = () => {
    controls.stop();
    cleanup();
  };
  const cleanup = () => {
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', cancel);
    if (stop === cancel) stop = null;
  };
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', cancel);
  controls.then(cleanup);
  stop = cancel;
}

export function scrollToId(id: string) {
  const el = id === 'top' ? null : document.getElementById(id);
  if (id !== 'top' && !el) return false;
  const margin = el ? parseFloat(getComputedStyle(el).scrollMarginTop) || 0 : 0;
  const top = el ? el.getBoundingClientRect().top + window.scrollY - margin : 0;
  // wait a frame so a closing mobile menu can release its scroll lock first
  requestAnimationFrame(() => smoothScrollTo(top));
  if (location.hash !== `#${id}`) history.pushState(null, '', id === 'top' ? location.pathname : `#${id}`);
  return true;
}

/**
 * Captures clicks on same-page hash links (`#id` or `/#id` while on `/`) before Next's <Link> sees them.
 * Next skips navigation when the event is already defaultPrevented.
 */
export function installSmoothAnchors() {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    const id = decodeURIComponent(url.hash.slice(1));
    if (id === 'main') return; // skip link: keep native focus behaviour
    if (scrollToId(id)) e.preventDefault();
  };
  window.addEventListener('click', onClick, true);
  return () => window.removeEventListener('click', onClick, true);
}
