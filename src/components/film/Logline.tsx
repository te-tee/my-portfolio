'use client';

/**
 * Scene 2 · Logline. One sentence, timed like a subtitle track: as you scroll, each word is
 * "spoken" (lights from faint to paper), and the cue list underneath advances with timecodes.
 */
import { useRef } from 'react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { useSectionProgress, seg } from '@/lib/progress';

export default function Logline() {
  const { t } = useLang();
  const { profile: p } = useContent();
  const words = useRef<HTMLSpanElement[]>([]);
  const cues = useRef<HTMLLIElement[]>([]);

  const line = t(
    'I build machine learning and security systems that show their evidence, so the people who rely on them can check every decision.',
    'Ich baue Machine-Learning- und Sicherheitssysteme, die ihre Belege zeigen, damit jeder, der sich auf sie verlässt, jede Entscheidung prüfen kann.',
  ).split(' ');
  const key = new Set([t('evidence,', 'Belege'), t('check', 'prüfen')]);

  const cueList = [
    { tc: '00:01:12:04', en: 'MSc Data Analytics at Universität Hildesheim.', de: 'M.Sc. Data Analytics an der Universität Hildesheim.' },
    { tc: '00:01:18:16', en: 'BSc Cyber Security, graduated with Distinction.', de: 'B.Sc. Cyber Security, mit Auszeichnung abgeschlossen.' },
    { tc: '00:01:25:09', en: 'Where machine learning, security and explainability meet.', de: 'Wo Machine Learning, Sicherheit und Erklärbarkeit sich treffen.' },
  ];

  const ref = useSectionProgress<HTMLElement>((k) => {
    const n = words.current.length;
    const w = seg(k, 0.04, 0.62) * n;
    words.current.forEach((el, i) => {
      if (!el) return;
      const a = Math.min(1, Math.max(0, w - i));
      // dim words stay at ≥3:1 contrast (large text), lit words are full paper
      el.style.color = `color-mix(in oklab, ${el.dataset.key ? 'var(--accent)' : 'var(--paper)'} ${Math.round(a * 100)}%, #5d686b)`;
    });
    const c = seg(k, 0.62, 0.95) * cueList.length;
    cues.current.forEach((el, i) => {
      if (!el) return;
      const a = Math.min(1, Math.max(0, c - i));
      el.style.opacity = String(a);
      el.style.transform = `translateY(${(1 - a) * 14}px)`;
    });
  });

  return (
    <section ref={ref} id="logline" aria-labelledby="logline-h" className="relative h-[260vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-[1600px] px-[5vw]">
          <p className="slate mb-10 flex items-center gap-3 text-faint">
            <span className="rounded-[3px] border border-line-2 px-1.5 py-0.5 text-paper">CC</span>
            {t('Logline', 'Logline')}
          </p>
          <h2 id="logline-h" className="display-md max-w-[22ch] text-[clamp(2.1rem,5.4vw,5.6rem)] text-paper">
            <span className="sr-only">{line.join(' ')}</span>
            <span aria-hidden>
              {line.map((w, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    if (el) words.current[i] = el;
                  }}
                  data-key={key.has(w) ? '1' : undefined}
                  style={{ color: '#5d686b', transition: 'color 120ms linear' }}
                >
                  {w}{' '}
                </span>
              ))}
            </span>
          </h2>

          <ol className="mt-14 grid gap-4 md:grid-cols-3 md:gap-8">
            {cueList.map((c, i) => (
              <li
                key={c.tc}
                ref={(el) => {
                  if (el) cues.current[i] = el;
                }}
                className="border-t border-line-2 pt-4 opacity-0"
              >
                <p className="slate text-accent tabular-nums">{t('Cue', 'Cue')} {String(i + 1).padStart(2, '0')}</p>
                <p className="mt-2 text-[clamp(1rem,1.25vw,1.15rem)] leading-snug text-paper/90">{t(c.en, c.de)}</p>
              </li>
            ))}
          </ol>
          <p className="sr-only">{p.intro}</p>
        </div>
      </div>
    </section>
  );
}
