'use client';

/**
 * Journey · a route across a dotted map: Yangon → Singapore → Bangkok → Hildesheim.
 *
 * The map is the same language as the intro: a field of points (land sampled every 1.1° from
 * Natural Earth 50m). Scrolling flies the camera from city to city while the route draws itself;
 * at each stop the milestones land one by one, as pins around the city and as rows in the panel.
 * Achievements are amber, with a pulse. Everything here comes from the CV (content/film.ts).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { clips, type Clip } from '@/content/film';
import { useSectionProgress } from '@/lib/progress';
import { smoothScrollTo } from '@/lib/scroll';
import { CutLink } from '@/components/system/Curtain';
import { cx } from '@/lib/utils';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
// map frame (must match public/map-dots.json): lon -14..116, lat 62..-12
const L0 = -14, A1 = 62, VW = 130, VH = 74;
const at = (lon: number, lat: number) => ({ x: lon - L0, y: A1 - lat });

type Stop = {
  id: 'mm' | 'sg' | 'th' | 'de';
  name: { en: string; de: string };
  country: { en: string; de: string } | null;
  years: string;
  line: { en: string; de: string };
  p: { x: number; y: number };
  /** scroll window of the chapter */
  a: number;
  b: number;
};
const STOPS: Stop[] = [
  { id: 'mm', name: { en: 'Yangon', de: 'Yangon' }, country: { en: 'Myanmar', de: 'Myanmar' }, years: '', line: { en: 'Where it starts. Burmese is my first language.', de: 'Hier beginnt alles. Birmanisch ist meine Muttersprache.' }, p: at(96.16, 16.84), a: 0, b: 0.12 },
  { id: 'sg', name: { en: 'Singapore', de: 'Singapur' }, country: null, years: '2021 – 2024', line: { en: 'A diploma, a Cyber Security degree with Distinction, and the first team projects.', de: 'Ein Diplom, ein Cyber-Security-Abschluss mit Auszeichnung und die ersten Teamprojekte.' }, p: at(103.82, 1.35), a: 0.16, b: 0.47 },
  { id: 'th', name: { en: 'Bangkok', de: 'Bangkok' }, country: { en: 'Thailand', de: 'Thailand' }, years: '2025', line: { en: 'A year in Bangkok, preparing the move to a master’s in Germany.', de: 'Ein Jahr in Bangkok, als Vorbereitung auf den Master in Deutschland.' }, p: at(100.5, 13.75), a: 0.53, b: 0.6 },
  { id: 'de', name: { en: 'Hildesheim', de: 'Hildesheim' }, country: { en: 'Germany', de: 'Deutschland' }, years: '2026 – ', line: { en: 'MSc Data Analytics, research, hackathons and shipped products.', de: 'M.Sc. Data Analytics, Forschung, Hackathons und fertige Produkte.' }, p: at(9.95, 52.15), a: 0.74, b: 1 },
];
/** each country gets its own colour on the map and in the rail (per theme, in globals.css) */
const TINT: Record<Stop['id'], string> = { mm: 'var(--t-mm)', sg: 'var(--t-sg)', th: 'var(--t-th)', de: 'var(--t-de)' };
const ORDER = [...clips].sort((a, b) => a.start - b.start);
const byStop = (id: Stop['id']) => ORDER.filter((c) => (c.place as string) === id);
/** when (in section progress) each milestone of a stop lands */
const landAt = (s: Stop, i: number, n: number) => s.a + ((i + 0.6) / n) * (s.b - s.a) * 0.86;

// camera keyframes: progress → focus point and zoom
const [MM, SG, TH, DE] = STOPS.map((x) => x.p);
const mid = { x: (TH.x + DE.x) / 2, y: (TH.y + DE.y) / 2 - 4 };
const CAM: [number, number, number, number][] = [
  [0, MM.x, MM.y, 2.1],
  [0.08, MM.x, MM.y, 1.8],
  [0.16, SG.x, SG.y, 1.8],
  [0.47, SG.x, SG.y, 1.95],
  [0.53, TH.x, TH.y, 1.8],
  [0.6, TH.x, TH.y, 1.9],
  [0.67, mid.x, mid.y, 0.95],
  [0.74, DE.x, DE.y, 1.8],
  [1, DE.x, DE.y, 2.0],
];
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function camAt(k: number) {
  for (let i = 1; i < CAM.length; i++) {
    if (k <= CAM[i][0]) {
      const [k0, x0, y0, s0] = CAM[i - 1], [k1, x1, y1, s1] = CAM[i];
      const t = ease((k - k0) / Math.max(1e-6, k1 - k0));
      // zoom in log space so the fly-out feels even
      return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, s: Math.exp(Math.log(s0) + (Math.log(s1) - Math.log(s0)) * t) };
    }
  }
  const l = CAM[CAM.length - 1];
  return { x: l[1], y: l[2], s: l[3] };
}
/** Where the camera puts the map for a section progress k on a w × h frame: a map point p lands on
 *  screen at (ox + (p.x − cx)·m, oy + (p.y − cy)·m). The focus sits right of centre on wide
 *  screens and in the upper half on phones. `sc` is px per map unit under preserveAspectRatio slice. */
