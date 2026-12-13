'use client';

/**
 * Contact card written as an ML "model card", hanging from a strap like a conference badge.
 * - Drag: the badge swings around the strap's anchor and settles with a damped pendulum spring.
 * - Hover: 3D tilt toward the cursor; the contour lines behind the portrait shift colour like a
 *   hologram and a glare follows the pointer.
 * - Click / Enter / Space: flips to the back (intended use, limitations, deploy = contact actions).
 * Every number on it is one the site already proves elsewhere. Built from the site's own tokens,
 * so it follows light/dark like everything else.
 */
import { useRef, useState } from 'react';
import { animate, motion, useAnimationFrame, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { profile } from '@/content/site';
import { useLang } from '@/lib/i18n';
import { useUI } from '@/components/UIProvider';
import { asset, cx } from '@/lib/utils';
import Icon from '@/components/Icon';
import WavyBorder from '@/components/descent/WavyBorder';

/* contour rings of a valley under the portrait: precomputed once */
const RINGS = Array.from({ length: 13 }, (_, k) => {
  const base = 18 + k * 13;
  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = base * (1 + 0.1 * Math.sin(3 * a + k * 0.35) + 0.06 * Math.sin(5 * a + 1.3 + k * 0.2));
    pts.push(`${(150 + Math.cos(a) * r * 1.25).toFixed(1)},${(150 + Math.sin(a) * r * 0.9).toFixed(1)}`);
  }
  return { d: `M${pts.join('L')}Z`, index: k % 4 === 3 };
});

function Row({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 last:border-0">
      <span className="text-muted">{k}</span>
      <span className="text-right">
        <span className="font-semibold text-paper tabular-nums">{v}</span>
        {note && <span className="ml-1.5 text-faint">{note}</span>}
      </span>
    </div>
  );
}

