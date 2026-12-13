'use client';

/**
 * Scene 5 · "Previously on". The journey as an edit timeline: V1 education, V2 projects,
 * A1 awards. Scrolling moves the playhead through time; the program monitor shows the clip under it.
 * Click a clip to jump the playhead there.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { clips, placeName, type Clip } from '@/content/film';
import { useSectionProgress } from '@/lib/progress';
import { smoothScrollTo } from '@/lib/scroll';
import { CutLink } from '@/components/system/Curtain';
import { cx } from '@/lib/utils';

const T0 = 2021.55;
const T1 = 2027.05;
// Non-linear time: the 2025 gap is compressed and autumn 2026 (where most episodes happened) gets room.
const YS = [T0, 2024.85, 2026.2, 2026.72, T1];
const PS = [0, 46, 53, 60, 100];
const interp = (v: number, xs: number[], ys: number[]) => {
  if (v <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (v <= xs[i]) return ys[i - 1] + ((v - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1]);
  return ys[ys.length - 1];
};
const pct = (y: number) => interp(y, YS, PS);
const timeAt = (x: number) => interp(x, PS, YS);
const ORDER = [...clips].sort((a, b) => a.start - b.start);
const TRACKS: { id: Clip['track']; en: string; de: string; code: string }[] = [
  { id: 'edu', en: 'Education', de: 'Studium', code: 'V1' },
  { id: 'work', en: 'Projects', de: 'Projekte', code: 'V2' },
  { id: 'award', en: 'Awards', de: 'Preise', code: 'A1' },
];
const PLACES = [
  { place: 'sg' as const, a: 2021.75, b: 2024.83 },
  { place: 'de' as const, a: 2026.25, b: T1 },
];
// stack overlapping clips of a track into lanes (greedy, by start)
const LANE: Map<Clip, number> = new Map();
const LANES: Record<Clip['track'], number> = { edu: 1, work: 1, award: 1 };
for (const tr of ['edu', 'work', 'award'] as const) {
  const ends: number[] = [];
  for (const c of ORDER.filter((x) => x.track === tr)) {
    let l = tr === 'award' ? 0 : ends.findIndex((e) => e <= c.start);
    if (l < 0) l = ends.length;
    ends[l] = c.end - 0.01;
    LANE.set(c, l);
  }
  LANES[tr] = Math.max(1, ends.length);
}
const LANE_H = 28;
const trackH = (tr: Clip['track']) => (tr === 'award' ? 32 : LANES[tr] * LANE_H + 4);

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_DE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

export default function Previously() {
  const { t, lang } = useLang();
  const [idx, setIdx] = useState(-1);
  // clips are jump buttons on wide screens; on phones they are too small to tap, so they are plain marks
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const Tag = wide ? 'button' : 'span';
  const head = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);

  const ref = useSectionProgress<HTMLElement>((k) => {
    const x = seg2(k) * 100;
    const time = timeAt(x);
    if (head.current) head.current.style.left = `${x}%`;
    if (stamp.current) {
      const y = Math.floor(time);
      const m = Math.min(11, Math.floor((time - y) * 12));
      stamp.current.textContent = `${(lang === 'de' ? MONTHS_DE : MONTHS_EN)[m]} ${y}`;
    }
    let i = -1;
    ORDER.forEach((c, j) => {
      if (c.start <= time) i = j;
    });
    setIdx((prev) => (prev === i ? prev : i));
  });

  const jump = (c: Clip) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const k = ((pct(c.start + 0.01) / 100) - 0.04) / 0.92;
    smoothScrollTo(top + Math.min(1, Math.max(0, k)) * (el.offsetHeight - window.innerHeight));
  };

  const cur = idx >= 0 ? ORDER[idx] : null;
  const months = lang === 'de' ? MONTHS_DE : MONTHS_EN;
  const fmt = (y: number) => `${months[Math.min(11, Math.floor((y - Math.floor(y)) * 12 + 0.001))]} ${Math.floor(y)}`;

  return (
    <section ref={ref} id="journey" aria-labelledby="journey-h" className="relative h-[360vh] border-t border-line">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-24 pb-8">
        <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-[5vw]">
          <div className="flex items-baseline justify-between gap-6">
            <h2 id="journey-h" className="slate text-faint">
              {t('Journey', 'Werdegang')} <span className="text-paper">2021 – {t('today', 'heute')}</span>
            </h2>
            <p className="slate text-accent tabular-nums" aria-hidden>
              ● <span ref={stamp}>Oct 2021</span>
            </p>
          </div>

          {/* program monitor */}
          <div className="relative mt-6 flex min-h-0 flex-1 items-center" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={cur ? `${cur.start}-${cur.title.en}` : 'cold'}
                initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                {cur ? (
                  <>
                    <p className="slate flex flex-wrap gap-x-4 gap-y-1 text-faint">
                      <span className="text-accent">{t(TRACKS.find((x) => x.id === cur.track)!.en, TRACKS.find((x) => x.id === cur.track)!.de)}</span>
                      <span>{cur.end - cur.start > 0.02 ? `${fmt(cur.start)} – ${fmt(cur.end)}` : fmt(cur.start)}</span>
                      <span>{placeName[cur.place][lang]}</span>
                    </p>
                    <p className="display mt-4 max-w-[18ch] text-[clamp(2.2rem,6vw,6.4rem)]">{cur.title[lang]}</p>
                    <p className="mt-5 text-[clamp(1rem,1.4vw,1.3rem)] text-paper/85">{cur.org[lang]}</p>
                    {cur.note && <p className="mt-1 text-muted">{cur.note[lang]}</p>}
                    {cur.slug && (
                      <CutLink href={`/work/${cur.slug}`} data-cursor="play" className="slate mt-6 inline-flex items-center gap-2 text-paper hover:text-accent">
                        ▸ {t('View project', 'Projekt ansehen')}
                      </CutLink>
                    )}
                  </>
                ) : (
                  <>
                    <p className="slate text-faint">{t('Origin', 'Herkunft')}</p>
                    <p className="display mt-4 text-[clamp(2.2rem,6vw,6.4rem)]">{t('Myanmar', 'Myanmar')}</p>
                    <p className="mt-5 text-[clamp(1rem,1.4vw,1.3rem)] text-paper/85">
                      {t('Where it starts. Burmese is my first language.', 'Hier beginnt alles. Birmanisch ist meine Muttersprache.')}
                    </p>
                    <p className="slate mt-6 text-faint">{t('Scroll to move through the timeline', 'Scrollen bewegt die Zeitleiste')} ↓</p>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* timeline */}
          <div className="mt-6 rounded-[6px] border border-line bg-ink-2/80 p-3 md:p-4">
            <div className="flex gap-3">
              <div aria-hidden className="hidden w-[92px] shrink-0 flex-col md:flex">
                <span className="slate flex h-5 items-center !text-[11px] text-faint">{t('Location', 'Ort')}</span>
                {TRACKS.map((tr) => (
                  <span key={tr.id} className="slate mt-1.5 flex items-center gap-1.5 !text-[11px] text-faint" style={{ height: trackH(tr.id) }}>
                    {t(tr.en, tr.de)}
                  </span>
                ))}
              </div>
              <div className="relative min-w-0 flex-1">
                <div className="relative h-5">
                  {PLACES.map((pl) => (
                    <span
                      key={pl.place}
                      className="slate absolute top-0 truncate border-l border-accent/70 pl-1.5 !text-[11px] leading-5 text-paper/80"
                      style={{ left: `${pct(pl.a)}%`, width: `${pct(pl.b) - pct(pl.a)}%` }}
                    >
                      {placeName[pl.place][lang]}
                    </span>
                  ))}
                </div>
                {TRACKS.map((tr) => (
                  <div key={tr.id} className="relative mt-1.5 rounded-[3px] bg-ink/70" style={{ height: trackH(tr.id) }}>
                    {clips
                      .filter((c) => c.track === tr.id)
                      .map((c) => {
                        const point = c.end - c.start < 0.02;
                        const on = cur === c;
                        return (
                          <Tag
                            key={`${c.start}-${c.title.en}`}
                            type={wide ? 'button' : undefined}
                            onClick={wide ? () => jump(c) : undefined}
                            title={c.title[lang]}
                            aria-label={wide ? `${c.title[lang]}, ${fmt(c.start)}` : undefined}
                            className={cx(
                              'absolute overflow-hidden text-left transition-colors duration-300',
                              point ? 'top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center !bg-transparent' : 'rounded-[3px] px-2',
                              tr.id === 'edu' && 'bg-[#2c4652] hover:bg-[#3a5e6d]',
                              tr.id === 'work' && 'bg-[#1f3038] hover:bg-[#2c4652]',
                              tr.id === 'award' && 'bg-accent/60 hover:bg-accent',
                              on && !point && 'ring-1 ring-accent',
                            )}
                            style={point ? { left: `${pct(c.start)}%`, ...(tr.id !== 'award' ? { top: 4 + LANE.get(c)! * LANE_H + (LANE_H - 4) / 2 } : {}) } : { left: `${pct(c.start)}%`, width: `max(5px, ${pct(c.end) - pct(c.start)}%)`, top: 4 + LANE.get(c)! * LANE_H, height: LANE_H - 4 }}
                          >
                            {point ? (
                              <span
                                className={cx(
                                  'h-2.5 w-2.5 rotate-45 rounded-[1px] transition-colors',
                                  tr.id === 'award' ? (on ? 'bg-accent' : 'bg-accent/60') : 'bg-paper/70',
                                )}
                              />
                            ) : (
                              <span className="slate block truncate !text-[11px] leading-6 text-paper/90">{c.title[lang]}</span>
                            )}
                          </Tag>
                        );
                      })}
                  </div>
                ))}
                <div className="relative mt-2 h-4">
                  {(
                    [
                      [2022, '2022', true],
                      [2023, '2023', false],
                      [2024, '2024', true],
                      [2026.25, `${months[3]} 2026`, true],
                      [2026.75, months[9], false],
                      [2026 + 10 / 12, months[10], false],
                      [2026 + 11 / 12, months[11], true],
                    ] as const
                  ).map(([y, label, always]) => (
                    <span key={label} className={cx('slate absolute top-0 whitespace-nowrap !text-[11px] text-faint', y === 2022 ? '-translate-x-1/4' : '-translate-x-1/2', !always && 'hidden md:block')} style={{ left: `${pct(y)}%` }}>
                      {label}
                    </span>
                  ))}
                  <span aria-hidden className="slate absolute top-0 -translate-x-1/2 !text-[11px] text-faint/60" style={{ left: `${(PS[1] + PS[2]) / 2}%` }}>
                    ⋯
                  </span>
                </div>
                <div ref={head} aria-hidden className="pointer-events-none absolute top-0 bottom-5 w-px bg-accent shadow-[0_0_12px_var(--accent)]" style={{ left: '0%' }}>
                  <span className="absolute -top-1 -left-[5px] h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-accent" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// progress → timeline time, with a little hold at both ends
function seg2(k: number) {
  return Math.min(1, Math.max(0, k * 0.92 + 0.04));
}