function frameAt(k: number, w: number, h: number) {
  const wide = w >= 900;
  const sc = Math.max(w / VW, h / VH);
  const c = camAt(k);
  return { ox: w * (wide ? 0.68 : 0.5), oy: h * (wide ? 0.5 : 0.31), m: sc * c.s, sc, c };
}
const seg = (k: number, a: number, b: number) => Math.min(1, Math.max(0, (k - a) / (b - a)));
// routes: gentle arcs, bowed away from the equator
const arc = (p: { x: number; y: number }, q: { x: number; y: number }, bow: number) => {
  const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
  const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy);
  return `M${p.x} ${p.y} Q${mx + (-dy / len) * bow} ${my + (dx / len) * bow} ${q.x} ${q.y}`;
};
const ROUTES = [
  { d: arc(MM, SG, -3), a: 0.09, b: 0.16 },
  { d: arc(SG, TH, 2), a: 0.475, b: 0.53 },
  { d: arc(TH, DE, -14), a: 0.605, b: 0.74 },
];

const KIND: Record<Clip['track'], { en: string; de: string }> = {
  edu: { en: 'Education', de: 'Studium' },
  work: { en: 'Project', de: 'Projekt' },
  award: { en: 'Achievement', de: 'Auszeichnung' },
};
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_DE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

