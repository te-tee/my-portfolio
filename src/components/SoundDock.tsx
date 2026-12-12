'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { stopMusic, useMusic } from '@/lib/sound';
import { useLang } from '@/lib/i18n';

/** Equalizer bars; CSS-animated so they cost nothing on the main thread. */
export function Bars({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`eq flex h-3.5 items-end gap-[2.5px] ${className}`}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="eq-bar w-[2.5px] rounded-full bg-current" style={{ animationDelay: `${i * -0.27}s` }} />
      ))}
    </span>
  );
}

/**
 * Floating "now playing" control: only exists while music plays, so it never adds clutter.
 * On the home page it waits until the hero is scrolled away, because the hero has its own control.
 */
export default function SoundDock() {
  const on = useMusic();
  const { t } = useLang();
  const home = usePathname() === '/';
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const f = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  return (
    <AnimatePresence>
      {on && (!home || pastHero) && (
        <motion.button
          type="button"
          onClick={stopMusic}
          initial={{ opacity: 0, scale: 0.6, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 16 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          whileTap={{ scale: 0.88 }}
          aria-label={t('Pause music: Satie, Gymnopédie No. 1', 'Musik pausieren: Satie, Gymnopédie Nr. 1')}
          className="group fixed right-4 bottom-4 z-40 flex h-12 items-center gap-0 overflow-hidden rounded-full border border-line-2 bg-panel/90 pr-4 pl-4 text-accent shadow-[0_18px_50px_-18px_rgb(0_0_0/0.45)] backdrop-blur-xl transition-[gap,padding] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:gap-3 md:right-6 md:bottom-6"
        >
          <Bars />
          <span className="max-w-0 overflow-hidden text-xs font-medium whitespace-nowrap text-paper opacity-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:max-w-[16rem] group-hover:opacity-100 group-focus-visible:max-w-[16rem] group-focus-visible:opacity-100">
            Satie · Gymnopédie {t('No.', 'Nr.')} 1 <span className="text-faint">· {t('pause', 'pausieren')}</span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
