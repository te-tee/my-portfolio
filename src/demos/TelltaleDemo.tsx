'use client';

/**
 * Mini Telltale. A simulated bike with three redundant speed sources and brake pressure.
 * - Sensor fault: one speed channel disagrees with the median of the others (robust z > 4).
 * - Physical shift: all speed sources agree, but deceleration per bar of brake pressure drops,
 *   tracked with a one-sided CUSUM on the estimated brake gain.
 * Same two ideas as the real engine, at toy scale.
 */
import { useRef, useState } from 'react';
import DemoFrame, { DemoButton } from './DemoFrame';
import { useCanvasSize, useFrame, useInView, usePrefersReducedMotion } from '@/lib/hooks';
import { mulberry32 } from '@/lib/utils';
import Icon from '@/components/Icon';
import { alpha, palette } from '@/lib/theme';
import { useLang } from '@/lib/i18n';

const HZ = 60;
const WINDOW = HZ * 7;
const SIGMA = 0.75; // km/h noise of a healthy speed sensor
// GPS lags ~0.2 s, so it gets a wider tolerance than the wheel sensors
const TOL = [1, 1, 2.4];
const CH = { en: ['front wheel', 'rear wheel', 'GPS'], de: ['Vorderrad', 'Hinterrad', 'GPS'] } as const;
const channelColors = () => {
  const p = palette();
  return [p.paper, p.accent, p.violet];
};

type Verdict =
  | { kind: 'ok' }
  | { kind: 'sensor'; ch: number; z: number }
  | { kind: 'physical'; gain: number };

type Sample = { v: number[]; p: number; exp: number; flag: 0 | 1 | 2 };
// Log entries are data, formatted at render time, so they follow a language switch.
type LogEntry = { t: number; kind: 'sensor'; ch: number; z: number } | { t: number; kind: 'physical'; gain: number };

