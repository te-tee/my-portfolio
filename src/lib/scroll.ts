'use client';

/**
 * In-page navigation that glides with Lenis when it is running, or jumps under reduced motion.
 */
export function scrollToId(id: string) {
  const el = id === 'top' ? null : document.getElementById(id);
  if (id !== 'top' && !el) return false;
  const lenis = window.__lenis;
  if (lenis) lenis.scrollTo(el ?? 0, { force: true, duration: 1.6, easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  else if (el) el.scrollIntoView();
  else window.scrollTo(0, 0);
  if (location.hash !== `#${id}`) history.pushState(null, '', id === 'top' ? location.pathname : `#${id}`);
  return true;
}

export function smoothScrollTo(top: number) {
  const lenis = window.__lenis;
  if (lenis) lenis.scrollTo(top, { force: true, duration: 1.4 });
  else window.scrollTo(0, top);
}

/** Captures same-page hash links before Next's <Link> sees them. */
export function installSmoothAnchors() {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    const id = decodeURIComponent(url.hash.slice(1));
    if (id === 'main') return;
    if (scrollToId(id)) e.preventDefault();
  };
  window.addEventListener('click', onClick, true);
  return () => window.removeEventListener('click', onClick, true);
}
