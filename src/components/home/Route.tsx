'use client';

/**
 * The route: a night-side globe of land drawn as dots, and one lantern travelling
 * Myanmar → Singapore → Hildesheim as you scroll (pinned). Real coordinates, great-circle arcs,
 * hand-written orthographic projection (no map library at runtime).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GLOBE_DOTS } from '@/content/globe-dots';
import { places } from '@/content/world';
import { journey as journeyEn } from '@/content/site';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { cx } from '@/lib/utils';

const R = Math.PI / 180;
type V3 = [number, number, number];
const toV = (lon: number, lat: number): V3 => [Math.cos(lat * R) * Math.cos(lon * R), Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R)];
const toLL = ([x, y, z]: V3) => [Math.atan2(y, x) / R, Math.asin(Math.max(-1, Math.min(1, z))) / R] as const;
function slerp(a: V3, b: V3, t: number): V3 {
  const d = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(d);
  if (om < 1e-6) return a;
  const s = Math.sin(om);
  const k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// progress → [place index, flight t]. Stops are long, flights short.
const STAGES = [
  { from: 0, to: 0, a: 0, b: 0.14 },
  { from: 0, to: 1, a: 0.14, b: 0.26 },
  { from: 1, to: 1, a: 0.26, b: 0.58 },
  { from: 1, to: 2, a: 0.58, b: 0.72 },
  { from: 2, to: 2, a: 0.72, b: 1.01 },
];
function stageAt(p: number) {
  const s = STAGES.find((s) => p >= s.a && p < s.b) ?? STAGES[STAGES.length - 1];
  return { ...s, k: Math.min(1, Math.max(0, (p - s.a) / (s.b - s.a))) };
}

export default function Route() {
  const { t, lang } = useLang();
  const { journey } = useContent();
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prog = useRef(0);
  const [stage, setStage] = useState(() => stageAt(0));

  // chronological items with their place: Singapore for SIM / UOW, Hildesheim for the rest
  const items = useMemo(
    () =>
      journey
        .map((j, i) => ({ ...j, place: /Wollongong|Singapore Institute/.test(journeyEn[i].org) ? 1 : 2, i }))
        .reverse(),
    [journey],
  );

  useEffect(() => {
    const cv = canvas.current, el = wrap.current;
    if (!cv || !el) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vecs = places.map((p) => toV(p.lon, p.lat));
    const N = GLOBE_DOTS.length / 2;
    const dots = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) dots.set(toV(GLOBE_DOTS[i * 2] / 10, GLOBE_DOTS[i * 2 + 1] / 10), i * 3);
    let w = 0, h = 0, dpr = 1;

    const draw = (now: number) => {
      const p = prog.current;
      const s = stageAt(p);
      // where the lantern is
      const pos = s.from === s.to ? vecs[s.from] : slerp(vecs[s.from], vecs[s.to], ease(s.k));
      // the camera trails slightly behind, and looks a little north so the route sits low on the disc
      const [lon0, lat0raw] = toLL(pos);
      const lat0 = lat0raw + 14;
      const l0 = lon0 * R, p0 = lat0 * R;
      const sl0 = Math.sin(l0), cl0 = Math.cos(l0), sp0 = Math.sin(p0), cp0 = Math.cos(p0);
      const rad = Math.min(w * 0.46, h * 0.44);
      const cx = w / 2, cy = h / 2 + rad * 0.04;
      // project a unit vector: returns [x, y, depth]
      const proj = (v: V3): V3 => {
        // rotate by -lon0 around z, then by lat0 around y
        const x1 = v[0] * cl0 + v[1] * sl0;
        const y1 = -v[0] * sl0 + v[1] * cl0;
        const z1 = v[2];
        const xr = x1 * cp0 + z1 * sp0; // depth toward viewer
        const zr = -x1 * sp0 + z1 * cp0;
        return [cx + y1 * rad, cy - zr * rad, xr];
      };
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      // atmosphere
      const atm = g.createRadialGradient(cx, cy, rad * 0.9, cx, cy, rad * 1.25);
      atm.addColorStop(0, 'rgba(120,130,255,0.14)');
      atm.addColorStop(1, 'rgba(120,130,255,0)');
      g.fillStyle = atm;
      g.beginPath();
      g.arc(cx, cy, rad * 1.25, 0, 6.283);
      g.fill();
      const body = g.createRadialGradient(cx - rad * 0.3, cy - rad * 0.4, rad * 0.1, cx, cy, rad);
      body.addColorStop(0, '#12152c');
      body.addColorStop(1, '#06070f');
      g.fillStyle = body;
      g.beginPath();
      g.arc(cx, cy, rad, 0, 6.283);
      g.fill();
      g.strokeStyle = 'rgba(201,214,255,0.18)';
      g.lineWidth = 1;
      g.stroke();
      // land
      const ds = Math.max(1, rad / 240);
      for (let i = 0; i < N; i++) {
        const q = proj([dots[i * 3], dots[i * 3 + 1], dots[i * 3 + 2]]);
        if (q[2] <= 0.02) continue;
        g.globalAlpha = 0.18 + q[2] * 0.55;
        g.fillStyle = '#c9d6ff';
        const r = ds * (0.55 + q[2] * 0.6);
        g.fillRect(q[0] - r / 2, q[1] - r / 2, r, r);
      }
      g.globalAlpha = 1;
      // the route so far (and a faint dashed promise of the rest)
      const drawArc = (a: V3, b: V3, upto: number, style: string, dash: number[]) => {
        g.strokeStyle = style;
        g.setLineDash(dash);
        g.lineWidth = 1.6;
        g.beginPath();
        let pen = false;
        const steps = 64;
        for (let i = 0; i <= steps * upto; i++) {
          const tt = i / steps;
          const v = slerp(a, b, tt);
          const lift = 1 + Math.sin(Math.PI * tt) * 0.08;
          const q = proj([v[0] * lift, v[1] * lift, v[2] * lift]);
          if (q[2] < -0.05) {
            pen = false;
            continue;
          }
          if (!pen) g.moveTo(q[0], q[1]);
          else g.lineTo(q[0], q[1]);
          pen = true;
        }
        g.stroke();
        g.setLineDash([]);
      };
      drawArc(vecs[0], vecs[1], 1, 'rgba(201,214,255,0.22)', [3, 5]);
      drawArc(vecs[1], vecs[2], 1, 'rgba(201,214,255,0.22)', [3, 5]);
      const done1 = s.from > 0 ? 1 : s.to === 1 ? ease(s.k) : 0;
      const done2 = s.from > 1 ? 1 : s.to === 2 && s.from === 1 ? ease(s.k) : 0;
      if (done1 > 0) drawArc(vecs[0], vecs[1], done1, 'rgba(255,182,92,0.9)', []);
      if (done2 > 0) drawArc(vecs[1], vecs[2], done2, 'rgba(255,182,92,0.9)', []);
      // places
      g.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      places.forEach((pl, i) => {
        const q = proj(vecs[i]);
        if (q[2] <= 0) return;
        const reached = i <= (s.from === s.to ? s.from : s.from);
        g.fillStyle = reached ? 'rgba(255,182,92,0.95)' : 'rgba(201,214,255,0.6)';
        g.beginPath();
        g.arc(q[0], q[1], 3, 0, 6.283);
        g.fill();
        const label = pl.name[lang].toUpperCase();
        const tw = g.measureText(label).width;
        // flip the label to the left of the dot when it would run off the canvas
        g.fillText(label, q[0] + 9 + tw > w - 6 ? q[0] - 9 - tw : q[0] + 9, q[1] + 4);
      });
      // the lantern, lifted during flight
      const flying = s.from !== s.to ? Math.sin(Math.PI * ease(s.k)) : 0;
      const lift = 1 + flying * 0.08;
      const lq = proj([pos[0] * lift, pos[1] * lift, pos[2] * lift]);
      const fl = reduced ? 1 : 0.85 + 0.15 * Math.sin(now / 90) * Math.sin(now / 53);
      const halo = g.createRadialGradient(lq[0], lq[1], 0, lq[0], lq[1], 46);
      halo.addColorStop(0, `rgba(255,170,90,${0.55 * fl})`);
      halo.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(lq[0], lq[1], 46, 0, 6.283);
      g.fill();
      g.fillStyle = '#ffd59a';
      g.beginPath();
      g.ellipse(lq[0], lq[1] - 4, 5, 7, 0, 0, 6.283);
      g.fill();
    };

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      draw(performance.now());
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    let raf = 0, visible = false, last = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      prog.current = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    };
    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      measure();
      if (now - last > 30) {
        last = now;
        draw(now);
        setStage((prev) => {
          const n = stageAt(prog.current);
          return n.from === prev.from && n.to === prev.to && Math.abs(n.k - prev.k) < 0.02 ? prev : n;
        });
      }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [lang]);

  const here = stage.from === stage.to ? stage.from : stage.k < 0.5 ? stage.from : stage.to;
  const flying = stage.from !== stage.to;
  const local = items.filter((it) => it.place === here);
  // within a stop, light the items one by one
  const activeIdx = stage.from === stage.to ? Math.min(local.length - 1, Math.floor(stage.k * local.length * 1.1)) : -1;
  const pl = places[here];

  return (
    <section id="journey" aria-labelledby="journey-title" className="relative scroll-mt-0">
      <div className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-36">
        <p className="font-mono text-[11px] tracking-[0.22em] text-accent uppercase">{t('Interlude · the route', 'Zwischenspiel · die Route')}</p>
        <h2 id="journey-title" className="mt-5 max-w-4xl font-serif text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.98] tracking-[-0.02em]">
          {t('One lantern, ', 'Eine Laterne, ')}
          <em className="text-accent">{t('three skies.', 'drei Himmel.')}</em>
        </h2>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
          {t(
            'Myanmar, then a diploma and a cybersecurity degree in Singapore, both with top marks. Now an MSc in Data Analytics in Lower Saxony, on a state scholarship.',
            'Myanmar, dann ein Diplom und ein Cyber-Security-Studium in Singapur, beide mit Bestnoten. Jetzt ein MSc in Data Analytics in Niedersachsen, mit einem Landesstipendium.',
          )}
        </p>
      </div>

      {/* screen readers get the whole route at once */}
      <ol className="sr-only">
        {items.map((it) => (
          <li key={it.i}>
            {places[it.place].name[lang]}, {it.when}: {it.title}
            {it.org ? `, ${it.org}` : ''}. {it.detail ?? ''} {it.highlight ?? ''}
          </li>
        ))}
      </ol>

      <div ref={wrap} aria-hidden className="relative h-[420vh]">
        <div className="sticky top-0 grid h-[100svh] grid-rows-[40%_60%] overflow-hidden md:grid-cols-[1.1fr_1fr] md:grid-rows-1">
          <div className="relative">
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
          </div>
          <div className="relative flex flex-col justify-center px-5 pb-8 md:px-10 md:pr-16">
            <AnimatePresence mode="wait">
              <motion.div
                key={here + (flying ? 'f' : '')}
                initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -24, filter: 'blur(8px)' }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
                  {flying ? t('in flight', 'im Flug') : `${t('stop', 'Station')} ${here + 1} / 3`} · {pl.lat.toFixed(2)}°N {pl.lon.toFixed(2)}°E
                </p>
                <h3 className="mt-3 font-serif text-[clamp(2.4rem,6vw,5.6rem)] leading-none">
                  {flying ? (
                    <>
                      {places[stage.from].name[lang]} <span className="text-accent">→</span> <em>{places[stage.to].name[lang]}</em>
                    </>
                  ) : (
                    <em>{pl.name[lang]}</em>
                  )}
                </h3>
                {here === 0 && !flying && (
                  <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
                    {t('Where it starts. Burmese is the first language, and Lin means “bright”.', 'Hier beginnt es. Birmanisch ist die Muttersprache, und Lin bedeutet „hell“.')}
                  </p>
                )}
                {!flying && local.length > 0 && (
                  <ol className="mt-5 space-y-3 md:mt-8 md:space-y-5">
                    {local.map((it, k) => (
                      <li key={it.i} className={cx('border-l pl-5 transition-all duration-700', k <= activeIdx ? 'border-accent opacity-100' : 'border-line opacity-35')}>
                        <p className="font-mono text-[11px] text-faint">
                          {it.when} · <span className={it.kind === 'award' ? 'text-care' : it.kind === 'research' ? 'text-violet' : 'text-accent'}>{t({ edu: 'Education', award: 'Award', research: 'Research' }[it.kind], { edu: 'Studium', award: 'Auszeichnung', research: 'Forschung' }[it.kind])}</span>
                        </p>
                        <p className="mt-1 text-[15px] leading-snug font-medium md:text-lg">{it.title}</p>
                        <p className="text-[13px] text-muted md:text-sm">
                          {it.org}
                          {it.highlight && <span className="ml-2 font-mono text-[12px] text-accent">{it.highlight}</span>}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