export default function TelltaleDemo({ compact = false }: { compact?: boolean }) {
  const [wrapRef, inView] = useInView<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);

  const [verdict, setVerdict] = useState<Verdict>({ kind: 'ok' });
  const { t: tr, lang } = useLang();
  const de = lang === 'de';
  const [log, setLog] = useState<LogEntry[]>([]);
  const [gainUI, setGainUI] = useState(1);
  const [fade, setFade] = useState(false);

  const sim = useRef({
    t: 0,
    acc: 0,
    v: 0,
    phase: 'accel' as 'accel' | 'cruise' | 'brake' | 'roll',
    phaseT: 0,
    gain: 1,
    targetGain: 1,
    dropout: 0, // seconds remaining
    frozen: 0,
    frozenVal: 0,
    buf: [] as Sample[],
    hist: [] as number[], // consensus speed history for derivative
    gEst: 1,
    cusum: 0,
    sensorRun: 0,
    sensorCh: -1,
    sensorZ: 0,
    clearRun: 0,
    lastVerdict: 'ok',
    rand: mulberry32(7),
    uiTick: 0,
  });

  const gauss = () => {
    const r = sim.current.rand;
    return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
  };

  const pushLog = (e: LogEntry) => setLog((l) => [e, ...l].slice(0, 3));
  const dec = (v: number, d: number) => (de ? v.toFixed(d).replace('.', ',') : v.toFixed(d));
  const fmtLog = (e: LogEntry) => {
    const head = `t=${dec(e.t, 1)}s  `;
    if (e.kind === 'sensor')
      return head + (de ? `SENSORFEHLER · ${CH.de[e.ch]} weicht von 2/2 Referenzen ab (z=${dec(e.z, 1)})` : `SENSOR FAULT · ${CH.en[e.ch]} disagrees with 2/2 references (z=${dec(e.z, 1)})`);
    const pct = (e.gain * 100 - 100).toFixed(0);
    return head + (de ? `PHYSIKALISCHE ÄNDERUNG · Bremswirkung ${pct} % · alle Sensoren stimmen überein` : `PHYSICAL SHIFT · brake gain ${pct}% · all sensors agree`);
  };

  const step = () => {
    const s = sim.current;
    const dt = 1 / HZ;
    s.t += dt;
    s.phaseT += dt;
    s.gain += (s.targetGain - s.gain) * 0.004;

    // Riding script: accelerate → cruise → brake → roll, forever.
    let p = 0;
    if (s.phase === 'accel') {
      s.v += 16 * dt;
      if (s.v >= 58) {
        s.phase = 'cruise';
        s.phaseT = 0;
      }
    } else if (s.phase === 'cruise') {
      if (s.phaseT > 1.0) {
        s.phase = 'brake';
        s.phaseT = 0;
      }
    } else if (s.phase === 'brake') {
      p = Math.min(40, s.phaseT * 160);
      s.v = Math.max(0, s.v - s.gain * p * 0.6 * dt);
      if (s.v <= 14 || s.phaseT > 3.2) {
        s.phase = 'roll';
        s.phaseT = 0;
      }
    } else if (s.phaseT > 0.6) {
        s.phase = 'accel';
        s.phaseT = 0;
      }

    // Sensors
    const gpsLag = s.hist.length > 12 ? s.hist[s.hist.length - 12] : s.v;
    const v = [s.v + gauss() * SIGMA, s.v + gauss() * SIGMA, gpsLag + gauss() * SIGMA * 1.3];
    if (s.dropout > 0) {
      v[0] = Math.max(0, gauss() * 0.4);
      s.dropout -= dt;
    }
    if (s.frozen > 0) {
      v[1] = s.frozenVal;
      s.frozen -= dt;
    }

    // Cross-check: each channel vs the median of the other two (here: their mean).
    let worst = -1;
    let worstZ = 0;
    for (let c = 0; c < 3; c++) {
      const others = v.filter((_, k) => k !== c);
      const ref = (others[0] + others[1]) / 2;
      const z = Math.abs(v[c] - ref) / (SIGMA * 2.2 * TOL[c]);
      if (z > worstZ) {
        worstZ = z;
        worst = c;
      }
    }
    // the odd one out must disagree with BOTH others, who agree with each other
    const others = v.filter((_, k) => k !== worst);
    const othersAgree = Math.abs(others[0] - others[1]) / (SIGMA * 2.2 * 2.4) < 3;
    s.sensorRun = worstZ > 4 && othersAgree ? s.sensorRun + 1 : 0;

    // Consensus speed (median of 3) and brake-gain estimate during firm braking.
    const sorted = [...v].sort((a, b) => a - b);
    const cons = sorted[1];
    s.hist.push(cons);
    if (s.hist.length > 40) s.hist.shift();
    // only once pressure has been flat for the whole derivative window, so the ramp can't bias it
    if (s.phase === 'brake' && s.phaseT > 0.5 && cons > 16 && s.hist.length > 20) {
      const dv = (s.hist[s.hist.length - 16] - cons) / (15 * dt); // km/h per s
      const g = dv / (p * 0.6);
      s.gEst += (g - s.gEst) * 0.06;
      s.cusum = Math.max(0, s.cusum + (1 - s.gEst) - 0.12);
    } else if (p === 0) {
      s.cusum *= 0.9995;
    }

    // Hysteresis: raise after 8 bad samples, clear only after 20 samples back inside 2.5σ.
    if (s.sensorCh < 0 && s.sensorRun > 8) {
      s.sensorCh = worst;
      s.sensorZ = worstZ;
      s.clearRun = 0;
    } else if (s.sensorCh >= 0) {
      const o = v.filter((_, k) => k !== s.sensorCh);
      const z = Math.abs(v[s.sensorCh] - (o[0] + o[1]) / 2) / (SIGMA * 2.2 * TOL[s.sensorCh]);
      s.sensorZ = Math.max(s.sensorZ, z);
      s.clearRun = z < 2.5 ? s.clearRun + 1 : 0;
      if (s.clearRun > 20) s.sensorCh = -1;
    }

    let flag: 0 | 1 | 2 = 0;
    let next: Verdict = { kind: 'ok' };
    if (s.sensorCh >= 0) {
      flag = 1;
      next = { kind: 'sensor', ch: s.sensorCh, z: s.sensorZ };
    } else if (s.cusum > 5) {
      flag = 2;
      next = { kind: 'physical', gain: s.gEst };
    }
    if (next.kind !== s.lastVerdict) {
      if (next.kind === 'sensor') pushLog({ t: s.t, kind: 'sensor', ch: next.ch, z: next.z });
      if (next.kind === 'physical') pushLog({ t: s.t, kind: 'physical', gain: next.gain });
      s.lastVerdict = next.kind;
    }
    s.buf.push({ v, p, exp: cons, flag });
    if (s.buf.length > WINDOW) s.buf.shift();

    s.uiTick++;
    if (s.uiTick % 6 === 0) {
      setVerdict(next);
      setGainUI(s.gEst);
    }
  };

  const draw = () => {
    const c = canvasRef.current;
    if (!c || !size.w) return;
    const ctx = c.getContext('2d')!;
    const { w, h, dpr } = size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pal = palette();
    const COLORS = channelColors();
    const buf = sim.current.buf;
    const padL = 34, padR = 10, padT = 12;
    const plotH = h * 0.7;
    const pBase = h - 10;
    const xOf = (i: number) => padL + (i / (WINDOW - 1)) * (w - padL - padR);
    const yOf = (v: number) => padT + plotH - (v / 70) * plotH;

    // grid
    ctx.strokeStyle = alpha(pal.paper, 0.05);
    ctx.lineWidth = 1;
    ctx.font = `10px ${pal.mono}`;
    ctx.fillStyle = alpha(pal.paper, 0.3);
    for (const g of [0, 20, 40, 60]) {
      ctx.beginPath();
      ctx.moveTo(padL, yOf(g));
      ctx.lineTo(w - padR, yOf(g));
      ctx.stroke();
      ctx.fillText(String(g), 6, yOf(g) + 3);
    }
    ctx.fillText('km/h', 4, padT - 2);

    // flagged windows: contiguous runs of the same flag
    for (let i = 0; i < buf.length; ) {
      const f = buf[i].flag;
      if (!f) {
        i++;
        continue;
      }
      let j = i;
      while (j < buf.length && buf[j].flag === f) j++;
      const col = f === 1 ? pal.block : pal.proof;
      const x0 = xOf(i), x1 = xOf(j - 1);
      ctx.fillStyle = alpha(col, 0.1);
      ctx.fillRect(x0, padT, x1 - x0, plotH);
      ctx.strokeStyle = alpha(col, 0.9);
      ctx.strokeRect(x0 + 0.5, padT + 0.5, x1 - x0, plotH);
      ctx.fillStyle = col;
      ctx.fillText(f === 1 ? 'SENSOR' : de ? 'PHYSIK' : 'PHYSICAL', x0 + 4, padT + 12);
      i = j;
    }

    // expected band (consensus ± 3σ)
    if (buf.length > 1) {
      ctx.beginPath();
      buf.forEach((s, i) => (i ? ctx.lineTo(xOf(i), yOf(s.exp + 3 * SIGMA)) : ctx.moveTo(xOf(i), yOf(s.exp + 3 * SIGMA))));
      for (let i = buf.length - 1; i >= 0; i--) ctx.lineTo(xOf(i), yOf(buf[i].exp - 3 * SIGMA));
      ctx.closePath();
      ctx.fillStyle = alpha(pal.paper, 0.05);
      ctx.fill();
    }

    // brake pressure
    ctx.beginPath();
    ctx.moveTo(xOf(0), pBase);
    buf.forEach((s, i) => ctx.lineTo(xOf(i), pBase - (s.p / 40) * (h * 0.16)));
    ctx.lineTo(xOf(Math.max(0, buf.length - 1)), pBase);
    ctx.closePath();
    ctx.fillStyle = alpha(pal.care, 0.18);
    ctx.fill();
    ctx.fillStyle = alpha(pal.care, 0.6);
    ctx.fillText(de ? 'Bremsdruck (bar)' : 'brake bar', 4, pBase - 2);

    // channels
    for (let c2 = 2; c2 >= 0; c2--) {
      ctx.beginPath();
      buf.forEach((s, i) => (i ? ctx.lineTo(xOf(i), yOf(s.v[c2])) : ctx.moveTo(xOf(i), yOf(s.v[c2]))));
      ctx.strokeStyle = COLORS[c2];
      ctx.globalAlpha = c2 === 0 ? 0.95 : 0.75;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  };

  // Under reduced motion nothing auto-plays; the visitor starts it.
  const [started, setStarted] = useState(false);
  const running = inView && (!reduced || started);

  useFrame((dt) => {
    const s = sim.current;
    s.acc += dt;
    while (s.acc >= 1 / HZ) {
      step();
      s.acc -= 1 / HZ;
    }
    draw();
  }, running);

  const inject = (k: 'dropout' | 'freeze' | 'fade' | 'reset') => {
    setStarted(true);
    const s = sim.current;
    if (k === 'dropout') s.dropout = 1.8;
    if (k === 'freeze') {
        s.frozen = 3.5;
        s.frozenVal = s.v;
      }
    if (k === 'fade') {
      s.targetGain = 0.5;
      setFade(true);
    }
    if (k === 'reset') {
      s.targetGain = 1;
      s.gain = 1;
      s.gEst = 1;
      s.cusum = 0;
      s.dropout = 0;
      s.frozen = 0;
      s.sensorCh = -1;
      setFade(false);
      setLog([]);
    }
  };

  const status =
    verdict.kind === 'ok'
      ? tr('nominal · sensors agree', 'normal · Sensoren stimmen überein')
      : verdict.kind === 'sensor'
        ? `${tr('sensor fault', 'Sensorfehler')} · ${CH[lang][verdict.ch]}`
        : tr('physical shift · brake fade', 'physikalische Änderung · Bremsfading');
  const tone = verdict.kind === 'ok' ? 'ok' : verdict.kind === 'sensor' ? 'bad' : 'care';

  return (
    <div ref={wrapRef}>
      <DemoFrame
        title={tr('Telltale mini · 3 speed sources + brakes', 'Telltale-Mini · 3 Geschwindigkeitsquellen + Bremse')}
        status={status}
        statusTone={tone}
        footer={tr(
          'Toy simulation of the real engine’s two ideas: cross-check redundant channels (robust z) and CUSUM on brake gain. Not the benchmark model.',
          'Vereinfachte Simulation der zwei Kernideen der echten Engine: Abgleich redundanter Kanäle (robuster z-Score) und CUSUM auf die Bremswirkung. Nicht das Benchmark-Modell.',
        )}
      >
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="relative">
            <canvas ref={canvasRef} className={`block w-full ${compact ? 'h-[240px]' : 'h-[300px] lg:h-[380px]'}`} aria-label={tr('Live speed traces from three sensors and brake pressure', 'Live-Geschwindigkeitsverläufe von drei Sensoren und Bremsdruck')} role="img" />
            {reduced && !started && (
              <button type="button" onClick={() => setStarted(true)} className="absolute inset-0 flex items-center justify-center gap-2 bg-ink-2/80 text-sm text-paper">
                <Icon name="play" size={14} /> {tr('Start simulation', 'Simulation starten')}
              </button>
            )}
            <div className="pointer-events-none absolute top-2 right-3 flex gap-3 font-mono text-[10px]">
              {CH[lang].map((c, i) => (
                <span key={c} className="flex items-center gap-1.5 text-muted">
                  <span className="h-0.5 w-3 rounded-full" style={{ background: ['var(--paper)', 'var(--accent)', 'var(--violet)'][i] }} />
                  {c}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-line p-4 md:border-t-0 md:border-l">
            <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{tr('Break something', 'Etwas kaputt machen')}</div>
            <div className="flex flex-wrap gap-2">
              <DemoButton tone="signal" onClick={() => inject('dropout')}>{tr('Front wheel dropout', 'Ausfall Vorderradsensor')}</DemoButton>
              <DemoButton tone="signal" onClick={() => inject('freeze')}>{tr('Freeze rear sensor', 'Hinterradsensor einfrieren')}</DemoButton>
              <DemoButton tone="care" active={fade} onClick={() => inject('fade')}>{tr('Brake fade', 'Bremsfading')}</DemoButton>
              <DemoButton onClick={() => inject('reset')}>{tr('Reset', 'Zurücksetzen')}</DemoButton>
            </div>
            <div className="mt-1">
              <div className="flex justify-between font-mono text-[10px] text-faint">
                <span>{tr('brake gain (est.)', 'Bremswirkung (geschätzt)')}</span>
                <span className={gainUI < 0.8 ? 'text-care' : 'text-paper'}>{dec(gainUI, 2)}×</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper/10">
                <div className="h-full rounded-full bg-care transition-[width] duration-300" style={{ width: `${Math.max(0, Math.min(1, gainUI / 1.2)) * 100}%` }} />
              </div>
            </div>
            <div className="h-[96px] space-y-1 overflow-hidden font-mono text-[10px] leading-snug [&>div]:line-clamp-2">
              {log.length === 0 ? (
                <span className="text-faint">{tr('Event log is empty. Healthy channels agree within the grey band.', 'Das Ereignisprotokoll ist leer. Intakte Kanäle stimmen innerhalb des grauen Bands überein.')}</span>
              ) : (
                log.map((e, i) => (
                  <div key={`${e.t}-${e.kind}`} className={e.kind === 'sensor' ? 'text-accent' : 'text-proof'} style={{ opacity: 1 - i * 0.3 }}>
                    {fmtLog(e)}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DemoFrame>
    </div>
  );
}
