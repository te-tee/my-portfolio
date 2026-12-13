'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'motion/react';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { MaskText, Reveal } from '@/components/ui';
import { cx } from '@/lib/utils';
import ContourTrace from '@/components/descent/ContourTrace';
import Paint from '@/components/descent/Paint';
import WavyBorder from '@/components/descent/WavyBorder';

export default function Toolbox() {
  const [skill, setSkill] = useState<string | null>(null);
  const { skillGroups, languages, projects } = useContent();
  const { t, lang } = useLang();
  const skillLabel = skillGroups.flatMap((g) => g.skills).find((s) => s.name === skill)?.label;
  const used = new Set(skillGroups.flatMap((g) => g.skills).find((s) => s.name === skill)?.projects ?? []);

  return (
    <section id="toolbox" className="relative isolate mx-auto max-w-[1400px] px-5 pt-40 md:px-10 md:pt-56">
      <ContourTrace seed={19} at={0.8} className="top-20 -right-[6%] w-[600px] max-md:w-[420px]" />
      <MaskText key={lang} text={t('Skills, with receipts.', 'Skills, mit Belegen.')} accent={[2]} className="max-w-3xl font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" />
      <p className="mt-6 max-w-xl">
        <Paint>
          {t(
            'Point at a skill to see which projects used it. If nothing lights up, it came from coursework.',
            'Zeigen oder tippen Sie auf einen Skill, um zu sehen, in welchen Projekten er steckt. Leuchtet nichts auf, stammt er aus dem Studium.',
          )}
        </Paint>
      </p>

      <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-8">
          {skillGroups.map((g, gi) => (
            <Reveal key={g.name} delay={gi * 0.05}>
              <h3 className="font-mono text-xs tracking-[0.18em] text-faint uppercase">{g.label}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {g.skills.map((s) => (
                  <li key={s.name}>
                    <button
                      type="button"
                      onMouseEnter={() => setSkill(s.name)}
                      onMouseLeave={() => setSkill(null)}
                      onFocus={() => setSkill(s.name)}
                      onBlur={() => setSkill(null)}
                      onClick={() => setSkill((cur) => (cur === s.name ? null : s.name))}
                      className={cx(
                        'rounded-full border px-3.5 py-1.5 text-sm transition-all duration-200',
                        skill === s.name ? 'border-paper bg-paper text-ink' : 'border-line-2 text-paper/85 hover:border-paper/50',
                        s.projects?.length ? '' : 'border-dashed text-muted',
                      )}
                    >
                      {s.label}
                      {s.projects?.length ? <span className={cx('ml-1.5 font-mono text-[10px]', skill === s.name ? 'text-ink/60' : 'text-faint')}>{s.projects.length}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>

        <Reveal className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start" delay={0.1}>
          <div className="relative rounded-2xl border border-transparent bg-ink-2 p-5">
            <WavyBorder seed={7} />
            <div className="font-mono text-[10px] tracking-[0.18em] text-faint uppercase">{skill ? `${t('Used in', 'Verwendet in')} · ${skillLabel}` : t('Projects', 'Projekte')}</div>
            <ul className="mt-3 space-y-1">
              {projects.map((p) => {
                const lit = used.has(p.slug);
                return (
                  <li key={p.slug}>
                    <Link
                      href={p.featured ? `/work/${p.slug}/` : '/#work'}
                      className={cx('flex items-center justify-between rounded-lg px-2 py-2 text-sm transition-all duration-300', skill && !lit ? 'opacity-25' : 'opacity-100', lit && 'bg-paper/[0.05]')}
                    >
                      <span className="flex items-center gap-2.5">
                        <motion.span className="h-2 w-2 rounded-full" animate={{ scale: lit ? 1.6 : 1 }} style={{ background: p.accent }} />
                        {p.title}
                      </span>
                      <span className="font-mono text-[10px] text-faint">{p.when.split(' ').pop()}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 border-t border-line pt-4">
              <div className="font-mono text-[10px] tracking-[0.18em] text-faint uppercase">{t('Languages', 'Sprachen')}</div>
              <ul className="mt-2 space-y-1 text-sm">
                {languages.map((l) => (
                  <li key={l.name} className="flex justify-between">
                    <span>{l.name}</span>
                    <span className="text-muted">{l.level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
