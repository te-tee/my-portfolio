'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { asset } from '@/lib/utils';
import { Evidence } from './ui';
import { useUI } from './UIProvider';
import Icon from './Icon';

const HIGHLIGHTS = {
  en: [
    { k: 'Education', v: 'MSc Data Analytics (Hildesheim, ongoing) · BSc Cyber Security, Distinction, WAM 84.88' },
    { k: 'Recognition', v: 'Lower Saxony State Scholarship · 3rd place Smart City Hackathon 2026 · Dean’s Merit Award' },
    { k: 'Strengths', v: 'Explainable ML, anomaly detection, applied cryptography, shipping full products end to end' },
  ],
  de: [
    { k: 'Studium', v: 'M.Sc. Data Analytics (Hildesheim, laufend) · B.Sc. Cyber Security mit Auszeichnung, WAM 84,88' },
    { k: 'Auszeichnungen', v: 'Stipendium des Landes Niedersachsen · 3. Platz Smart City Hackathon 2026 · Dean’s Merit Award' },
    { k: 'Stärken', v: 'Erklärbares ML, Anomalieerkennung, angewandte Kryptografie, komplette Produkte von Anfang bis Ende umsetzen' },
  ],
};

const core = ['Python', 'scikit-learn', 'PyTorch', 'SHAP', 'TypeScript', 'React', 'C++', 'SQL', 'Docker'];

export default function RecruiterView({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { copyEmail } = useUI();
  const { profile, languages, featured } = useContent();
  const { t, lang } = useLang();
  const highlights = HIGHLIGHTS[lang];
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[75] overflow-y-auto bg-ink/80 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('30-second summary', '30-Sekunden-Überblick')}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto my-6 w-[calc(100%-2rem)] max-w-4xl rounded-3xl border border-line-2 bg-panel p-6 shadow-2xl md:my-12 md:p-10"
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex items-center gap-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(profile.photo)} alt={profile.name} width={84} height={84} className="h-[72px] w-[72px] rounded-full object-cover ring-1 ring-line-2 md:h-[84px] md:w-[84px]" />
                <div>
                  <h2 className="font-display text-4xl leading-none md:text-5xl">{profile.name}</h2>
                  <p className="mt-2 text-sm text-muted">
                    {profile.role} · {profile.location}
                  </p>
                </div>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} aria-label={t('Close', 'Schließen')} className="rounded-full border border-line-2 px-3 py-1.5 font-mono text-xs text-muted hover:text-paper">
                ESC
              </button>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-proof/25 bg-proof-soft px-3 py-1 text-xs text-proof">
              <span className="h-1.5 w-1.5 rounded-full bg-proof" /> {profile.availability}
            </div>

            <dl className="mt-8 grid gap-4">
              {highlights.map((h) => (
                <div key={h.k} className="grid gap-1 border-t border-line pt-4 md:grid-cols-[140px_1fr]">
                  <dt className="text-[13px] font-medium text-muted">{h.k}</dt>
                  <dd className="text-[15px] text-paper/90">{h.v}</dd>
                </div>
              ))}
              <div className="grid gap-1 border-t border-line pt-4 md:grid-cols-[140px_1fr]">
                <dt className="text-[13px] font-medium text-muted">{t('Core stack', 'Kern-Stack')}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {[...core, t('Applied cryptography', 'Angewandte Kryptografie')].map((c) => (
                    <span key={c} className="rounded-md bg-paper/5 px-2 py-0.5 text-[13px] text-paper/90">
                      {c}
                    </span>
                  ))}
                </dd>
              </div>
              <div className="grid gap-1 border-t border-line pt-4 md:grid-cols-[140px_1fr]">
                <dt className="text-[13px] font-medium text-muted">{t('Languages', 'Sprachen')}</dt>
                <dd className="text-[15px] text-paper/90">{languages.map((l) => `${l.name} (${l.level})`).join(' · ')}</dd>
              </div>
            </dl>

            <h3 className="mt-10 text-lg font-semibold">{t('Best work, one line each', 'Die besten Projekte, je eine Zeile')}</h3>
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {featured.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/work/${p.slug}/`}
                    onClick={onClose}
                    className="group flex h-full flex-col gap-1 rounded-xl border border-line bg-ink/40 p-4 transition-colors hover:border-line-2 hover:bg-paper/[0.03]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">
                        <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: p.accent }} />
                        {p.title}
                      </span>
                      {p.badge && <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink">{p.badge}</span>}
                    </div>
                    <span className="text-[13px] text-muted">{p.hook}</span>
                    {p.metrics[0] && (
                      <span className="mt-1 flex items-center gap-2 text-[13px]">
                        <span className="font-mono text-paper">{p.metrics[0].value}</span>
                        <span className="text-faint">{p.metrics[0].label}</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a href={asset(profile.cv)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-accent hover:text-on-accent">
                {t('Download CV', 'Lebenslauf (EN)')} <Icon name="external" size={14} />
              </a>
              <button type="button" onClick={copyEmail} className="rounded-full border border-line-2 px-5 py-2.5 text-sm hover:bg-paper/5">
                {t('Copy email', 'E-Mail kopieren')}
              </button>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-line-2 px-5 py-2.5 text-sm hover:bg-paper/5">
                LinkedIn <Icon name="external" size={14} />
              </a>
              <span className="ml-auto hidden md:block">
                <Evidence source={t('All facts from CV', 'Alle Angaben laut Lebenslauf')} href={profile.cv} />
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
