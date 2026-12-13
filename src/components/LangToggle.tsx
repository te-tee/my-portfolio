'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useLang, type Lang } from '@/lib/i18n';
import { cx } from '@/lib/utils';

const OPTIONS: { id: Lang; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'de', label: 'DE', name: 'Deutsch' },
];

// Segment geometry in px: 2px inset, two 34px segments (36px tall on touch, 30px on desktop).
const INSET = 2;
const SEG = 34;
const spring = (delay: number) => ({ type: 'spring' as const, stiffness: 520, damping: 34, delay });

/**
 * Segmented EN | DE switch. The pill's two edges animate separately: the leading edge springs ahead,
 * the trailing one follows 70 ms later, so the pill stretches like jelly and snaps back.
 * The labels roll vertically when the language changes.
 */
export default function LangToggle() {
  const { lang, setLang, t } = useLang();
  const toDe = lang === 'de';
  const left = toDe ? INSET + SEG : INSET;
  const right = toDe ? INSET : INSET + SEG;

  return (
    <div role="group" aria-label={t('Language', 'Sprache')} className="relative flex h-9 items-center rounded-full border border-line-2 md:h-[30px]" style={{ padding: INSET }}>
      <motion.span
        aria-hidden
        className="absolute rounded-full bg-paper shadow-[0_2px_10px_-2px_rgb(0_0_0/0.25)]"
        style={{ top: INSET, bottom: INSET }}
        initial={false}
        animate={{ left, right }}
        transition={{ left: spring(toDe ? 0.07 : 0), right: spring(toDe ? 0 : 0.07) }}
      />
      {OPTIONS.map((o) => {
        const active = lang === o.id;
        return (
          <button
            key={o.id}
            type="button"
            lang={o.id}
            onClick={() => setLang(o.id)}
            aria-pressed={active}
            aria-label={`${o.label} · ${o.name}`}
            className={cx(
              'press relative grid h-full place-items-center overflow-hidden rounded-full font-mono text-[11px] font-medium tracking-wide',
              active ? 'text-ink' : 'text-muted hover:text-paper',
            )}
            style={{ width: SEG }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${o.id}-${active}`}
                initial={{ y: '110%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-110%', opacity: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className="block"
              >
                {o.label}
              </motion.span>
            </AnimatePresence>
          </button>
        );
      })}
    </div>
  );
}
