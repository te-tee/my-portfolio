'use client';

/**
 * Motto · "Good models explain themselves." and a learning rate you're invited to ruin.
 *
 * Break it sets lr = 10: the words diverge and fly apart, the loss climbs to NaN, errors stack up,
 * and the robot (Companion) gets dizzy. The page holds still until you press Fix it (or Esc): the
 * robot sweeps across, every letter descends back home with momentum, the loss converges and a
 * small diff shows what changed. The robot keeps its seat beside the first line.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { cx } from '@/lib/utils';

type L = { el: HTMLElement; x: number; y: number; vx: number; vy: number; r: number; vr: number; hx: number; hy: number };

const ERRORS = [
  'RuntimeError: loss is NaN at step 3',
  'Warning: model is 99.8% confident and wrong',
  'ExplainError: decision made, no reason given',
  'Warning: it worked on my GPU',
];

function Letters({ text, className }: { text: string; className?: string }) {
  return (
    <span aria-hidden className={className}>
      {text.split(' ').map((w, i, a) => (
        <span key={i} className="inline-block whitespace-nowrap">
          {[...w].map((ch, j) => (
            <span key={j} data-ch className="inline-block will-change-transform">
              {ch}
            </span>
          ))}
          {i < a.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}

export default function Motto() {
  const { t } = useLang();
  const [state, setState] = useState<'calm' | 'broken' | 'fixing' | 'fixed'>('calm');
  const [errs, setErrs] = useState(0);
  const now = useRef<'calm' | 'broken' | 'fixing' | 'fixed'>('calm');
  const go = (s: typeof now.current) => {
    now.current = s;
    setState(s);
  };
  const section = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const fixBtn = useRef<HTMLButtonElement>(null);
  const lossText = useRef<HTMLSpanElement>(null);
  const spark = useRef<SVGPolylineElement>(null);
  const letters = useRef<L[]>([]);
  const raf = useRef(0);
  const hist = useRef<number[]>([]);

  const setMood = (m: string) => {
    if (m) document.documentElement.dataset.botMood = m;
    else delete document.documentElement.dataset.botMood;
  };
  const lock = (on: boolean) => {
    const l = window.__lenis;
    if (on) {
      l?.stop();
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      l?.start();
    }
  };

  const plotLoss = (v: number) => {
    const h = hist.current;
    h.push(v);
    if (h.length > 60) h.shift();
    const pts = h.map((y, i) => `${(i / 59) * 160},${(38 - Math.min(1, Math.log10(1 + y * 9) / 4) * 36).toFixed(1)}`).join(' ');
    spark.current?.setAttribute('points', pts);
    if (lossText.current) lossText.current.textContent = !isFinite(v) || v > 9e4 ? 'NaN' : v >= 100 ? v.toExponential(1) : v.toFixed(3);
  };

  const measure = () => {
    const els = title.current ? [...title.current.querySelectorAll<HTMLElement>('[data-ch]')] : [];
    letters.current = els.map((el) => {
      el.style.transform = '';
      const r = el.getBoundingClientRect();
      return { el, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, hx: r.left + r.width / 2, hy: r.top + r.height / 2 };
    });
  };

  const run = useCallback((mode: 'diverge' | 'converge') => {
    cancelAnimationFrame(raf.current);
    const sec = section.current!.getBoundingClientRect();
    let last = performance.now(), T = 0;
    let loss = mode === 'diverge' ? 0.41 : 3e4;
    const step = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      T += dt;
      let moving = 0;
      letters.current.forEach((l, i) => {
        if (mode === 'diverge') {
          // the learning rate is too high: every step overshoots more than the last
          const grow = T < 1.6 ? 1 + dt * 1.1 : 1;
          l.vx *= grow;
          l.vy *= grow;
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          l.r += l.vr * dt;
          const ax = l.hx + l.x, ay = l.hy + l.y;
          if (ax < sec.left + 20 || ax > sec.right - 20) {
            l.vx *= -0.9;
            l.x = Math.min(sec.right - 20, Math.max(sec.left + 20, ax)) - l.hx;
          }
          if (ay < sec.top + 30 || ay > sec.bottom - 30) {
            l.vy *= -0.9;
            l.y = Math.min(sec.bottom - 30, Math.max(sec.top + 30, ay)) - l.hy;
          }
          moving++;
        } else {
          // a sensible learning rate: descend home with a little momentum, one letter after another
          if (T < i * 0.018) {
            moving++;
            return;
          }
          const k = 46, c = 7.5;
          l.vx += (-l.x * k - l.vx * c) * dt;
          l.vy += (-l.y * k - l.vy * c) * dt;
          l.vr += (-l.r * k - l.vr * c) * dt;
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          l.r += l.vr * dt;
          if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.r) > 0.3 || Math.abs(l.vx) + Math.abs(l.vy) > 2) moving++;
          else {
            l.x = l.y = l.r = l.vx = l.vy = l.vr = 0;
          }
        }
        l.el.style.transform = l.x || l.y || l.r ? `translate3d(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px,0) rotate(${l.r.toFixed(1)}deg)` : '';
      });
      loss = mode === 'diverge' ? (T > 1.7 ? Infinity : loss * (1 + dt * 6.2)) : Math.max(0.003, loss * Math.exp(-dt * 9));
      plotLoss(loss);
      if (mode === 'diverge' || moving) raf.current = requestAnimationFrame(step);
      else {
        plotLoss(0.003);
        go('fixed');
        setMood('happy');
        window.setTimeout(() => setMood(''), 1400);
      }
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  const doBreak = () => {
    if (now.current === 'broken' || now.current === 'fixing') return;
    const el = section.current!;
    const begin = () => {
      lock(true);
      measure();
      letters.current.forEach((l) => {
        const a = Math.random() * Math.PI * 2, s = 140 + Math.random() * 260;
        l.vx = Math.cos(a) * s;
        l.vy = Math.sin(a) * s;
        l.vr = (Math.random() - 0.5) * 520;
      });
      hist.current = [];
      setErrs(0);
      go('broken');
      setMood('dizzy');
      run('diverge');
      ERRORS.forEach((_, i) => window.setTimeout(() => setErrs((n) => Math.max(n, i + 1)), 350 + i * 380));
      window.setTimeout(() => fixBtn.current?.focus({ preventScroll: true }), 600);
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // frame the whole section first, then break it
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (window.__lenis && Math.abs(el.getBoundingClientRect().top) > 4) window.__lenis.scrollTo(top, { duration: reduced ? 0 : 0.7, onComplete: begin });
    else {
      window.scrollTo({ top });
      begin();
    }
  };

  const doFix = useCallback(() => {
    if (now.current !== 'broken') return;
    go('fixing');
    lock(false);
    setMood('fix');
    run('converge');
  }, [run]);

  // while broken: the page holds still; trying to scroll nudges the Fix button, Esc fixes
  useEffect(() => {
    if (state !== 'broken') return;
    // trying to scroll: the Fix button asks for attention
    const poke = () => {
      const b = fixBtn.current;
      if (b && !b.getAnimations().length)
        b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') doFix();
      else if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) && document.activeElement !== fixBtn.current) poke();
    };
    window.addEventListener('wheel', poke, { passive: true });
    window.addEventListener('touchmove', poke, { passive: true });
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('wheel', poke);
      window.removeEventListener('touchmove', poke);
      window.removeEventListener('keydown', key);
    };
  }, [state, doFix]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      lock(false);
      setMood('');
    },
    [],
  );

  const broken = state === 'broken';
  const lossState = broken ? 'diverged' : state === 'fixing' ? 'converging' : state === 'fixed' ? 'converged' : 'stable';

  return (
    <section ref={section} id="motto" aria-labelledby="motto-h" className="relative flex min-h-[100svh] flex-col overflow-hidden border-t border-line">
      {/* error stack */}
      <ul aria-live="polite" className="pointer-events-none absolute top-24 left-[5vw] z-10 space-y-2 font-mono text-[12px] md:text-[13px]">
        {ERRORS.map((e, i) => (
          <li
            key={e}
            className={cx(
              'w-fit rounded-md border-l-2 border-block bg-block/10 px-3 py-1.5 text-block backdrop-blur-sm transition-all duration-500',
              broken && i < errs ? 'translate-x-0 opacity-100' : state === 'fixing' && i < errs ? 'translate-x-0 line-through opacity-40' : '-translate-x-3 opacity-0',
            )}
            style={{ transitionDelay: state === 'fixing' ? `${i * 90}ms` : '0ms' }}
          >
            {e}
          </li>
        ))}
      </ul>

      {/* loss readout */}
      <div aria-hidden className="pointer-events-none absolute top-24 right-[5vw] z-10 hidden text-right sm:block">
        <p className="slate text-faint">
          {t('Loss', 'Verlust')} ·{' '}
          <span className={cx(broken ? 'text-block' : state === 'fixed' ? 'text-proof' : 'text-paper')}>
            {lossState === 'diverged' ? t('diverged', 'divergiert') : lossState === 'converging' ? t('converging', 'konvergiert …') : lossState === 'converged' ? t('converged', 'konvergiert') : t('stable', 'stabil')}
          </span>
        </p>
        <p className="slate mt-1 tabular-nums text-paper">
          <span ref={lossText}>0.041</span>
        </p>
        <svg viewBox="0 0 160 40" className="mt-2 ml-auto h-10 w-40 overflow-visible">
          <line x1="0" y1="39.5" x2="160" y2="39.5" stroke="var(--line-2)" />
          <polyline ref={spark} points="0,37 160,37" fill="none" stroke={broken ? 'var(--block)' : 'var(--accent)'} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="relative z-0 mx-auto flex w-full max-w-[1600px] flex-1 flex-col items-center justify-center px-[5vw] py-32 text-center">
        <p className="slate text-faint">{t('Motto', 'Motto')}</p>
        <h2 ref={title} id="motto-h" data-bot-sweep className={cx('display mt-6 text-[clamp(3rem,9.5vw,10.5rem)] leading-[0.92]', broken && 'select-none')}>
          <span className="sr-only">{t('Good models explain themselves.', 'Gute Modelle erklären sich selbst.')}</span>
          <span className="block">
            <Letters text={t('Good models', 'Gute Modelle')} />
            {/* the robot's seat */}
            <span aria-hidden data-bot-seat className="ml-[0.12em] inline-block h-[58px] w-[46px] align-baseline md:h-[79px] md:w-[62px]" />
          </span>
          <Letters text={t('explain themselves.', 'erklären sich selbst.')} className={cx('block transition-colors duration-500', broken ? 'text-block' : 'text-accent')} />
        </h2>

        <div className="mt-12 flex min-h-[7.5rem] flex-col items-center gap-4">
          {state !== 'broken' ? (
            <>
              <p className="max-w-[44ch] text-[clamp(1rem,1.2vw,1.15rem)] text-muted">
                {state === 'fixed'
                  ? t('Back to normal. Every decision comes with its reasons.', 'Wieder normal. Jede Entscheidung kommt mit ihren Gründen.')
                  : t('Turn the learning rate up and watch it diverge.', 'Dreh die Lernrate hoch und sieh zu, wie es divergiert.')}
              </p>
              <button
                type="button"
                onClick={doBreak}
                disabled={state === 'fixing'}
                className="btn slate inline-flex h-12 items-center gap-3 rounded-full border border-line-2 px-6 !text-[12px] text-paper hover:border-block hover:text-block disabled:opacity-40"
              >
                {t('Break it', 'Kaputt machen')}
                <span className="font-mono text-faint normal-case">lr = 10</span>
              </button>
            </>
          ) : null}
        </div>

        {/* what changed */}
        <div
          aria-hidden={state !== 'fixed'}
          className={cx(
            'mt-6 w-full max-w-md rounded-2xl border border-line-2 bg-ink/80 p-5 text-left font-mono text-[12.5px] leading-relaxed backdrop-blur transition-all duration-700',
            state === 'fixed' ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
          )}
        >
          <p className="text-faint">train.py</p>
          <p className="mt-2 text-block">- lr = 10</p>
          <p className="text-proof">+ lr = 3e-4</p>
          <p className="text-block">- explain = False</p>
          <p className="text-proof">+ explain = True</p>
          <p className="text-block">- return prediction</p>
          <p className="text-proof">+ return prediction, reasons</p>
        </div>
      </div>

      {/* fix */}
      <div className={cx('absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 transition-opacity duration-300', broken ? 'opacity-100' : 'pointer-events-none opacity-0')}>
        <button
          ref={fixBtn}
          type="button"
          onClick={doFix}
          tabIndex={broken ? 0 : -1}
          className="btn inline-flex h-16 items-center gap-4 rounded-full bg-paper px-9 text-[1.35rem] font-semibold text-ink shadow-[0_20px_80px_-20px_rgb(255_173_66/.6)] hover:bg-accent"
        >
          {t('Fix it', 'Reparieren')}
          <span className="font-mono text-[13px] font-normal text-ink/60">lr = 3e-4</span>
        </button>
        <p className="slate text-block">{t('The page waits until it is fixed', 'Die Seite wartet, bis es repariert ist')}</p>
      </div>
    </section>
  );
}
