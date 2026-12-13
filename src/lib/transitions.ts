'use client';

/**
 * Shapes for the page-wide View Transitions, so theme and language changes look like the site's
 * contour maps instead of stock wipes:
 * - waveClip / wavePath: a vertical contour-line edge that sweeps across (language switch)
 * - blobClip / blobPath: an irregular contour ring that floods out from a point (theme switch)
 * Clip polygons keep the same point count in every keyframe, so the browser interpolates them.
 * `liveOverlay` adds a decorative SVG with its own view-transition-name: it is rendered live above
 * the page snapshot, so its strokes can ride the edge of the clip.
 */

const WAVE_POINTS = 40;

/** x offset (in % of width) of the wave edge at height y (0–100). */
const waveAt = (y: number, amp: number) => amp * Math.sin((y / 100) * Math.PI * 2 * 2.2 + 0.6) + amp * 0.35 * Math.sin((y / 100) * Math.PI * 2 * 5.1);

/** Everything left of a wavy vertical edge at `x` (% of width). */
export function waveClip(x: number, amp = 2.6) {
  const pts = ['0% 0%'];
  for (let i = 0; i <= WAVE_POINTS; i++) {
    const y = (i / WAVE_POINTS) * 100;
    pts.push(`${(x + waveAt(y, amp)).toFixed(2)}% ${y.toFixed(2)}%`);
  }
  pts.push('0% 100%');
  return `polygon(${pts.join(',')})`;
}

/** The same edge as an SVG path in a 0–100 viewBox, offset by `dx`. */
export function wavePath(dx = 0, amp = 2.6) {
  let d = '';
  for (let i = 0; i <= WAVE_POINTS; i++) {
    const y = (i / WAVE_POINTS) * 100;
    d += `${i ? 'L' : 'M'}${(dx + waveAt(y, amp)).toFixed(2)},${y.toFixed(2)}`;
  }
  return d;
}

const BLOB_POINTS = 56;
const blobR = (a: number, seed: number) => 1 + 0.08 * Math.sin(5 * a + seed) + 0.05 * Math.sin(3 * a + seed * 1.7) + 0.03 * Math.sin(9 * a + seed * 0.4);

/** An irregular contour ring of radius `r` (px) around (x, y), as a clip polygon. */
export function blobClip(x: number, y: number, r: number, seed: number) {
  const pts: string[] = [];
  for (let i = 0; i < BLOB_POINTS; i++) {
    const a = (i / BLOB_POINTS) * Math.PI * 2;
    const k = r * blobR(a, seed);
    pts.push(`${(x + Math.cos(a) * k).toFixed(1)}px ${(y + Math.sin(a) * k).toFixed(1)}px`);
  }
  return `polygon(${pts.join(',')})`;
}

/** The same ring as an SVG path (px coordinates). */
export function blobPath(x: number, y: number, r: number, seed: number) {
  let d = '';
  for (let i = 0; i <= BLOB_POINTS; i++) {
    const a = (i / BLOB_POINTS) * Math.PI * 2;
    const k = r * blobR(a, seed);
    d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * k).toFixed(1)},${(y + Math.sin(a) * k).toFixed(1)}`;
  }
  return d + 'Z';
}

/**
 * Adds a full-screen decorative SVG that the transition renders live on top (its own
 * view-transition-name, see globals.css). Call inside the transition's update callback so it only
 * exists in the new state. Returns the element and a remover.
 */
export function liveOverlay(svgInner: string, viewBox?: string) {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200;view-transition-name:vt-overlay;';
  const vb = viewBox ? `viewBox="${viewBox}" preserveAspectRatio="none"` : '';
  el.innerHTML = `<svg width="100%" height="100%" ${vb} style="overflow:visible;display:block">${svgInner}</svg>`;
  document.body.appendChild(el);
  return { el, remove: () => el.remove() };
}
