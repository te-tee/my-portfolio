'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from 'motion/react';
import LossLandscape, { type DescentStats } from './LossLandscape';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { useMounted } from '@/lib/hooks';
import { useIntroReady } from '@/lib/intro';
import { toggleMusic, useMusic } from '@/lib/sound';
import { Bars } from '@/components/SoundDock';
import { Button, SwapIcon } from '@/components/ui';
import Icon from '@/components/Icon';
import { useUI } from '@/components/UIProvider';
import WavyBorder from '@/components/descent/WavyBorder';

// three.js is code-split: the page paints first, the terrain streams in behind the name
const LossLandscape3D = dynamic(() => import('./LossLandscape3D'), { ssr: false });

const ease = [0.16, 1, 0.3, 1] as const;
/** Fade up out of a soft blur, `d` seconds after the curtain lifts. */
const rise = (d: number, go: boolean, y = 24) => ({
  initial: { opacity: 0, y, filter: 'blur(8px)' },
  animate: go ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined,
  transition: { duration: 1.4, delay: d, ease },
});

/**
 * The name lands letter by letter: each one rises out of a blur while its weight sweeps from
 * hairline to heavy (continuing the boot intro's sweep). Pure CSS keyframes, see globals.css.
 */
function NameLine({ text, delay, go }: { text: string; delay: number; go: boolean }) {
  return (
    <span aria-hidden className="hero-line block whitespace-nowrap" data-go={go || undefined}>
      {[...text].map((ch, i) => (
        <span key={i} className="hero-letter inline-block" style={{ animationDelay: `${delay + i * 0.055}s` }}>
          {ch === ' ' ? '\u00a0' : ch}
        </span>
      ))}
    </span>
  );
}

const words: Variants = {
  hidden: { opacity: 0, y: '0.5em', filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 1.1, ease } },
};

/** Tagline words arrive one after another. Keyed by index, so a language switch swaps text without replaying. */
function Words({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(' ').filter(Boolean).map((wd, i) => (
        <motion.span key={i} variants={words} className={`inline-block ${className ?? ''}`}>
          {wd}&nbsp;
        </motion.span>
      ))}
    </>
  );
}

/**
 * Pinned hero over a live loss landscape. The name is set large and still; the landscape is
 * the moving part: learners roll downhill, the cursor digs a valley they chase.
 */
