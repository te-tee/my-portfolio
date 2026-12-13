'use client';

/**
 * Journey as a flight path: Myanmar → Singapore → Germany.
 * Desktop: the section pins and vertical scroll drives a horizontal route. The untravelled route is
 * dashed; the travelled part draws solid. Between countries it lifts into a flight arc and the
 * traveller becomes a plane. Each stop wakes up as the traveller passes it (outlined year fills,
 * dot pops, text comes out of a blur), and an odometer in the corner rolls the year and location.
 * Mobile: the same story as a vertical rail that fills as you scroll.
 * The route is measured from the real dot positions, so it always passes through them.
 */
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react';
import type { TimelineItem } from '@/content/site';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { MaskText, Reveal } from '@/components/ui';
import { cx } from '@/lib/utils';
import ContourTrace from '@/components/descent/ContourTrace';

const KIND = {
  award: { en: 'Award', de: 'Auszeichnung', color: 'var(--care)' },
  edu: { en: 'Education', de: 'Ausbildung', color: 'var(--accent)' },
  research: { en: 'Research', de: 'Forschung', color: 'var(--violet)' },
} as const;

type Place = 'mm' | 'sg' | 'de';
const PLACES: Record<Place, { en: string; de: string; code: string; coord: string }> = {
  mm: { en: 'Myanmar', de: 'Myanmar', code: 'MM', coord: '21.9°N 95.9°E' },
  sg: { en: 'Singapore', de: 'Singapur', code: 'SG', coord: '1.35°N 103.82°E' },
  de: { en: 'Germany', de: 'Deutschland', code: 'DE', coord: '52.15°N 9.95°E' },
};
const placeOf = (org: string): Place => (/Hildesheim|Hannover|Germany|Deutschland|Lower Saxony|Niedersachs/i.test(org) ? 'de' : 'sg');
const yearOf = (when: string) => (when.match(/\d{4}/g) ?? ['']).slice(-1)[0];

type Node =
  | { type: 'origin'; place: Place; dot: number }
  | { type: 'flight'; from: Place; to: Place }
  | { type: 'stop'; j: TimelineItem; place: Place; dot: number; latest: boolean }
  | { type: 'next'; place: Place; dot: number };

const ease = [0.16, 1, 0.3, 1] as const;

/* ---------- route geometry ---------- */
type Pt = { x: number; y: number; place: string };
type Lut = { xs: Float32Array; ys: Float32Array; ls: Float32Array; total: number; arcs: [number, number][] };

function buildPath(pts: Pt[]) {
  if (!pts.length) return { d: '', arcs: [] as [number, number][] };
  let d = `M ${pts[0].x} ${pts[0].y}`;
  const arcs: [number, number][] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a.place !== b.place) {
      // taxi past the big year, then a flight arc; both control points sit above the line,
      // so x stays monotonic along the path (the traveller lookup relies on that)
      const s = a.x + Math.min(220, (b.x - a.x) * 0.35);
      const h = Math.min(170, (b.x - s) * 0.4);
      d += ` L ${s} ${a.y} C ${s + (b.x - s) * 0.28} ${a.y - h * 1.35}, ${s + (b.x - s) * 0.72} ${b.y - h * 1.35}, ${b.x} ${b.y}`;
      arcs.push([s, b.x]);
    } else d += ` L ${b.x} ${b.y}`;
  }
  return { d, arcs };
}

/** x → index into the sampled route (x is monotonic along the path). */
function findX(xs: Float32Array, x: number) {
  let lo = 0, hi = xs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// nose up, 24×24 box
const PLANE_D =
  'M12 1.5c.8 0 1.4 1 1.4 2.4v5.4l8.1 4.6v2.2l-8.1-2.5v4.6l2.3 1.7v1.8L12 20.6l-3.7 1.1v-1.8l2.3-1.7v-4.6l-8.1 2.5v-2.2l8.1-4.6V3.9c0-1.4.6-2.4 1.4-2.4z';

function Plane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="currentColor" d={PLANE_D} />
    </svg>
  );
}

