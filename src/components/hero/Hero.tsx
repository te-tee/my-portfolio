'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import LossLandscape, { type DescentStats } from './LossLandscape';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { useMounted } from '@/lib/hooks';
import { toggleMusic, useMusic } from '@/lib/sound';
import { Bars } from '@/components/SoundDock';
import { Button, SwapIcon } from '@/components/ui';
import Icon from '@/components/Icon';
import { useUI } from '@/components/UIProvider';

const ease = [0.16, 1, 0.3, 1] as const;
const rise = (d: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 1.1, delay: d, ease },
});

function NameLine({ text, delay, className = '' }: { text: string; delay: number; className?: string }) {
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <motion.span className={`block ${className}`} initial={{ y: '102%' }} animate={{ y: '0%' }} transition={{ duration: 1.2, delay, ease }}>
        {text}
      </motion.span>
    </span>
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
  const [stats, setStats] = useState<DescentStats>({ step: 0, loss: 1, learners: 1 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 0.6], [0, -90]);
  const fade = useTransform(scrollYProgress, [0.1, 0.5], [1, 0]);
  const exit = reduce ? undefined : { y, opacity: fade };

  return (
    <section ref={ref} id="top" className="relative h-[160svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, delay: 0.2 }}>
          <LossLandscape progress={scrollYProgress} onStats={setStats} />
        </motion.div>
        {/* paper wash so the type always sits on calm ground */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--ink)_0%,color-mix(in_oklab,var(--ink)_85%,transparent)_34%,transparent_62%)] max-md:bg-[linear-gradient(180deg,var(--ink)_0%,color-mix(in_oklab,var(--ink)_80%,transparent)_55%,transparent_85%)]" />

        <motion.div style={exit} className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-center px-5 pt-16 md:px-10">
          <motion.div {...rise(0.15)} className="mb-6 flex items-center gap-3 text-[13px] font-medium text-muted">
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-ink">PORTFOLIO</span>
            {profile.role}
          </motion.div>

          <h1 className="font-display text-[clamp(4.6rem,13.5vw,13rem)] leading-[0.84] font-[780] tracking-[-0.045em] [font-stretch:118%]" aria-label={profile.name}>
            <NameLine text="Phyo" delay={0.25} />
            <NameLine text="Wai Lin." delay={0.38} />
          </h1>

          <motion.p {...rise(0.7)} className="mt-8 max-w-[30ch] text-[clamp(1.15rem,1.7vw,1.5rem)] leading-snug font-medium text-pretty">
            {t('I build machine learning and security systems that ', 'Ich entwickle Machine-Learning- und Security-Systeme, die ')}
            <span className="text-accent">{t('show their evidence.', 'ihre Belege zeigen.')}</span>
          </motion.p>
          <motion.div {...rise(0.82)} className="mt-8 flex flex-wrap items-center gap-2.5">
            <Button href="/#work" variant="primary">
              {t('See the work', 'Zu den Projekten')} <SwapIcon name="arrowDown" size={15} dir="down" />
            </Button>
            <Button onClick={openRecruiter}>
              <Icon name="bolt" size={15} className="flicker text-accent" /> {t('30-second version', '30-Sekunden-Version')}
            </Button>
          </motion.div>
        </motion.div>

        {/* lab-notebook readout of the live descent */}
        <motion.aside
          {...rise(1.1)}
          style={reduce ? undefined : { opacity: fade }}
          aria-label={t('Live gradient descent', 'Gradientenabstieg live')}
          className="absolute right-5 bottom-20 z-10 hidden w-[260px] rounded-2xl border border-line bg-panel/80 p-4 backdrop-blur-md md:right-10 md:block [@media(max-height:720px)]:!hidden"
        >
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
        </motion.aside>

        <motion.div style={reduce ? undefined : { opacity: fade }} className="absolute inset-x-0 bottom-0 z-10">
          <motion.div {...rise(1)} className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 pb-6 text-[13px] text-muted md:px-10">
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
