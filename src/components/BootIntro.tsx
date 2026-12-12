'use client';

/**
 * First visit of a session: the name sweeps from hairline to heavy (Mona Sans axes),
 * then the curtain lifts. ~1.3 s, skippable with any key or click, skipped under reduced motion.
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { markIntroReady } from '@/lib/intro';

export default function BootIntro() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem('booted') === '1';
    } catch {}
    if (seen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      markIntroReady();
      return;
    }
    // Mark as seen only once the intro ends, so StrictMode's double effect run can't strand the curtain.
    const finish = () => {
      try {
        sessionStorage.setItem('booted', '1');
      } catch {}
      setShow(false);
      // start the hero while the curtain is still lifting, so the two motions overlap
      setTimeout(markIntroReady, 250);
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(true);
    const done = setTimeout(finish, 1300);
    const skip = finish;
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    return () => {
      clearTimeout(done);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden
          className="fixed inset-0 z-[100] grid place-items-center bg-ink"
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="boot-name font-display text-[clamp(3rem,11vw,9rem)] leading-none whitespace-nowrap">Phyo Wai Lin</div>
          <style>{`
            .boot-name { animation: boot-sweep 1.1s cubic-bezier(0.65,0,0.35,1) both; }
            @keyframes boot-sweep {
              from { font-variation-settings: 'wght' 120, 'wdth' 75; opacity: 0; letter-spacing: 0.04em; }
              30%  { opacity: 1; }
              to   { font-variation-settings: 'wght' 860, 'wdth' 118; opacity: 1; letter-spacing: -0.03em; }
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
