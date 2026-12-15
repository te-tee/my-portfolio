'use client';

/**
 * The résumé on my desk, picked up and held in front of you: two cream sheets over the room, the
 * second peeking out from under the first. Click the one behind (or the arrows) to bring it forward.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { resumeHeader, resumePages, type ResumeSection } from '@/content/resume';

const ease = [0.22, 1, 0.36, 1] as const;

// laid paper: a warm cream with faint fibres and a soft light from the window side
const paperBg = [
  'radial-gradient(130% 90% at 85% 10%, rgba(255,246,226,0.9) 0%, rgba(255,246,226,0) 60%)',
  'repeating-linear-gradient(0deg, rgba(120,96,60,0.035) 0px, rgba(120,96,60,0.035) 1px, transparent 1px, transparent 4px)',
  'linear-gradient(180deg, #f7f1e3 0%, #f1e9d6 100%)',
].join(',');

function Section({ s }: { s: ResumeSection }) {
  return (
    <section className="mt-5 first:mt-0">
      <h3 className="border-b border-[#8a5a2b]/40 pb-1 font-serif text-[0.95rem] tracking-[0.08em] text-[#8a5a2b] uppercase">{s.heading}</h3>
      {s.entries?.map((e) => (
        <div key={e.title} className="mt-3 grid gap-x-4 sm:grid-cols-[8.5rem_1fr]">
          <p className="text-[0.72rem] text-[#6b6358] tabular-nums sm:pt-[0.15rem]">{e.when}</p>
          <div>
            <p className="font-serif text-[0.95rem] leading-snug text-[#1e2a3a]">{e.title}</p>
            {e.where && <p className="text-[0.75rem] leading-snug text-[#5b544a]">{e.where}</p>}
            {e.points && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[0.78rem] leading-snug text-[#2d2a26]">
                {e.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            {e.links && (
              <p className="mt-1 text-[0.74rem]">
                {e.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="mr-3 text-[#2b4a6a] underline decoration-[#2b4a6a]/40 underline-offset-2 hover:decoration-[#2b4a6a]">
                    {l.label}
                  </a>
                ))}
              </p>
            )}
          </div>
        </div>
      ))}
      {s.rows && (
        <dl className="mt-2 space-y-1.5">
          {s.rows.map((r) => (
            <div key={r.k} className="grid gap-x-4 sm:grid-cols-[8.5rem_1fr]">
              <dt className="text-[0.74rem] text-[#6b6358]">{r.k}</dt>
              <dd className="text-[0.8rem] leading-snug text-[#2d2a26]">{r.v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function Sheet({ n }: { n: number }) {
  return (
    <div className="flex min-h-full flex-col px-[clamp(1.25rem,5vw,3rem)] py-[clamp(1.25rem,4vw,2.5rem)]">
      {n === 0 ? (
        <header className="mb-5">
          <h2 className="font-serif text-[clamp(1.6rem,4vw,2.2rem)] leading-none text-[#1e2a3a]">{resumeHeader.name}</h2>
          <div className="mt-3 h-[3px] w-full bg-[#8a5a2b]" />
          <p className="mt-2 text-[0.78rem] text-[#5b544a]">
            {resumeHeader.home} ·{' '}
            <a href={`mailto:${resumeHeader.email}`} className="text-[#2b4a6a] underline decoration-[#2b4a6a]/40 underline-offset-2">
              {resumeHeader.email}
            </a>
          </p>
          <p className="mt-1 text-[0.78rem]">
            {resumeHeader.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="mr-3 text-[#2b4a6a] underline decoration-[#2b4a6a]/40 underline-offset-2">
                {l.label}
              </a>
            ))}
          </p>
        </header>
      ) : (
        <p className="mb-4 font-serif text-[0.85rem] text-[#8a7a66] italic">{resumeHeader.name} · résumé, continued</p>
      )}
      <div className="flex-1">
        {resumePages[n].map((s) => (
          <Section key={s.heading} s={s} />
        ))}
      </div>
      <p className="mt-4 text-right text-[0.7rem] text-[#9a8f80] tabular-nums">{n + 1} / 2</p>
    </div>
  );
}

export default function ResumePaper({ open, onClose, pdf }: { open: boolean; onClose: () => void; pdf: string }) {
  const { t } = useLang();
  const [top, setTop] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') setTop(1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') setTop(0);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    // braces matter: newer browsers return a promise from scrollTo, and an effect may only return a cleanup
    scrollRef.current?.scrollTo({ top: 0 });
  }, [top]);

  const under = 1 - top;
  const sheet = 'absolute inset-0 overflow-hidden rounded-[3px] shadow-[0_30px_60px_-20px_rgba(20,10,0,0.6),0_2px_6px_rgba(20,10,0,0.25)]';
  const btn = 'slate h-10 rounded-full border border-white/40 bg-black/40 px-4 text-white backdrop-blur hover:border-white';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="paper"
          role="dialog"
          aria-modal="true"
          aria-label={t('My résumé', 'Mein Lebenslauf')}
          className="absolute inset-0 z-20 grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <button type="button" aria-label={t('Put the résumé down', 'Lebenslauf hinlegen')} onClick={onClose} className="absolute inset-0 cursor-default bg-[#120a05]/55 backdrop-blur-[3px]" />

          <motion.div
            className="relative"
            // an A4 sheet, as large as the screen allows; on a short screen it stays readable and scrolls
            style={{ width: 'min(92vw, 640px, max(26rem, calc((100dvh - 7.5rem) / 1.414)))', aspectRatio: '1 / 1.414', maxHeight: 'calc(100dvh - 7.5rem)' }}
            initial={{ y: 140, rotate: -6, scale: 0.86, rotateX: 35 }}
            animate={{ y: 0, rotate: 0, scale: 1, rotateX: 0 }}
            exit={{ y: 120, rotate: -4, scale: 0.9, rotateX: 30, opacity: 0 }}
            transition={{ duration: 0.6, ease }}
          >
            {/* the sheet underneath, peeking out: click it to bring it to the top */}
            <motion.button
              type="button"
              aria-label={t(`Show page ${under + 1}`, `Seite ${under + 1} zeigen`)}
              onClick={() => setTop(under)}
              className={`${sheet} cursor-pointer text-left`}
              style={{ background: paperBg }}
              animate={{ rotate: under ? 3 : -3, x: under ? 26 : -26, y: 14 }}
              transition={{ duration: 0.45, ease }}
            >
              <div className="pointer-events-none h-full opacity-40">
                <Sheet n={under} />
              </div>
            </motion.button>

            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={top}
                className={sheet}
                style={{ background: paperBg }}
                initial={{ x: top ? 60 : -60, rotate: top ? 3 : -3, opacity: 0.6 }}
                animate={{ x: 0, rotate: 0, opacity: 1 }}
                exit={{ x: top ? -40 : 40, rotate: top ? -2 : 2, opacity: 0 }}
                transition={{ duration: 0.45, ease }}
              >
                <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain">
                  <Sheet n={top} />
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <div className="relative mt-4 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => setTop(under)} className={btn}>
              {top === 0 ? t('Page 2 →', 'Seite 2 →') : t('← Page 1', '← Seite 1')}
            </button>
            <a href={pdf} download="PhyoWaiLin_CV.pdf" className={btn + ' inline-flex items-center'}>
              {t('Download PDF', 'PDF herunterladen')}
            </a>
            <button ref={closeRef} type="button" onClick={onClose} className="slate h-10 rounded-full bg-white px-5 text-black hover:bg-white/85">
              {t('Put it down', 'Hinlegen')}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