export default function ModelCard() {
  const { t, lang } = useLang();
  const { copyEmail } = useUI();
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const pivot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const holo = useRef<SVGLinearGradientElement>(null);

  // swing (pendulum around the strap anchor) + a faint idle sway
  const swing = useMotionValue(0);
  const sway = useMotionValue(0);
  const rotate = useTransform(() => swing.get() + sway.get());
  // tilt toward the cursor
  const tx = useSpring(0, { stiffness: 160, damping: 18 });
  const ty = useSpring(0, { stiffness: 160, damping: 18 });
  const glare = useMotionValue('50% 30%');
  const glareBg = useTransform(glare, (p) => `radial-gradient(420px circle at ${p}, rgb(255 255 255 / 0.16), transparent 45%)`);
  const drag = useRef<{ id: number; start: number; grab: number; moved: boolean; x: number; y: number } | null>(null);

  useAnimationFrame((time) => {
    if (reduce || drag.current) return;
    sway.set(Math.sin(time / 1900) * 0.7);
  });

  const angleAt = (x: number, y: number) => {
    const r = pivot.current!.getBoundingClientRect();
    return (Math.atan2(r.left + r.width / 2 - x, y - r.top) * 180) / Math.PI;
  };
  const tilt = (e: React.PointerEvent) => {
    const r = card.current?.getBoundingClientRect();
    if (!r || reduce) return;
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    tx.set((py - 0.5) * -14);
    ty.set((px - 0.5) * 16);
    glare.set(`${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%`);
    // hologram: the contour gradient slides and turns with the pointer
    holo.current?.setAttribute('gradientTransform', `rotate(${(px - 0.5) * 120} 0.5 0.5) translate(${(px - 0.5) * 0.6} ${(py - 0.5) * 0.4})`);
  };

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('a,button')) return; // real controls on the back keep working
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, start: swing.get(), grab: angleAt(e.clientX, e.clientY), moved: false, x: e.clientX, y: e.clientY };
    swing.stop();
  };
  const onMove = (e: React.PointerEvent) => {
    tilt(e);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
    if (!d.moved || reduce) return;
    swing.set(Math.max(-35, Math.min(35, d.start - (angleAt(e.clientX, e.clientY) - d.grab))));
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) setFlipped((f) => !f);
    animate(swing, 0, { type: 'spring', stiffness: 50, damping: 4, velocity: swing.getVelocity() });
  };
  const onLeave = () => {
    tx.set(0);
    ty.set(0);
  };

  const mono = 'font-mono text-[10px] tracking-[0.18em] uppercase';
  const face = 'relative col-start-1 row-start-1 overflow-hidden rounded-[22px] border border-transparent bg-panel shadow-[0_30px_60px_-24px_rgb(0_0_0/0.5)] [backface-visibility:hidden]';

  // data-descent-land: the page's traveller converges here, so the badge hangs from it
  return (
    <div data-descent-land className="relative mx-auto w-[300px] select-none sm:w-[330px]" style={{ perspective: 1300 }}>
      <motion.div
        ref={pivot}
        initial={reduce ? false : { y: -140, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ type: 'spring', stiffness: 60, damping: 9, mass: 1.2 }}
        style={{ rotate, transformOrigin: '50% 0%' }}
      >
        {/* strap + clip: rotate with the badge as one rigid piece */}
        <div aria-hidden className="mx-auto h-28 w-6 [mask-image:linear-gradient(180deg,transparent,black_14%)] bg-[repeating-linear-gradient(180deg,var(--accent)_0_6px,color-mix(in_oklab,var(--accent)_82%,black)_6px_7px)] shadow-[inset_2px_0_0_rgb(255_255_255/0.18),inset_-2px_0_0_rgb(0_0_0/0.15)]" />
        <div aria-hidden className="relative z-10 mx-auto -mt-1 h-5 w-14 rounded-b-md rounded-t-sm border border-line-2 bg-[linear-gradient(180deg,#d8d6d2,#8e8a84)]">
          <span className="absolute inset-x-3 top-1.5 h-1.5 rounded-full bg-ink/60" />
        </div>

        <motion.div
          ref={card}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? t('Show the front of the model card', 'Vorderseite der Model Card zeigen') : t('Flip the model card: limitations and contact', 'Model Card umdrehen: Grenzen und Kontakt')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onLeave}
          style={{ rotateX: tx, rotateY: ty, touchAction: 'pan-y' }}
          className="group -mt-3 cursor-grab rounded-[22px] outline-none active:cursor-grabbing [transform-style:preserve-3d] focus-visible:ring-2 focus-visible:ring-accent"
        >
          <motion.div className="grid [transform-style:preserve-3d]" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: 'spring', stiffness: 85, damping: 14 }}>
            {/* ---------------- front ---------------- */}
            <div inert={flipped} className={face}>
              <WavyBorder seed={3} />
              <div className={cx('flex items-center justify-between border-b border-line px-4 py-2.5 text-muted', mono)}>
                <span className="flex items-center gap-1.5">
                  <span className="pulse-dot relative h-1.5 w-1.5 rounded-full bg-proof text-proof" />
                  {t('Model card', 'Model Card')}
                </span>
                <span>v2026.12</span>
              </div>

              {/* portrait on its own loss landscape */}
              <div className="relative h-[250px] overflow-hidden bg-ink-2">
                <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 h-full w-full">
                  <defs>
                    <linearGradient ref={holo} id="mc-holo" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="var(--accent)" />
                      <stop offset="0.35" stopColor="var(--violet)" />
                      <stop offset="0.6" stopColor="var(--proof)" />
                      <stop offset="0.85" stopColor="var(--care)" />
                      <stop offset="1" stopColor="var(--accent)" />
                    </linearGradient>
                  </defs>
                  {RINGS.map((r, i) => (
                    <path key={i} d={r.d} fill="none" stroke="url(#mc-holo)" strokeWidth={r.index ? 1.3 : 0.7} opacity={r.index ? 0.85 : 0.5} />
                  ))}
                </svg>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset('/images/phyo-card.png')}
                  alt={t('Portrait of Phyo Wai Lin', 'Porträt von Phyo Wai Lin')}
                  loading="lazy"
                  draggable={false}
                  className="absolute bottom-0 left-1/2 h-[240px] w-auto max-w-none -translate-x-1/2 drop-shadow-[0_10px_18px_rgb(0_0_0/0.35)]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-panel to-transparent" />
                <span className={cx('absolute top-3 left-3 rounded-full border border-line-2 bg-panel/80 px-2 py-0.5 text-paper backdrop-blur', mono)}>
                  {t('converged', 'konvergiert')} · loss 0.000
                </span>
              </div>

              <div className="px-4 pt-1 pb-4">
                <div className="font-mono text-[11px] text-accent">te-tee/phyo-wai-lin</div>
                <div className="mt-0.5 font-display text-[1.65rem] leading-tight">Phyo Wai Lin</div>
                <div className="mt-0.5 text-[12.5px] text-muted">{t('Task: machine learning × security · data analytics', 'Aufgabe: Machine Learning × Security · Data Analytics')}</div>

                <div className={cx('mt-3 text-faint', mono)}>{t('Evaluation', 'Evaluation')}</div>
                <div className="mt-1 text-[12.5px]">
                  <Row k={t('BSc Cyber Security', 'BSc Cyber Security')} v={lang === 'de' ? '84,88' : '84.88'} note="WAM" />
                  <Row k={t('Diploma in IT', 'Diplom IT')} v={lang === 'de' ? '3,875 / 4' : '3.875 / 4'} note="CGPA" />
                  <Row k={t('Smart City Hackathon', 'Smart City Hackathon')} v={t('3rd', '3.')} note="2026" />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-accent-soft px-3 py-2 text-[12px]">
                  <span className="text-muted">{t('License', 'Lizenz')}</span>
                  <span className="font-semibold text-accent">{t('open to work', 'offen für Stellen')}</span>
                </div>
                <div className={cx('mt-3 flex justify-between text-faint', mono)}>
                  <span>Hildesheim · 52.15°N</span>
                  <span className="flex items-center gap-1">
                    {t('flip', 'umdrehen')} <span className="inline-block transition-transform duration-500 group-hover:rotate-180">↻</span>
                  </span>
                </div>
              </div>
              <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[22px] mix-blend-overlay" style={{ background: glareBg }} />
            </div>

            {/* ---------------- back ---------------- */}
            <div inert={!flipped} className={cx(face, 'flex flex-col [transform:rotateY(180deg)]')}>
              <WavyBorder seed={5.5} />
              <div className={cx('flex items-center justify-between border-b border-line px-4 py-2.5 text-muted', mono)}>
                <span>{t('Model card · page 2', 'Model Card · Seite 2')}</span>
                <span>v2026.12</span>
              </div>
              <div className="space-y-4 px-4 py-4 text-[12.5px] leading-snug">
                <section>
                  <div className={cx('text-faint', mono)}>{t('Intended use', 'Vorgesehene Nutzung')}</div>
                  <p className="mt-1.5 text-paper">{t('Working-student roles, internships and thesis projects in ML, data and security.', 'Werkstudentenstellen, Praktika und Abschlussarbeiten in ML, Daten und Security.')}</p>
                </section>
                <section>
                  <div className={cx('text-faint', mono)}>{t('Training data', 'Trainingsdaten')}</div>
                  <p className="mt-1.5 text-muted">
                    Diploma IT (SIM) → B.Comp.Sc. Cyber Security (UOW) → M.Sc. Data Analytics (Hildesheim)
                  </p>
                </section>
                <section>
                  <div className={cx('text-faint', mono)}>{t('Known limitations', 'Bekannte Grenzen')}</div>
                  <ul className="mt-1.5 space-y-1 text-muted">
                    <li>· {t('German: A2 and improving every week', 'Deutsch: A2, wird jede Woche besser')}</li>
                    <li>· {t('Will ask “what is the baseline?” in meetings', 'Fragt in Meetings: „Was ist die Baseline?“')}</li>
                    <li>· {t('Refuses to report a metric without its source', 'Nennt keine Kennzahl ohne Quelle')}</li>
                  </ul>
                </section>
                <section>
                  <div className={cx('text-faint', mono)}>{t('Deploy', 'Deployment')}</div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button type="button" onClick={copyEmail} className="col-span-2 flex items-center justify-between rounded-xl border border-line-2 px-3 py-2 text-left text-paper transition-colors hover:border-accent/60 hover:bg-accent-soft">
                      <span className="truncate font-mono text-[11.5px]">{profile.email}</span>
                      <Icon name="copy" size={14} className="shrink-0 text-muted" />
                    </button>
                    {[
                      { label: 'LinkedIn', href: profile.linkedin },
                      { label: 'GitHub', href: profile.github },
                    ].map((l) => (
                      <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="rounded-xl border border-line-2 px-3 py-2 text-center text-paper transition-colors hover:border-accent/60 hover:bg-accent-soft">
                        {l.label} ↗
                      </a>
                    ))}
                    <a href={asset(profile.cv)} target="_blank" rel="noreferrer" className="col-span-2 rounded-xl bg-paper px-3 py-2 text-center font-semibold text-ink transition-opacity hover:opacity-90">
                      {t('Download CV', 'Lebenslauf (EN)')} ↗
                    </a>
                  </div>
                </section>
              </div>
              <div className={cx('mt-auto flex justify-between border-t border-line px-4 py-3 text-faint', mono)}>
                <span>{t('Hildesheim · Europe/Berlin', 'Hildesheim · Europe/Berlin')}</span>
                <span>{t('flip back', 'zurück')} ↻</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
      <p className="mt-5 text-center font-mono text-[11px] text-faint">{t('drag the strap · click to flip', 'am Band ziehen · klicken zum Umdrehen')}</p>
    </div>
  );
}
