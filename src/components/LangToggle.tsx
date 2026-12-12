'use client';

import { motion } from 'motion/react';
import { useLang, type Lang } from '@/lib/i18n';
import { cx } from '@/lib/utils';

const OPTIONS: { id: Lang; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'de', label: 'DE', name: 'Deutsch' },
];

/** Segmented EN | DE switch in the nav. Taller on touch screens for a comfortable tap target. */
export default function LangToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t('Language', 'Sprache')} className="relative flex h-9 items-center rounded-full border border-line-2 p-0.5 md:h-[30px]">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          lang={o.id}
          onClick={() => setLang(o.id)}
          aria-pressed={lang === o.id}
          aria-label={o.name}
          className={cx(
            'relative isolate h-full rounded-full font-mono transition-colors duration-300',
            'px-2 text-[11px]',
            lang === o.id ? 'text-ink' : 'text-muted hover:text-paper',
          )}
        >
          {lang === o.id && <motion.span layoutId="lang-pill" className="absolute inset-0 -z-10 rounded-full bg-paper" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