export default function Journey() {
  const { t, lang } = useLang();
  const months = lang === 'de' ? MONTHS_DE : MONTHS_EN;
  const fmt = (y: number) => `${months[Math.min(11, Math.floor((y - Math.floor(y)) * 12 + 0.001))]} ${Math.floor(y)}`;
  const span = (c: Clip) => (c.end - c.start > 0.02 ? `${fmt(c.start)} – ${c.end >= 2026.95 ? t('today', 'heute') : fmt(c.end)}` : fmt(c.start));

  // the dotted map is drawn on a canvas (one pass, culled to the screen): an SVG of ~5,500 round-capped
  // points re-rasterised on every scroll frame was slow on phones, and Safari drew its non-scaling
  // strokes at map scale (huge overlapping discs)
  const pts = useRef<{ base: Float32Array; lands: Partial<Record<Stop['id'], Float32Array>> } | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  /** paint the canvas now (inside a frame) or on the next frame */
  const redraw = useRef<(now?: boolean) => void>(() => {});
  const canvas = useRef<HTMLCanvasElement>(null);
  // the map is only fetched and drawn when the section comes near the screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        fetch(`${BASE}/map-dots.json`)
          .then((r) => r.json())
          .then((j: { d: string; c?: Record<string, string> }) => {
            if (!alive) return;
            const parse = (d: string) => new Float32Array(d.split(/[ ,]/).map(Number));
            pts.current = {
              base: parse(j.d),
              lands: Object.fromEntries(Object.entries(j.c ?? {}).map(([k, d]) => [k, parse(d)])) as Partial<Record<Stop['id'], Float32Array>>,
            };
            redraw.current();
          })
          .catch(() => {});
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, []);

  const svg = useRef<SVGSVGElement>(null);
  const kRef = useRef(0);
  const stopRef = useRef(0);
  /** current opacity of each country's dots, eased towards its target when the stop changes */
  const fade = useRef<number[]>(STOPS.map((_, i) => (i === 0 ? 1 : 0.55)));
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    let raf = 0, last = 0, w = 0, h = 0, dpr = 1;
    let cols: { map: string; tint: Record<Stop['id'], string> } | null = null;
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
    };
    const target = (i: number) => (i === stopRef.current ? 1 : i < stopRef.current ? 0.75 : 0.55);
    const paint = (now: number) => {
      cancelAnimationFrame(raf);
      raf = 0;
      const P = pts.current;
      if (!P || !w) return;
      if (!cols) {
        const st = getComputedStyle(document.documentElement);
        const g = (n: string) => st.getPropertyValue(n).trim();
        cols = { map: `rgb(${g('--map')} / ${g('--map-a')})`, tint: { mm: g('--t-mm'), sg: g('--t-sg'), th: g('--t-th'), de: g('--t-de') } };
      }
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      let moving = false;
      fade.current = fade.current.map((cur, i) => {
        const t = target(i), d = t - cur;
        if (Math.abs(d) < 0.004) return t;
        moving = true;
        return cur + Math.sign(d) * Math.min(Math.abs(d), (dt / 700) * 0.5);
      });
      const v = frameAt(kRef.current, w, h);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const dots = (a: Float32Array, r: number) => {
        ctx.beginPath();
        for (let i = 0; i < a.length; i += 2) {
          const x = v.ox + (a[i] - v.c.x) * v.m, y = v.oy + (a[i + 1] - v.c.y) * v.m;
          if (x < -r || y < -r || x > w + r || y > h + r) continue;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      };
      ctx.globalAlpha = 1;
      ctx.fillStyle = cols.map;
      dots(P.base, 1.6);
      STOPS.forEach((s, i) => {
        const a = P.lands[s.id];
        if (!a) return;
        ctx.globalAlpha = fade.current[i];
        ctx.fillStyle = cols!.tint[s.id];
        dots(a, s.id === 'sg' ? 1.8 : 1.7);
      });
      ctx.globalAlpha = 1;
      if (moving) raf = requestAnimationFrame(paint);
      else last = 0;
    };
    redraw.current = (now) => {
      if (now) paint(performance.now());
      else if (!raf) raf = requestAnimationFrame(paint);
    };
    size();
    paint(performance.now());
    const ro = new ResizeObserver(() => {
      size();
      paint(performance.now());
    });
    ro.observe(cv);
    // a theme switch repaints at once, so the new theme's snapshot already has the new colours
    const mo = new MutationObserver(() => {
      cols = null;
      paint(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      redraw.current = () => {};
    };
  }, []);
  const cam = useRef<SVGGElement>(null);
  const routes = useRef<(SVGPathElement | null)[]>([]);
  const comet = useRef<SVGCircleElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState(0);
  const [landed, setLanded] = useState(0); // milestones landed in the current stop
  const rail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  // when the list would reach the rail, the oldest milestones fold away upwards to make room
  const [drop, setDrop] = useState(0);
  const [vh, setVh] = useState(0);
  // the robot reacts to each new stop
  const firstStop = useRef(true);
  useEffect(() => {
    if (firstStop.current) {
      firstStop.current = false;
      return;
    }
    window.dispatchEvent(new CustomEvent('journey:stop'));
  }, [stop]);
  useEffect(() => {
    const fit = () => setVh(window.innerHeight);
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  useLayoutEffect(() => {
    const ol = list.current, rl = rail.current;
    if (!ol || !rl) return setDrop(0);
    const avail = rl.getBoundingClientRect().top - ol.getBoundingClientRect().top - 24;
    const lis = [...ol.children] as HTMLElement[];
    let sum = 0, keep = 0;
    for (let i = Math.min(landed, lis.length) - 1; i >= 0; i--) {
      const item = lis[i].querySelector<HTMLElement>('[data-item]');
      const detail = lis[i].querySelector<HTMLElement>('[data-detail]');
      if (!item || !item.offsetParent) continue;
      const head = item.querySelector<HTMLElement>('[data-head]')?.offsetHeight ?? 40;
      const h = head + 16 + (i === landed - 1 && detail ? detail.scrollHeight : 0);
      if (sum + h > avail && keep > 0) break;
      sum += h;
      keep++;
    }
    const d = Math.max(0, landed - keep);
    setDrop((p) => (p === d ? p : d));
  }, [landed, stop, vh]);

  const ref = useSectionProgress<HTMLElement>((k) => {
    // camera: keep the focus at a fixed spot on screen (right side on desktop, upper half on phones)
    kRef.current = k;
    const el = svg.current, g = cam.current;
    if (el && g) {
      const r = el.getBoundingClientRect();
      const v = frameAt(k, r.width, r.height);
      // screen point → viewBox units
      const ux = (v.ox - (r.width - VW * v.sc) / 2) / v.sc;
      const uy = (v.oy - (r.height - VH * v.sc) / 2) / v.sc;
      g.setAttribute('transform', `translate(${ux} ${uy}) scale(${v.c.s}) translate(${-v.c.x} ${-v.c.y})`);
      // strokes keep a constant on-screen width: 1 unit = sc·s px (no vector-effect, which Safari gets wrong here)
      g.style.setProperty('--u', String(1 / v.m));
    }
    ROUTES.forEach((rt, i) => {
      const p = routes.current[i];
      if (p) p.style.strokeDashoffset = String(1 - seg(k, rt.a, rt.b));
    });
    // the comet rides whichever route is drawing
    const live = ROUTES.find((rt) => k > rt.a && k < rt.b);
    const cp = live ? routes.current[ROUTES.indexOf(live)] : null;
    if (comet.current) {
      if (cp) {
        const L = cp.getTotalLength();
        const pt = cp.getPointAtLength(L * seg(k, live!.a, live!.b));
        comet.current.setAttribute('cx', String(pt.x));
        comet.current.setAttribute('cy', String(pt.y));
        comet.current.style.opacity = '1';
      } else comet.current.style.opacity = '0';
    }
    if (bar.current) {
      bar.current.style.transform = `scaleX(${k})`;
      bar.current.parentElement!.dataset.k = k.toFixed(4);
    }
    if (rail.current) {
      const out = Math.max(seg(k, 0.965, 0.995), 1 - seg(k, 0, 0.02));
      rail.current.style.opacity = String(1 - out);
      rail.current.style.transform = `translateY(${(out * 28).toFixed(1)}px)`;
      rail.current.dataset.on = out < 0.5 ? '1' : '0';
    }
    const si = k < 0.13 ? 0 : k < 0.5 ? 1 : k < 0.67 ? 2 : 3;
    const s = STOPS[si];
    const list = byStop(s.id);
    let n = 0;
    list.forEach((_, i) => {
      if (k >= landAt(s, i, list.length)) n = i + 1;
    });
    stopRef.current = si;
    redraw.current(true);
    setStop((p) => (p === si ? p : si));
    setLanded((p) => (p === n ? p : n));
  });

  const jumpTo = (k: number) => {
    const el = ref.current;
    if (!el) return;
    smoothScrollTo(el.getBoundingClientRect().top + window.scrollY + k * (el.offsetHeight - window.innerHeight));
  };

  const cur = STOPS[stop];
  const items = byStop(cur.id);
  // pins around each city, laid out on a small spiral so they never overlap the city mark
  const pins = useMemo(
    () =>
      STOPS.flatMap((s) =>
        byStop(s.id).map((c, i) => {
          const ang = -Math.PI / 2 + i * 2.4;
          const rad = 0.9 + i * 0.22;
          return { c, s, i, x: Math.round((s.p.x + Math.cos(ang) * rad) * 1000) / 1000, y: Math.round((s.p.y + Math.sin(ang) * rad * 0.8) * 1000) / 1000 };
        }),
      ),
    [],
  );
  const awards = ORDER.filter((c) => c.track === 'award').length;

  return (
    <section
      ref={(el) => {
        ref.current = el;
        sectionRef.current = el;
      }}
      id="journey" aria-labelledby="journey-h" className="relative h-[600vh] border-t border-line">
      {/* the full record for screen readers and search */}
      <p className="sr-only">{STOPS.map((s) => `${s.name[lang]}${s.country ? `, ${s.country[lang]}` : ''}${s.years ? ` ${s.years}` : ''}: ${s.line[lang]}`).join(' ')}</p>
      <ol className="sr-only">
        {ORDER.map((c) => (
          <li key={`${c.start}-${c.title.en}`}>
            {t(KIND[c.track].en, KIND[c.track].de)}: {c.title[lang]}, {c.org[lang]}, {span(c)}
            {c.note ? `. ${c.note[lang]}` : ''}
          </li>
        ))}
      </ol>

      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* map: dots on a canvas, the route, pins and cities in SVG above it */}
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        <svg ref={svg} aria-hidden viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="jr-glow">
              <stop offset="0" style={{ stopColor: 'var(--accent)', stopOpacity: 0.55 }} />
              <stop offset="1" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
            </radialGradient>
          </defs>
          <g ref={cam}>
            {ROUTES.map((rt, i) => (
              <g key={i}>
                <path d={rt.d} fill="none" pathLength={100} strokeDasharray=".35 .9" style={{ stroke: 'rgb(var(--map) / .3)', strokeWidth: 'calc(var(--u, .05) * 1.2)' }} />
                <path
                  ref={(e) => {
                    routes.current[i] = e;
                  }}
                  d={rt.d}
                  fill="none"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="1 1"
                  style={{ stroke: 'var(--accent)', strokeDashoffset: 1, strokeWidth: 'calc(var(--u, .05) * 2)' }}
                />
              </g>
            ))}
            <circle ref={comet} r=".7" fill="url(#jr-glow)" style={{ opacity: 0 }} />
            {pins.map(({ c, s, i, x, y }) => {
              const on = STOPS.indexOf(s) < stop || (s === cur && i < landed);
              const award = c.track === 'award';
              return (
                <g key={`${c.start}-${c.title.en}`} className="transition-opacity duration-700" style={{ opacity: on ? 1 : 0 }}>
                  <line x1={s.p.x} y1={s.p.y} x2={x} y2={y} style={{ stroke: award ? 'color-mix(in oklab, var(--accent) 50%, transparent)' : 'rgb(var(--map) / .35)', strokeWidth: 'calc(var(--u, .05) * .8)' }} />
                  {award && on && <circle cx={x} cy={y} r=".5" fill="none" style={{ stroke: 'var(--accent)', strokeWidth: 'calc(var(--u, .05) * 1)' }} className="jr-pulse" />}
                  <circle cx={x} cy={y} r={award ? 0.2 : 0.14} style={{ fill: award ? 'var(--accent)' : 'var(--paper)' }} />
                </g>
              );
            })}
            {STOPS.map((s, i) => (
              <g key={s.id}>
                <circle cx={s.p.x} cy={s.p.y} r=".9" fill="url(#jr-glow)" style={{ opacity: i <= stop ? 1 : 0.25 }} />
                <circle cx={s.p.x} cy={s.p.y} r=".5" fill="none" style={{ stroke: TINT[s.id], strokeWidth: 'calc(var(--u, .05) * 1.2)', opacity: i === stop ? 0.9 : 0.4 }} />
                <circle cx={s.p.x} cy={s.p.y} r=".22" style={{ fill: i <= stop ? 'var(--accent)' : 'var(--faint)' }} />
              </g>
            ))}
          </g>
        </svg>
        {/* readability: the panel side and the edges fall off into the fog */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_68%_50%,transparent_45%,color-mix(in_oklab,var(--ink)_85%,transparent)_100%)] max-[899px]:bg-[radial-gradient(ellipse_at_50%_31%,transparent_35%,color-mix(in_oklab,var(--ink)_85%,transparent)_100%)]" />
        {/* phones: the heading sits over the map, so the top falls off too */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-ink via-ink/80 to-transparent min-[900px]:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[58%] bg-gradient-to-r from-ink/90 via-ink/60 to-transparent max-[899px]:inset-x-0 max-[899px]:top-auto max-[899px]:h-[58%] max-[899px]:w-full max-[899px]:bg-gradient-to-t" />

        {/* panel */}
        <div className="relative mx-auto flex h-full max-w-[1600px] flex-col px-[5vw] pt-24 pb-24 max-[899px]:pb-20">
          <div className="flex items-baseline justify-between gap-6">
            <h2 id="journey-h" className="slate text-faint">
              {t('Journey', 'Werdegang')} <span className="text-paper">2021 – {t('today', 'heute')}</span>
            </h2>
            <p className="slate text-faint" aria-hidden>
              <span className="text-accent">◆ {awards}</span> {t('achievements', 'Auszeichnungen')}
            </p>
          </div>

          <div className="mt-[4vh] w-full min-[900px]:max-w-[min(46%,640px)] max-[899px]:mt-auto" aria-hidden>
            <AnimatePresence mode="wait">
              <motion.div
                key={cur.id}
                initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -18, filter: 'blur(8px)' }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="slate flex gap-4 text-faint">
                  <span className="text-accent tabular-nums">0{stop + 1} / 0{STOPS.length}</span>
                  <span>{cur.years ? cur.years + (cur.id === 'de' ? t('today', 'heute') : '') : t('Origin', 'Herkunft')}</span>
                  {cur.country && <span className="text-paper/70">{cur.country[lang]}</span>}
                </p>
                <p className="display mt-3 text-[clamp(2.8rem,min(7.2vw,12vh),7.6rem)] leading-[0.9]">{cur.name[lang]}</p>
                <p className="mt-4 max-w-[42ch] text-[clamp(1rem,1.25vw,1.2rem)] text-paper/80">{cur.line[lang]}</p>

                {items.length > 0 && (
                  <ol ref={list} className="mt-7 max-[899px]:mt-5 max-[899px]:min-h-[7.5rem]">
                    {items.map((c, i) => {
                      const shown = i < landed, live = i === landed - 1;
                      const award = c.track === 'award';
                      return (
                        <li
                          key={`${c.start}-${c.title.en}`}
                          className={cx(
                            'grid transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)]',
                            // not landed yet: no space taken; folded away: rises and fades out
                            shown && i >= drop ? 'grid-rows-[1fr] opacity-100' : i < drop ? 'grid-rows-[0fr] -translate-y-3 opacity-0' : 'grid-rows-[0fr] opacity-0',
                            // phones: only the milestone that just landed
                            !live && 'max-[899px]:hidden',
                          )}
                        >
                         <div className="min-h-0 overflow-hidden">
                          <div
                            data-item
                            className={cx(
                              'relative mb-1 border-l py-1.5 pl-4 transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)]',
                              shown ? 'translate-x-0 blur-0' : 'translate-x-3 blur-sm',
                              live ? (award ? 'border-accent' : 'border-paper/70') : 'border-line-2',
                            )}
                          >
                          <div data-head>
                          <p className="slate flex flex-wrap gap-x-3 !text-[11px] text-faint">
                            <span className={award ? 'text-accent' : ''}>
                              {award ? '◆ ' : ''}
                              {t(KIND[c.track].en, KIND[c.track].de)}
                            </span>
                            <span className="tabular-nums">{span(c)}</span>
                          </p>
                          <p className={cx('display-md mt-0.5 text-[clamp(1rem,1.3vw,1.25rem)] leading-snug', award ? 'text-accent' : 'text-paper')}>{c.title[lang]}</p>
                          </div>
                          <div className={cx('grid transition-[grid-template-rows] duration-500', live ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                            <div data-detail className="overflow-hidden">
                              <p className="pt-0.5 text-[0.95rem] text-muted">
                                {c.org[lang]}
                                {c.note ? ` · ${c.note[lang]}` : ''}
                              </p>
                              {c.slug && (
                                <CutLink href={`/work/${c.slug}`} tabIndex={live ? 0 : -1} data-cursor="play" className="slate mt-1 inline-flex min-h-6 items-center gap-2 !text-[11px] text-paper hover:text-accent">
                                  ▸ {t('View project', 'Projekt ansehen')}
                                </CutLink>
                              )}
                            </div>
                          </div>
                          </div>
                         </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
                {cur.id === 'mm' && <p className="slate mt-8 text-faint">{t('Scroll to follow the route', 'Scrollen, um der Route zu folgen')} ↓</p>}
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
        {/* chapter rail: pinned to the bottom of the frame; it rises in at the start and sinks away at the end */}
        <div ref={rail} className="absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-[5vw] pb-8 will-change-transform">
          <div data-bot-rail className="relative h-px bg-line-2">
            <div ref={bar} className="absolute inset-0 origin-left bg-accent" style={{ transform: 'scaleX(0)' }} />
          </div>
          <div className="relative mt-3 h-6">
            {STOPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpTo(s.id === 'mm' ? 0 : s.a + 0.02)}
                className={cx('slate absolute top-0 min-h-6 -translate-x-[2px] transition-colors hover:text-accent max-[899px]:!left-0', i === stop ? 'text-paper' : 'text-faint', i !== stop && 'max-[899px]:hidden')}
                style={{ left: `${i === 0 ? 0 : s.a * 100}%` }}
              >
                <span aria-hidden className="mr-2 inline-block size-1.5 rounded-full align-middle" style={{ background: TINT[s.id], opacity: i <= stop ? 1 : 0.5 }} />
                {s.name[lang]}
                {s.country && <span className="max-[1099px]:hidden">, {s.country[lang]}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