export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  // no scroll-linked styles until mounted (hydration-safe), and none at all under reduced motion
  const mounted = useMounted();
  const reduce = useReducedMotion() || !mounted;
  const { openRecruiter } = useUI();
  const { profile } = useContent();
  const { t, lang } = useLang();
  const music = useMusic();
  const go = useIntroReady();
  const [no3d, setNo3d] = useState(false);
  const [stats, setStats] = useState<DescentStats>({ step: 0, loss: 1, learners: 1 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 0.6], [0, -90]);
  const fade = useTransform(scrollYProgress, [0.1, 0.5], [1, 0]);
  const exit = reduce ? undefined : { y, opacity: fade };

  return (
    <section ref={ref} id="top" className="relative h-[160svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={go ? { opacity: 1 } : undefined} transition={{ duration: 1.2 }}>
          {no3d ? (
            <LossLandscape progress={scrollYProgress} onStats={setStats} />
          ) : (
            <LossLandscape3D progress={scrollYProgress} onStats={setStats} start={go} onFail={() => setNo3d(true)} />
          )}
        </motion.div>
        {/* paper wash so the type always sits on calm ground */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--ink)_0%,color-mix(in_oklab,var(--ink)_85%,transparent)_34%,transparent_62%)] max-md:bg-[linear-gradient(180deg,var(--ink)_0%,color-mix(in_oklab,var(--ink)_70%,transparent)_38%,transparent_70%)]" />

        <motion.div style={exit} className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-center px-5 pt-16 md:px-10">
          <motion.div {...rise(0.2, go)} className="mb-6 flex items-center gap-3 text-[13px] font-medium text-muted">
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-ink">PORTFOLIO</span>
            {profile.role}
          </motion.div>

          <h1 className="font-display text-[clamp(4.6rem,13.5vw,13rem)] leading-[0.84] font-[780] tracking-[-0.045em] [font-stretch:118%]" aria-label={profile.name}>
            <NameLine text="Phyo" delay={0.35} go={go} />
            <NameLine text="Wai Lin." delay={0.6} go={go} />
          </h1>

          <motion.p
            initial="hidden"
            animate={go ? 'show' : 'hidden'}
            transition={{ staggerChildren: 0.06, delayChildren: 1.25 }}
            className="mt-8 max-w-[30ch] text-[clamp(1.15rem,1.7vw,1.5rem)] leading-snug font-medium text-pretty"
          >
            <Words text={t('I build machine learning and security systems that', 'Ich entwickle Machine-Learning- und Security-Systeme, die')} />
            <Words className="text-accent" text={t('show their evidence.', 'ihre Belege zeigen.')} />
          </motion.p>
          <motion.div {...rise(1.75, go)} className="mt-8 flex flex-wrap items-center gap-2.5">
            <Button href="/#work" variant="primary">
              {t('See the work', 'Zu den Projekten')} <SwapIcon name="arrowDown" size={15} dir="down" />
            </Button>
            <Button onClick={openRecruiter}>
              <Icon name="bolt" size={15} className="flicker text-accent" /> {t('30-second version', '30-Sekunden-Version')}
            </Button>
          </motion.div>
        </motion.div>

        {/* lab-notebook readout of the live descent. Outer layer: scroll fade. Inner layer: entrance
            (kept separate because the scroll-linked opacity would otherwise override the entrance fade). */}
        <motion.aside
          style={reduce ? undefined : { opacity: fade }}
          aria-label={t('Live gradient descent', 'Gradientenabstieg live')}
          className="absolute right-5 bottom-20 z-10 hidden w-[260px] md:right-10 md:block [@media(max-height:720px)]:!hidden"
        >
          <motion.div
            initial={{ opacity: 0, x: 70, scale: 0.96, filter: 'blur(14px)' }}
            animate={go ? { opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' } : undefined}
            transition={{ duration: 2, delay: 1.5, ease }}
            className="relative rounded-2xl border border-transparent bg-panel/80 p-4 backdrop-blur-md"
          >
            <WavyBorder seed={9} accent={false} />
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span className="flex items-center gap-2">
                <span className="pulse-dot relative h-1.5 w-1.5 rounded-full bg-accent text-accent" />
                {t('Gradient descent, live', 'Gradientenabstieg, live')}
              </span>
              <span className="font-mono text-[11px] font-normal text-muted">lr 0.08</span>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div>
                <dt className="text-faint">{t('step', 'Schritt')}</dt>
                <dd className="text-[15px] text-paper tabular-nums">{stats.step.toLocaleString(lang)}</dd>
              </div>
              <div>
                <dt className="text-faint">{t('loss', 'Loss')}</dt>
                <dd className="text-[15px] text-paper tabular-nums">{lang === 'de' ? stats.loss.toFixed(3).replace('.', ',') : stats.loss.toFixed(3)}</dd>
              </div>
              <div>
                <dt className="text-faint">{t('learners', 'Lerner')}</dt>
                <dd className="text-[15px] text-paper tabular-nums">{stats.learners}</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-line pt-3 text-[12px] leading-snug text-muted">{t('Move your cursor to dig a valley. Click anywhere to drop another learner.', 'Bewegen Sie den Cursor, um ein Tal zu graben. Ein Klick setzt einen weiteren Lerner ab.')}</p>
          </motion.div>
        </motion.aside>

        <motion.div style={reduce ? undefined : { opacity: fade }} className="absolute inset-x-0 bottom-0 z-10">
          <motion.div {...rise(2.6, go, 12)} className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 pb-6 text-[13px] text-muted md:px-10">
            <span className="flex items-center gap-2.5">
              <span className="pulse-dot relative h-2 w-2 shrink-0 rounded-full bg-proof text-proof" />
              <span className="hidden sm:inline">{profile.availability}</span>
              <span className="sm:hidden">{t('Open to roles', 'Offen für Stellen')}</span>
            </span>
            <span className="flex items-center gap-5">
              <button
                type="button"
                onClick={toggleMusic}
                aria-pressed={music}
                className={`group flex items-center gap-2 transition-colors hover:text-paper ${music ? 'text-accent' : ''}`}
              >
                {music ? <Bars /> : <span aria-hidden className="text-[15px] leading-none transition-transform duration-500 group-hover:-rotate-12">♪</span>}
                {music ? t('Sound on', 'Musik an') : t('Sound', 'Musik')}
              </button>
              <a href="#manifesto" className="group flex items-center gap-2 transition-colors hover:text-paper">
                {t('Scroll', 'Scrollen')} <SwapIcon name="arrowDown" size={14} dir="down" />
              </a>
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
