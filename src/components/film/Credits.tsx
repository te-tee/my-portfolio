'use client';

/**
 * Skills · a two-sided graph. Skills on one side, the six projects on the other, and the edges
 * between them drawn only for what you point at: hover a skill to see where it was used, hover a
 * project to see what it took. While nobody is pointing, it walks through the skills by itself.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { season } from '@/content/film';
import { CutLink } from '@/components/system/Curtain';
import { cx } from '@/lib/utils';
import { Heading } from './Reveal';

type Sel = { kind: 'skill'; id: string } | { kind: 'project'; id: string } | null;

export default function Credits() {
  const { t } = useLang();
  const { skillGroups, languages, projects } = useContent();
  const ordered = season.map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);
  const used = skillGroups.flatMap((g) => g.skills).filter((s) => s.projects?.length);

  const [sel, setSel] = useState<Sel>(null);
  const [auto, setAuto] = useState(true);
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const chips = useRef(new Map<string, HTMLElement>());
  const tiles = useRef(new Map<string, HTMLElement>());
  const [edges, setEdges] = useState<{ d: string; key: string }[]>([]);

  // the self-running tour: one skill every 2.2 s while the section is on screen and untouched
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    // only where the graph's edges are drawn (wide screens with a mouse): on a phone the tour just
    // dimmed chips at random, with nothing to show where they were used
    if (!auto || !inView || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(min-width: 1024px) and (hover: hover)').matches) return;
    let i = 0;
    const step = () => {
      setSel({ kind: 'skill', id: used[i % used.length].name });
      i++;
    };
    step();
    const id = window.setInterval(step, 2200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, inView]);

  const pick = (s: Sel) => {
    setAuto(false);
    setSel(s);
  };

  const litSkills = new Set<string>();
  const litProjects = new Set<string>();
  if (sel?.kind === 'skill') {
    litSkills.add(sel.id);
    used.find((s) => s.name === sel.id)?.projects?.forEach((p) => litProjects.add(p));
  } else if (sel?.kind === 'project') {
    litProjects.add(sel.id);
    used.forEach((s) => s.projects?.includes(sel.id) && litSkills.add(s.name));
  }

  // edges: curves from each lit skill chip to each lit project tile (wide screens only)
  const measure = useCallback(() => {
    const r = root.current?.getBoundingClientRect();
    if (!r || window.innerWidth < 1024 || !sel) return setEdges([]);
    const out: { d: string; key: string }[] = [];
    for (const s of used) {
      if (!litSkills.has(s.name)) continue;
      const c = chips.current.get(s.name)?.getBoundingClientRect();
      if (!c) continue;
      for (const p of s.projects ?? []) {
        if (!litProjects.has(p)) continue;
        const tb = tiles.current.get(p)?.getBoundingClientRect();
        if (!tb) continue;
        const x0 = c.right - r.left, y0 = c.top + c.height / 2 - r.top;
        const x1 = tb.left - r.left, y1 = tb.top + tb.height / 2 - r.top;
        const mx = (x0 + x1) / 2;
        out.push({ key: `${s.name}>${p}`, d: `M${x0} ${y0} C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}` });
      }
    }
    setEdges(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  useLayoutEffect(() => {
    measure();
  }, [measure]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const active = !!sel;

  return (
    <section id="skills" aria-labelledby="skills-h" className="relative border-t border-line py-[clamp(6rem,16vh,12rem)]">
      <div className="mx-auto max-w-[1600px] px-[5vw]">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-6">
          <div>
            <p className="slate text-faint">{t('Toolkit', 'Werkzeuge')}</p>
            <Heading id="skills-h" className="display mt-3 text-[clamp(2.8rem,7vw,7.5rem)]" text={t('Skills', 'Skills')} />
          </div>
          <p className="max-w-[40ch] text-muted">
            {t('Point at a skill to see where I used it, or at a project to see what it took.', 'Zeige auf eine Fähigkeit, um zu sehen, wo ich sie eingesetzt habe, oder auf ein Projekt, um zu sehen, was es brauchte.')}
          </p>
        </div>

        <div ref={root} className="relative mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(280px,30%)] lg:gap-[8vw]" onPointerLeave={(e) => e.pointerType === 'mouse' && setSel(null)}>
          <svg aria-hidden className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block">
            {edges.map((e, i) => (
              <motion.path
                key={e.key}
                d={e.d}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.2}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.75 }}
                transition={{ duration: 0.6, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              />
            ))}
          </svg>

          {/* skills */}
          <div className="space-y-10">
            {skillGroups.map((g, gi) => (
              <motion.div
                key={g.name}
                // opacity and movement only: a blur filter over dozens of chips was heavy on phones and Safari
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                transition={{ duration: 0.8, delay: gi * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <h3 className="slate text-accent">{g.label}</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {g.skills.map((s) => {
                    const n = s.projects?.length ?? 0;
                    const lit = litSkills.has(s.name);
                    return (
                      <li key={s.name}>
                        <button
                          type="button"
                          ref={(el) => {
                            if (el) chips.current.set(s.name, el);
                          }}
                          onMouseEnter={() => n && pick({ kind: 'skill', id: s.name })}
                          onFocus={() => n && pick({ kind: 'skill', id: s.name })}
                          onClick={() => n && pick(sel?.kind === 'skill' && sel.id === s.name ? null : { kind: 'skill', id: s.name })}
                          aria-pressed={n ? lit : undefined}
                          className={cx(
                            'relative inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-[clamp(0.95rem,1.1vw,1.08rem)] transition-all duration-300',
                            lit ? 'border-accent bg-[color-mix(in_oklab,var(--accent)_16%,var(--ink-2))] text-paper' : 'border-line-2 bg-ink-2 text-paper/90',
                            active && !lit && '!border-line !text-paper/40',
                            !n && 'cursor-default',
                          )}
                        >
                          {s.label}
                          {n > 0 && (
                            <span aria-hidden className="flex gap-[3px]">
                              {Array.from({ length: n }, (_, k) => (
                                <span key={k} className={cx('h-1.5 w-1.5 rounded-full transition-colors', lit ? 'bg-accent' : 'bg-paper/35')} />
                              ))}
                            </span>
                          )}
                          {n > 0 && <span className="sr-only">({t(`used in ${n} projects`, `in ${n} Projekten genutzt`)})</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {/* phones and tablets: where the picked skill was used, right under it (no graph edges there) */}
                <AnimatePresence initial={false}>
                  {sel?.kind === 'skill' && g.skills.some((s) => s.name === sel.id) && (
                    <motion.div
                      key={sel.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden lg:hidden"
                    >
                      <p className="slate mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-faint">
                        <span>{t('Used in', 'Genutzt in')}</span>
                        {ordered
                          .filter((p) => litProjects.has(p.slug))
                          .map((p) => (
                            <CutLink key={p.slug} href={`/work/${p.slug}`} className="inline-flex min-h-9 items-center rounded-full border border-accent px-3 text-paper">
                              {p.title} <span aria-hidden className="ml-1.5 text-accent">→</span>
                            </CutLink>
                          ))}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>

          {/* projects */}
          <div>
            <h3 className="slate text-faint">{t('Projects', 'Projekte')}</h3>
            <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {ordered.map((p, i) => {
                const lit = litProjects.has(p.slug);
                return (
                  <li
                    key={p.slug}
                    ref={(el) => {
                      if (el) tiles.current.set(p.slug, el);
                    }}
                  >
                    <CutLink
                      href={`/work/${p.slug}`}
                      onMouseEnter={() => pick({ kind: 'project', id: p.slug })}
                      onFocus={() => pick({ kind: 'project', id: p.slug })}
                      className={cx(
                        'relative flex min-h-14 items-center gap-4 rounded-[6px] border px-4 py-3 transition-all duration-300',
                        lit ? 'border-accent bg-accent/10' : 'border-line bg-ink-2/60',
                        active && !lit && 'opacity-40',
                      )}
                    >
                      <span className={cx('slate tabular-nums', lit ? 'text-accent' : 'text-faint')}>0{i + 1}</span>
                      <span className="min-w-0">
                        <span className="display-md block truncate text-[1.05rem] text-paper">{p.title}</span>
                        <span className="slate block truncate !text-[11px] text-faint">{p.kicker}</span>
                      </span>
                    </CutLink>
                  </li>
                );
              })}
            </ol>

            <h3 className="slate mt-12 text-faint">{t('Languages', 'Sprachen')}</h3>
            <ul className="mt-4 space-y-2">
              {languages.map((l) => (
                <li key={l.name} className="flex items-baseline justify-between gap-3 border-b border-line pb-2 text-[1.1rem] text-paper">
                  {l.name} <span className="slate !text-[11px] text-faint">{l.level}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
