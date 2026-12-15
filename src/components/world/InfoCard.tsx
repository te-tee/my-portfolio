'use client';

/**
 * A card about something on the Yangon street: a bowl of mohinga, a longyi, the trishaw. It slides in
 * at the side (a sheet at the bottom on a phone) and leaves the street walkable behind it.
 */
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { yangonInfo } from '@/content/yangon-info';

const ease = [0.22, 1, 0.36, 1] as const;

const paperBg = [
  'radial-gradient(120% 80% at 90% 0%, rgba(255,246,226,0.9) 0%, rgba(255,246,226,0) 60%)',
  'repeating-linear-gradient(0deg, rgba(120,96,60,0.035) 0px, rgba(120,96,60,0.035) 1px, transparent 1px, transparent 4px)',
  'linear-gradient(180deg, #f7f1e3 0%, #f1e9d6 100%)',
].join(',');

export default function InfoCard({ topic, onClose }: { topic: string | null; onClose: () => void }) {
  const { lang, t } = useLang();
  const info = topic ? yangonInfo[topic] : undefined;

  useEffect(() => {
    if (!info) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [info, onClose]);

  const text = info ? (lang === 'de' ? info.de : info.en) : null;
  return (
    <AnimatePresence>
      {info && text && (
        <motion.aside
          key={topic}
          role="dialog"
          aria-modal="false"
          aria-labelledby="world-info-title"
          initial={{ opacity: 0, x: 24, y: 0 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.45, ease }}
          className="pointer-events-auto absolute inset-x-3 bottom-3 z-20 max-h-[62vh] overflow-y-auto rounded-[3px] text-[#2d2a26] shadow-[0_18px_50px_rgba(0,0,0,0.45)] md:inset-x-auto md:top-28 md:right-6 md:bottom-auto md:max-h-[calc(100vh-14rem)] md:w-[24rem]"
          style={{ background: paperBg }}
        >
          <div className="relative px-6 pt-5 pb-6">
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close', 'Schließen')}
              className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full text-[#5b544a] hover:bg-black/5 hover:text-[#1e2a3a]"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#8a5a2b] uppercase">{text.kind}</p>
            <h2 id="world-info-title" className="mt-1 pr-8 font-serif text-[1.55rem] leading-tight text-[#1e2a3a]">
              {text.name}
            </h2>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span lang="my" className="text-[1.35rem] leading-[1.7] text-[#3a2610]" style={{ fontFamily: 'WorldMyanmar, "Myanmar Text", "Myanmar Sangam MN", sans-serif' }}>
                {info.my}
              </span>
              <span className="text-[0.8rem] text-[#6b6358] italic">“{info.say}”</span>
            </p>
            <div className="mt-3 h-px w-full bg-[#8a5a2b]/35" />
            <div className="mt-3 space-y-2.5 text-[0.88rem] leading-relaxed">
              {text.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
