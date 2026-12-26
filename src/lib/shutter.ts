'use client';

/**
 * The shutter: the site's one transition between states. Two bars close over the page, a large word
 * in the middle rolls over from where you are to where you are going, the change happens behind the
 * bars, and they open again. Used for the language switch (lib/i18n.ts), for every move between pages
 * (components/system/Curtain.tsx) and for the walk into the 3D world, where the bars stay shut, with a
 * slow loading line under the word, until the world says it is ready.
 *
 * Everything that moves here is transform or opacity, so it stays smooth on the compositor even while
 * the main thread is busy building the next page or the world.
 */
import { projects } from '@/content/projects';

/**
 * The 3D world's name, on the shutter and in the menu. `linked` puts its button in the contact section and its entry in
 * the menu; while it is false the page is still built at /world/, but nothing on the site leads there.
 */
export const WORLD = {
  linked: false,
  en: 'Through the door',
  de: 'Durch die Tür',
  subEn: 'A small 3D walk from Yangon',
  subDe: 'Ein kleiner 3D-Spaziergang ab Yangon',
  /** the word on the shutter on the way in: where the walk starts */
  word: 'Yangon',
};

const de = () => document.documentElement.lang === 'de';

/** The word for a path: the page you are on or going to. */
export function labelFor(path: string) {
  const p = path.replace(/^\/my-portfolio/, '').replace(/\/$/, '') || '/';
  if (p.startsWith('/world')) return WORLD.word;
  if (p === '/projects') return de() ? 'Projekte' : 'Projects';
  const m = p.match(/^\/work\/([^/]+)/);
  if (m) return projects.find((x) => x.slug === m[1])?.title ?? (de() ? 'Projekt' : 'Project');
  if (p === '/') return 'Portfolio';
  return 'Phyo Wai Lin';
}

let busy = false;
export const shutterBusy = () => busy;

/** Wait for `p`, but never longer than `ms`: the bars must always open again. */
export const atMost = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<void>((r) => window.setTimeout(r, ms))]);

const CLOSE = 600; // bars shut
const ROLL = 560; // the old word starts to leave
const SWAP = 280; // …and the new one comes in
const SHOW = 1450; // shortest time from start to opening
const OPEN = 650;

/**
 * Close, roll the word from `from` to `to`, run `mid` behind the bars (with the new word coming in),
 * wait for `until` if given, then open. Resolves when the bars are open again.
 * Under reduced motion it only runs `mid` and waits.
 */
export async function shutter(o: { from: string; to: string; meta?: string; mid: () => void; until?: Promise<unknown> }) {
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.querySelector('.curtain-bar') || busy) {
    o.mid();
    await o.until;
    return;
  }
  busy = true;
  const card = document.createElement('div');
  card.className = 'lang-swap';
  card.setAttribute('aria-hidden', 'true');
  const word = document.createElement('span');
  word.className = 'lang-swap-word';
  word.textContent = o.from;
  const line = document.createElement('span');
  line.className = 'lang-swap-line';
  line.appendChild(word);
  const meta = document.createElement('span');
  meta.className = 'lang-swap-meta';
  meta.textContent = o.meta ?? '';
  const bar = document.createElement('span');
  bar.className = 'lang-swap-load';
  card.append(line, meta, bar);
  document.body.appendChild(card);
  root.classList.add('cut');
  requestAnimationFrame(() => card.classList.add('in'));
  const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
  const t0 = performance.now();

  await wait(Math.max(CLOSE, ROLL) - 40);
  word.classList.add('out');
  await wait(SWAP);
  word.textContent = o.to;
  word.classList.remove('out');
  word.classList.add('from-below');
  void word.offsetWidth;
  word.classList.remove('from-below');
  try {
    o.mid();
  } catch {}

  const minimum = wait(Math.max(0, SHOW - (performance.now() - t0)));
  if (o.until) {
    // the slow loading line fades in on its own CSS delay, so it appears even while the next place
    // is being built and the main thread has no time for timers; short cuts open before it shows
    card.classList.add('wait');
    await Promise.all([minimum, o.until.catch(() => {})]);
  } else await minimum;

  card.classList.remove('in', 'wait');
  card.classList.add('leave');
  root.classList.remove('cut');
  await wait(OPEN);
  card.remove();
  busy = false;
}