/** Year that rolls digit by digit when it changes. */
function Odometer({ value }: { value: string }) {
  return (
    <span className="inline-flex overflow-hidden tabular-nums">
      {value.split('').map((ch, i) => (
        <span key={i} className="relative inline-block">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={ch}
              className="inline-block"
              initial={{ y: '100%', opacity: 0, filter: 'blur(4px)' }}
              animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
              exit={{ y: '-100%', opacity: 0, filter: 'blur(4px)' }}
              transition={{ duration: 0.6, delay: i * 0.05, ease }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/* ---------- one stop on the route ---------- */
function StopBody({ j, active }: { j: TimelineItem; active: boolean }) {
  const k = KIND[j.kind];
  const { t } = useLang();
  return (
    <div className={cx('transition-[opacity,filter,translate] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]', active ? 'opacity-100 blur-0' : 'translate-y-2 opacity-35 blur-[2px]')}>
      <div className="flex items-center gap-2 text-[12.5px] text-muted">
        <span style={{ color: k.color }} className="font-semibold">
          {t(k.en, k.de)}
        </span>
        <span aria-hidden>·</span>
        <span className="tabular-nums">{j.when}</span>
      </div>
      <h3 className="mt-2 text-[1.2rem] leading-snug font-semibold text-balance">{j.title}</h3>
      <div className="mt-1 text-[14px] text-muted">{j.org}</div>
      {j.highlight && <div className="mt-3 inline-flex rounded-full bg-paper px-3 py-1 text-[12.5px] font-semibold text-ink tabular-nums">{j.highlight}</div>}
      {j.detail && <p className="mt-3 text-[14px] leading-relaxed text-muted text-pretty">{j.detail}</p>}
    </div>
  );
}

function Dot({ color, active, place, pulse }: { color: string; active: boolean; place: string; pulse?: boolean }) {
  return (
    <span data-dot data-place={place} aria-hidden className="absolute top-[6.55rem] left-0 h-[11px] w-[11px] max-lg:top-3">
      <motion.span
        className="absolute inset-0 rounded-full ring-4 ring-ink"
        style={{ background: color }}
        animate={{ scale: active ? 1 : 0.55 }}
        transition={{ type: 'spring', stiffness: 420, damping: 16 }}
      />
      {/* ring ping once when the traveller arrives */}
      <AnimatePresence>
        {active && (
          <motion.span
            key="ping"
            className="absolute inset-0 rounded-full border"
            style={{ borderColor: color }}
            initial={{ scale: 1, opacity: 0.9 }}
            animate={{ scale: 4.2, opacity: 0 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      {pulse && <span className="pulse-dot absolute inset-0 rounded-full text-accent" />}
    </span>
  );
}

function NodeView({ n, desktop, active }: { n: Node; desktop: boolean; active: boolean }) {
  const { t } = useLang();
  const yearCls = desktop ? 'text-[5.25rem]' : 'text-5xl';
  // phone: each stop rises out of a blur as it scrolls in (the desktop route does this by itself)
  const li = (w: string, children: React.ReactNode) =>
    desktop ? (
      <li className={cx('relative shrink-0 pr-10', w)}>{children}</li>
    ) : (
      <motion.li
        className="relative pb-12 pl-8"
        initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-15% 0px' }}
        transition={{ duration: 1.1, ease }}
      >
        {children}
      </motion.li>
    );

  if (n.type === 'origin') {
    const p = PLACES[n.place];
    return li(
      'w-[260px]',
      <>
        <div className={cx('font-display leading-none', yearCls, 'text-transparent [-webkit-text-stroke:1.2px_var(--paper)]')}>{p.code}</div>
        <Dot color="var(--paper)" active={active} place={n.place} />
        <div className={desktop ? 'mt-12' : 'mt-4'}>
          <div className="font-mono text-[11px] tracking-wide text-faint uppercase">{t('Where it starts', 'Hier beginnt es')}</div>
          <h3 className="mt-2 text-[1.2rem] font-semibold">{t(p.en, p.de)}</h3>
          <div className="mt-1 font-mono text-[12px] text-muted">{p.coord}</div>
        </div>
      </>,
    );
  }

  if (n.type === 'flight') {
    const a = PLACES[n.from], b = PLACES[n.to];
    const label = `${t(a.en, a.de)} → ${t(b.en, b.de)}`;
    if (!desktop)
      return (
        <li className="relative flex items-center gap-3 pb-12 pl-8 font-mono text-[12px] text-muted">
          <Plane className="h-4 w-4 rotate-180 text-accent" />
          {label}
        </li>
      );
    return (
      <li aria-label={label} className="relative w-[340px] shrink-0">
        {/* label rides just under the arc's peak */}
        <div className="absolute top-[3.4rem] left-[38%] -translate-x-1/2 text-center font-mono text-[11px] whitespace-nowrap text-muted">
          <span className="text-faint">{a.code}</span> <span className="text-accent">✈</span> <span className="text-faint">{b.code}</span>
          <div className="mt-1 text-faint">{label}</div>
        </div>
      </li>
    );
  }

  if (n.type === 'next') {
    return li(
      'w-[320px]',
      <>
        <div className={cx('font-display leading-none text-transparent [-webkit-text-stroke:1.2px_var(--accent)]', yearCls)}>{t('Next', 'Weiter')}</div>
        <Dot color="var(--accent)" active={active} place={n.place} pulse />
        <div className={desktop ? 'mt-12' : 'mt-4'}>
          <div className="font-mono text-[11px] tracking-wide text-faint uppercase">{t('Next stop', 'Nächster Halt')}</div>
          <h3 className="mt-2 text-[1.2rem] font-semibold">{t('Your team?', 'Ihr Team?')}</h3>
          <Link href="/#contact" className="group mt-3 inline-flex items-center gap-1.5 text-[14px] text-accent">
            {t('Get in touch', 'Kontakt aufnehmen')} <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
          </Link>
        </div>
      </>,
    );
  }

  const k = KIND[n.j.kind];
  return li(
    'w-[300px]',
    <>
      <div
        className={cx(
          'font-display leading-none tabular-nums transition-colors duration-700',
          yearCls,
          active ? (n.latest ? 'text-accent' : 'text-paper') : 'text-transparent [-webkit-text-stroke:1px_var(--line-2)]',
        )}
      >
        {yearOf(n.j.when)}
      </div>
      <Dot color={k.color} active={active} place={n.place} />
      <div className={desktop ? 'mt-12' : 'mt-4'}>
        <StopBody j={n.j} active={active} />
      </div>
    </>,
  );
}

/* ---------- the route layer (desktop) ---------- */
function Route({ trackRef, progress, nodes, onActive }: { trackRef: React.RefObject<HTMLOListElement | null>; progress: MotionValue<number>; nodes: Node[]; onActive: (n: number) => void }) {
  const [geo, setGeo] = useState<{ d: string; w: number; h: number; arcs: [number, number][]; xs: number[] } | null>(null);
  const travelled = useRef<SVGPathElement>(null);
  const lut = useRef<Lut | null>(null);
  const tx = useMotionValue(0), ty = useMotionValue(0), rot = useMotionValue(0), plane = useMotionValue(0), dash = useMotionValue(0), dashLen = useMotionValue(100000);
  const dot = useTransform(plane, (v) => 1 - v);
  const halo = useTransform(dot, (v) => v * 0.16);
  const planeScale = useTransform(plane, [0, 1], [0.4, 1]);
  const lastActive = useRef(-1);

  // measure dot centres → route
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const pts: Pt[] = [...el.querySelectorAll<HTMLElement>('[data-dot]')].map((d) => {
        const b = d.getBoundingClientRect();
        return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2, place: d.dataset.place ?? '' };
      });
      const { d, arcs } = buildPath(pts);
      setGeo({ d, w: el.scrollWidth, h: (pts[0]?.y ?? 0) + 20, arcs, xs: pts.map((p) => p.x) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [trackRef, nodes]);

  const update = (p: number) => {
    const L = lut.current;
    if (!L || !geo) return;
    const x0 = geo.xs[0], x1 = geo.xs[geo.xs.length - 1];
    const x = x0 + Math.min(1, Math.max(0, p)) * (x1 - x0);
    const i = findX(L.xs, x);
    const j = Math.max(0, i - 2), k = Math.min(L.xs.length - 1, i + 2);
    tx.set(L.xs[i]);
    ty.set(L.ys[i]);
    rot.set((Math.atan2(L.ys[k] - L.ys[j], L.xs[k] - L.xs[j]) * 180) / Math.PI + 90);
    const flying = L.arcs.some(([a, b]) => x > a + 14 && x < b - 14);
    plane.set(flying ? 1 : 0);
    dash.set(L.total - L.ls[i]);
    let n = 0;
    for (const dx of geo.xs) if (dx <= x + 2) n++;
    if (n !== lastActive.current) {
      lastActive.current = n;
      onActive(n);
    }
  };

  // sample the drawn path once per geometry
  useLayoutEffect(() => {
    const path = travelled.current;
    if (!path || !geo?.d) return;
    const total = path.getTotalLength();
    const N = Math.max(2, Math.ceil(total / 3));
    const xs = new Float32Array(N), ys = new Float32Array(N), ls = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const l = (i / (N - 1)) * total;
      const pt = path.getPointAtLength(l);
      xs[i] = pt.x;
      ys[i] = pt.y;
      ls[i] = l;
    }
    lut.current = { xs, ys, ls, total, arcs: geo.arcs };
    dashLen.set(total);
    update(progress.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo]);

  useMotionValueEvent(progress, 'change', update);

  if (!geo) return null;
  return (
    <svg aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" width={geo.w} height={geo.h}>
      <path d={geo.d} fill="none" stroke="var(--line-2)" strokeWidth={1.2} strokeDasharray="2 7" strokeLinecap="round" />
      <motion.path
        ref={travelled}
        d={geo.d}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={2}
        strokeLinecap="round"
        style={{ strokeDasharray: dashLen, strokeDashoffset: dash }}
      />
      <motion.g style={{ x: tx, y: ty }}>
        <motion.circle r={14} fill="var(--accent)" style={{ opacity: halo }} />
        <motion.circle r={5} fill="var(--accent)" style={{ opacity: dot }} />
        <motion.g style={{ rotate: rot, opacity: plane, scale: planeScale }}>
          <path d={PLANE_D} fill="var(--accent)" transform="translate(-12 -12)" />
        </motion.g>
      </motion.g>
    </svg>
  );
}

export default function Journey() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ desktop: false, distance: 0, vh: 0 });
  const [activeDots, setActiveDots] = useState(1);
  const { journey } = useContent();
  const { t, lang } = useLang();

  // oldest first, with the origin, a flight between countries, and an open last stop
  const nodes = useMemo<Node[]>(() => {
    const out: Node[] = [{ type: 'origin', place: 'mm', dot: 0 }];
    let place: Place = 'mm';
    let dot = 1;
    const items = [...journey].reverse();
    items.forEach((j, i) => {
      const p = placeOf(j.org);
      if (p !== place) {
        out.push({ type: 'flight', from: place, to: p });
        place = p;
      }
      out.push({ type: 'stop', j, place: p, dot: dot++, latest: i === items.length - 1 });
    });
    out.push({ type: 'next', place, dot: dot++ });
    return out;
  }, [journey]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const measure = () => setM({ desktop: mq.matches, distance: Math.max(0, el.scrollWidth - window.innerWidth), vh: window.innerHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    mq.addEventListener('change', measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -m.distance]);
  // country names drift slower than the stops: depth
  const drift = useTransform(scrollYProgress, [0, 1], [0, m.distance * 0.14]);
  // mobile rail fills as you scroll
  const { scrollYProgress: listP } = useScroll({ target: list, offset: ['start 70%', 'end 70%'] });

  // odometer: last stop the traveller has reached
  const reached = [...nodes].reverse().find((n) => 'dot' in n && n.dot < activeDots && n.type === 'stop') as Extract<Node, { type: 'stop' }> | undefined;
  const here = [...nodes].reverse().find((n) => 'dot' in n && n.dot < activeDots) as Extract<Node, { dot: number }> | undefined;
  const herePlace = PLACES[here?.place ?? 'mm'];
  const chapterStarts = nodes.flatMap((n, i) => (n.type === 'flight' ? [{ i, place: n.to }] : []));

  return (
    <section ref={section} id="journey" className="relative" style={m.desktop ? { height: m.vh + m.distance + m.vh * 0.2 } : undefined}>
      <div className={m.desktop ? 'sticky top-0 isolate flex h-[100svh] flex-col justify-center overflow-hidden pt-16' : 'relative isolate pt-32'}>
        <ContourTrace seed={11} at={0.55} className="top-10 right-[2%] w-[560px] max-md:top-16 max-md:w-[400px]" />
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-6 px-5 md:grid-cols-12 md:px-10">
          <MaskText key={lang} text={t('Myanmar → Singapore → Germany.', 'Myanmar → Singapur → Deutschland.')} accent={[4]} className="font-display text-[clamp(2.3rem,4.6vw,4.4rem)] leading-[0.98] md:col-span-8" />
          <Reveal delay={0.2} className="self-end text-muted text-pretty md:col-span-4">
            {t(
              'A diploma and a cybersecurity degree in Singapore, both with top marks. Now an MSc in Data Analytics in Lower Saxony on a state scholarship.',
              'Ein Diplom und ein Bachelor in Cyber Security in Singapur, beide mit Bestnoten. Jetzt ein Master in Data Analytics in Niedersachsen, gefördert durch ein Landesstipendium.',
            )}
          </Reveal>
        </div>

        <div ref={list} className="relative mt-16">
          {!m.desktop && <span aria-hidden className="absolute top-3 bottom-0 left-[calc(1.25rem+5px)] w-px bg-line-2" />}
          {!m.desktop && (
            <motion.span aria-hidden style={{ scaleY: listP }} className="absolute top-3 bottom-0 left-[calc(1.25rem+5px)] z-0 w-px origin-top bg-accent" />
          )}
          <motion.ol
            ref={track}
            style={m.desktop ? { x } : undefined}
            className="relative isolate flex w-full flex-col px-5 lg:w-max lg:flex-row lg:px-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))]"
          >
            {m.desktop && (
              <>
                {/* giant outlined country names behind each chapter */}
                {chapterStarts.map(({ i, place }) => (
                  <motion.span
                    key={`${place}-${i}`}
                    aria-hidden
                    style={{ x: drift, left: `calc(${nodes.slice(0, i).reduce((s, n) => s + (n.type === 'flight' ? 340 : n.type === 'origin' ? 260 : n.type === 'next' ? 320 : 300), 0)}px + 6rem)` }}
                    className="pointer-events-none absolute top-[10rem] -z-10 font-display text-[clamp(8rem,14vw,14rem)] leading-none whitespace-nowrap text-paper/[0.045] select-none"
                  >
                    {t(PLACES[place].en, PLACES[place].de)}
                  </motion.span>
                ))}
                <Route trackRef={track} progress={scrollYProgress} nodes={nodes} onActive={setActiveDots} />
              </>
            )}
            {nodes.map((n, i) => (
              <NodeView key={i} n={n} desktop={m.desktop} active={!m.desktop || ('dot' in n && n.dot < activeDots)} />
            ))}
          </motion.ol>
        </div>

        {/* odometer: where and when the traveller is */}
        {m.desktop && (
          <div aria-hidden className="pointer-events-none absolute bottom-8 left-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))] flex items-end gap-4">
            <div className="font-display text-[2.6rem] leading-none text-paper">
              <Odometer value={reached ? yearOf(reached.j.when) : '····'} />
            </div>
            <div className="pb-1 font-mono text-[11px] leading-tight text-muted">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={herePlace.code} initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }} transition={{ duration: 0.45, ease }}>
                  <div className="text-paper">{t(herePlace.en, herePlace.de)}</div>
                  <div>{herePlace.coord}</div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
