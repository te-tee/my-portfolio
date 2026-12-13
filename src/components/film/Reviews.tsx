'use client';

/**
 * Scene 4 · Reviews. Festival laurels for the real awards, then pull quotes where the "critic"
 * is a benchmark, a test suite or the CV, and every quote links to its source.
 */
import { motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { laurels, quotes } from '@/content/film';
import { Evidence } from '@/components/ui';
import { Heading, Scramble } from './Reveal';

function Laurel({ side }: { side: 'l' | 'r' }) {
  // a festival laurel branch: leaves in pairs along a curved stem, pointing up the stem
  const P0 = [30, 92], P1 = [2, 58], P2 = [18, 6];
  const at = (t: number) => [
    (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
    (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1],
  ];
  const tan = (t: number) => [2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1])];
  const r = (n: number) => Math.round(n * 100) / 100;
  const leaves: React.ReactElement[] = [];
  for (let i = 0; i < 8; i++) {
    const t = 0.1 + i * 0.115;
    const [x, y] = at(t);
    const [dx, dy] = tan(t);
    const ang = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = up
    const sc = 1 - i * 0.05;
    for (const s of [-1, 1]) {
      leaves.push(
        <path key={`${i}${s}`} d="M0 0 q 3.2 -6 0 -12 q -3.2 6 0 12z" transform={`translate(${r(x)} ${r(y)}) rotate(${r(ang + s * 34)}) scale(${r(sc)})`} fill="currentColor" opacity={s < 0 ? 0.95 : 0.6} />,
      );
    }
  }
  const [tx, ty] = at(1.02);
  leaves.push(<path key="tip" d="M0 0 q 3 -6 0 -12 q -3 6 0 12z" transform={`translate(${r(tx)} ${r(ty)}) rotate(${r((Math.atan2(tan(1)[0], -tan(1)[1]) * 180) / Math.PI)}) scale(.85)`} fill="currentColor" />);
  return (
    <svg viewBox="0 0 38 96" className={`h-24 w-9 shrink-0 ${side === 'r' ? '-scale-x-100' : ''}`} aria-hidden>
      <path d={`M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`} fill="none" stroke="currentColor" strokeWidth=".9" opacity=".6" />
      {leaves}
    </svg>
  );
}

export default function Reviews() {
  const { t, lang } = useLang();
  const { projects } = useContent();

  return (
    <section id="recognition" aria-labelledby="recognition-h" className="relative border-t border-line py-[clamp(6rem,14vh,10rem)]">
      <div className="mx-auto max-w-[1600px] px-[5vw]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="slate text-faint">{t('Awards & results', 'Auszeichnungen & Ergebnisse')}</p>
            <Heading id="recognition-h" className="display mt-3 text-[clamp(2.8rem,7vw,7.5rem)]" text={t('Recognition', 'Anerkennung')} />
          </div>
          <p className="max-w-[40ch] text-muted">
            {t(
              'Awards first, then the numbers behind the work. Every figure opens its source.',
              'Erst die Auszeichnungen, dann die Zahlen hinter der Arbeit. Jede Zahl öffnet ihre Quelle.',
            )}
          </p>
        </div>

        {/* laurels */}
        <ul className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 xl:grid-cols-6">
          {laurels.map((l, i) => (
            <motion.li
              key={i}
              initial={{ y: 40, scale: 0.9, filter: 'blur(10px)' }} whileInView={{ y: 0, scale: 1, filter: 'blur(0px)' }}
              viewport={{ once: true, margin: '-10% 0px' }}
              transition={{ duration: 0.9, delay: (i % 6) * 0.07, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center gap-1 text-paper/75"
            >
              <Laurel side="l" />
              <div className="min-w-0 text-center">
                <p className="display-md text-[1.05rem] leading-tight text-paper">{l.title[lang]}</p>
                <p className="slate mt-1.5 !text-[11px] leading-snug text-faint">{l.by[lang]}</p>
                <p className="slate mt-1 !text-[11px] text-accent">{l.year}</p>
              </div>
              <Laurel side="r" />
            </motion.li>
          ))}
        </ul>

        {/* pull quotes */}
        <ul className="mt-28 grid gap-px overflow-hidden rounded-[6px] bg-line md:grid-cols-2">
          {quotes.map(({ slug, metric }, i) => {
            const p = projects.find((x) => x.slug === slug);
            const m = p?.metrics[metric];
            if (!p || !m) return null;
            return (
              <motion.li
                key={slug}
                initial={{ filter: 'blur(10px)' }} whileInView={{ filter: 'blur(0px)' }}
                viewport={{ once: true, margin: '-10% 0px' }}
                transition={{ duration: 1, delay: (i % 2) * 0.1 }}
                className="flex flex-col justify-between gap-10 bg-ink-2/75 backdrop-blur-md p-[clamp(1.5rem,3vw,3rem)]"
              >
                <Scramble className="display block text-[clamp(3.5rem,8vw,8rem)] leading-[0.85] text-paper" text={m.value} />
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[1.1rem] leading-snug text-paper">{m.label}</p>
                    <p className="slate mt-2 text-faint">— {p.title}</p>
                  </div>
                  <Evidence source={m.source} href={m.href} />
                </div>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
