'use client';

/**
 * Scene 6 · End credits. Skills as a credits roll: role on the left, names on the right, and
 * where a skill was used, the episode numbers it appears in (they link to the episode).
 */
import { motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { season } from '@/content/film';
import { CutLink } from '@/components/system/Curtain';

const ep = (slug: string) => season.indexOf(slug as (typeof season)[number]) + 1;

function Row({ role, children }: { role: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ y: 30, filter: 'blur(10px)' }} whileInView={{ y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      className="grid gap-x-10 gap-y-3 py-10 md:grid-cols-2"
    >
      <h3 className="slate pt-1.5 text-faint md:text-right">{role}</h3>
      <div>{children}</div>
    </motion.div>
  );
}

export default function Credits() {
  const { t } = useLang();
  const { skillGroups, languages } = useContent();

  return (
    <section id="credits" aria-labelledby="credits-h" className="relative border-t border-line py-[clamp(6rem,16vh,12rem)]">
      <div className="mx-auto max-w-[1100px] px-[5vw]">
        <h2 id="credits-h" className="sr-only">{t('Credits: skills', 'Abspann: Fähigkeiten')}</h2>
        <motion.div
          initial={{ filter: 'blur(10px)' }} whileInView={{ filter: 'blur(0px)' }}
          viewport={{ once: true }}
          transition={{ duration: 1.4 }}
          className="pb-16 text-center"
        >
          <p className="slate text-faint">{t('Written, directed and engineered by', 'Geschrieben, inszeniert und entwickelt von')}</p>
          <p className="display mt-5 text-[clamp(2.6rem,6.4vw,6.6rem)]">Phyo Wai Lin</p>
        </motion.div>

        {skillGroups.map((g) => (
          <Row key={g.name} role={g.label}>
            <ul className="space-y-2">
              {g.skills.map((s) => (
                <li key={s.name} className="flex flex-wrap items-baseline gap-x-3 text-[clamp(1.1rem,1.7vw,1.45rem)] leading-snug text-paper">
                  <span>{s.label}</span>
                  {[...(s.projects ?? [])].sort((a, b) => ep(a) - ep(b)).map((slug) => (
                    <CutLink key={slug} href={`/work/${slug}`} className="slate -my-1 inline-flex min-h-6 min-w-6 items-center justify-center !text-[11px] text-faint transition-colors hover:text-accent">
                      <span className="sr-only">{s.label}, {t('episode', 'Episode')} </span>E{String(ep(slug)).padStart(2, '0')}
                    </CutLink>
                  ))}
                </li>
              ))}
            </ul>
          </Row>
        ))}

        <Row role={t('Languages', 'Sprachen')}>
          <ul className="space-y-2">
            {languages.map((l) => (
              <li key={l.name} className="flex items-baseline gap-3 text-[clamp(1.1rem,1.7vw,1.45rem)] text-paper">
                {l.name} <span className="slate !text-[11px] text-faint">{l.level}</span>
              </li>
            ))}
          </ul>
        </Row>

        <Row role={t('Locations', 'Schauplätze')}>
          <p className="text-[clamp(1.1rem,1.7vw,1.45rem)] leading-snug text-paper">
            {t('Myanmar · Singapore · Hildesheim, Germany', 'Myanmar · Singapur · Hildesheim, Deutschland')}
          </p>
        </Row>
      </div>
    </section>
  );
}
