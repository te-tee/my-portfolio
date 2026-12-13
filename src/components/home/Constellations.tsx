'use client';

/**
 * The toolbox as a star chart. Three constellations of skills; the six projects are the bright
 * stars between them. Point at (or focus) a skill to see which projects it was used in, or at a
 * project to see what it was built with. On small screens it becomes grouped lists.
 */
import { useMemo, useState } from 'react';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { mulberry32, cx } from '@/lib/utils';
import { Reveal } from '@/components/ui';

const VW = 1200, VH = 760;
const CENTERS = [
  { x: 260, y: 210, label: { x: 40, y: 60 } },
  { x: 880, y: 215, label: { x: 840, y: 60 } },
  { x: 560, y: 610, label: { x: 40, y: 600 } },
];

type Node = { id: string; label: string; x: number; y: number; group: number; projects: string[]; r: number };

export default function Constellations() {
  const { t } = useLang();
  const { skillGroups, projects } = useContent();
  const [hover, setHover] = useState<string | null>(null);

  const { skills, stars, edges } = useMemo(() => {
    const rnd = mulberry32(21);
    const skills: Node[] = [];
    skillGroups.forEach((g, gi) => {
      const c = CENTERS[gi];
      const n = g.skills.length;
      g.skills.forEach((s, i) => {
        // golden-angle spiral, squashed, with a little jitter
        const a = i * 2.39996 + gi;
        const rr = 34 + Math.sqrt(i / n) * (gi === 2 ? 210 : 165);
        skills.push({
          id: `s:${s.name}`,
          label: s.label,
          // rounded: server and browser Math.cos can differ in the last digit (hydration)
          x: Math.round(c.x + Math.cos(a) * rr * 1.25 + (rnd() - 0.5) * 20),
          y: Math.round(c.y + Math.sin(a) * rr * 0.62 + (rnd() - 0.5) * 16),
          group: gi,
          projects: s.projects ?? [],
          r: 1.6 + Math.min(3, (s.projects?.length ?? 0) * 0.7),
        });
      });
    });
    // relax: push apart stars whose labels would overlap, keep everything inside the chart
    const box = (n: Node) => ({ w: n.label.length * 7.4 + 16, h: 22 });
    for (let it = 0; it < 240; it++) {
      for (let i = 0; i < skills.length; i++)
        for (let j = i + 1; j < skills.length; j++) {
          const a = skills[i], b = skills[j];
          const A = box(a), B = box(b);
          // label boxes start at the star and extend right
          const ox = Math.min(a.x + A.w, b.x + B.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + A.h / 2, b.y + B.h / 2) - Math.max(a.y - A.h / 2, b.y - B.h / 2);
          if (ox <= 0 || oy <= 0) continue;
          if (oy < ox) {
            const d = (oy / 2 + 0.5) * (a.y < b.y ? -1 : 1);
            a.y += d;
            b.y -= d;
          } else {
            const d = (ox / 2 + 0.5) * (a.x < b.x ? -1 : 1);
            a.x += d * 0.5;
            b.x -= d * 0.5;
          }
        }
      for (const n of skills) {
        // keep clear of the band of project stars in the middle
        if (n.y > 360 && n.y < 500) n.y += n.y < 430 ? -2 : 2;
        n.x = Math.max(20, Math.min(VW - box(n).w - 10, n.x));
        n.y = Math.max(40, Math.min(VH - 20, n.y));
      }
    }
    for (const n of skills) {
      n.x = Math.round(n.x);
      n.y = Math.round(n.y);
    }
    // constellation lines: a minimum spanning tree inside each group
    const edges: [Node, Node][] = [];
    for (let gi = 0; gi < 3; gi++) {
      const ns = skills.filter((s) => s.group === gi);
      const inT = new Set([0]);
      while (inT.size < ns.length) {
        let best: [number, number, number] = [-1, -1, Infinity];
        for (const i of inT)
          for (let j = 0; j < ns.length; j++) {
            if (inT.has(j)) continue;
            const d = Math.hypot(ns[i].x - ns[j].x, ns[i].y - ns[j].y);
            if (d < best[2]) best = [i, j, d];
          }
        inT.add(best[1]);
        edges.push([ns[best[0]], ns[best[1]]]);
      }
    }
    const stars = projects.map((p, i) => {
      const u = i / (projects.length - 1);
      return { id: `p:${p.slug}`, slug: p.slug, label: p.title, accent: p.accent, x: Math.round(210 + u * 780), y: Math.round(420 + Math.sin(u * Math.PI) * -40 + (i % 2 ? 22 : -10)) };
    });
    return { skills, stars, edges };
  }, [skillGroups, projects]);

  const litProjects = new Set<string>();
  const litSkills = new Set<string>();
  if (hover?.startsWith('s:')) {
    const s = skills.find((x) => x.id === hover);
    s?.projects.forEach((p) => litProjects.add(p));
    litSkills.add(hover);
  } else if (hover?.startsWith('p:')) {
    const slug = hover.slice(2);
    litProjects.add(slug);
    skills.forEach((s) => s.projects.includes(slug) && litSkills.add(s.id));
  }
  const active = hover !== null;
  const bind = (id: string) => ({
    onMouseEnter: () => setHover(id),
    onMouseLeave: () => setHover(null),
    onFocus: () => setHover(id),
    onBlur: () => setHover(null),
    tabIndex: 0,
  });

  return (
    <section id="toolbox" aria-labelledby="toolbox-title" className="relative scroll-mt-16 px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-accent uppercase">{t('The night sky · tools', 'Der Nachthimmel · Werkzeuge')}</p>
            <h2 id="toolbox-title" className="mt-5 font-serif text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.98] tracking-[-0.02em]">
              {t('What I navigate ', 'Wonach ich ')}
              <em className="text-accent">{t('by.', 'navigiere.')}</em>
            </h2>
          </div>
          <p className="max-w-sm font-mono text-[11.5px] leading-relaxed text-muted">
            {t(
              'Point at a star. Skills light up the projects they were used in; projects light up what they were built with.',
              'Zeig auf einen Stern. Skills leuchten die Projekte an, in denen sie genutzt wurden; Projekte zeigen, womit sie gebaut sind.',
            )}
          </p>
        </div>

        {/* star chart */}
        <Reveal className="mt-14 hidden md:block">
          <svg viewBox={`0 0 ${VW} ${VH}`} className="h-auto w-full overflow-visible" role="group" aria-label={t('Skills and projects star chart', 'Sternkarte der Skills und Projekte')}>
            <defs>
              <radialGradient id="starGlow">
                <stop offset="0%" stopColor="#ffb65c" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#ffb65c" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* constellation figures */}
            {edges.map(([a, b], i) => (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--moon)" strokeOpacity={active ? 0.06 : 0.16} strokeWidth="1" className="transition-[stroke-opacity] duration-500" />
            ))}
            {/* skill → project threads */}
            {skills.flatMap((s) =>
              s.projects.map((slug) => {
                const p = stars.find((x) => x.slug === slug)!;
                const on = litSkills.has(s.id) && litProjects.has(slug);
                return (
                  <line
                    key={s.id + slug}
                    x1={s.x}
                    y1={s.y}
                    x2={p.x}
                    y2={p.y}
                    stroke={on ? p.accent : 'var(--moon)'}
                    strokeOpacity={on ? 0.85 : active ? 0 : 0.035}
                    strokeWidth={on ? 1.3 : 1}
                    strokeDasharray={on ? undefined : '2 6'}
                    className="transition-[stroke-opacity] duration-500"
                  />
                );
              }),
            )}
            {skillGroups.map((g, gi) => (
              <text key={g.name} x={CENTERS[gi].label.x} y={CENTERS[gi].label.y} className="fill-paper/70 font-serif text-[30px] italic">
                {g.label}
              </text>
            ))}
            {skills.map((s) => {
              const on = litSkills.has(s.id);
              const dim = active && !on;
              return (
                <g key={s.id} {...bind(s.id)} role="button" aria-label={`${s.label}${s.projects.length ? `: ${s.projects.length}` : ''}`} className="cursor-pointer outline-none">
                  <circle cx={s.x} cy={s.y} r={14} fill="transparent" />
                  {on && <circle cx={s.x} cy={s.y} r={18} fill="url(#starGlow)" />}
                  <circle cx={s.x} cy={s.y} r={s.r + (on ? 1.2 : 0)} fill={on ? '#ffd59a' : '#dfe6ff'} opacity={dim ? 0.3 : 0.95} className="transition-opacity duration-500" />
                  <text x={s.x + 9} y={s.y + 4} className={cx('font-mono text-[12px] transition-all duration-500', on ? 'fill-accent' : 'fill-muted')} opacity={dim ? 0.3 : 1}>
                    {s.label}
                  </text>
                </g>
              );
            })}
            {stars.map((p) => {
              const on = litProjects.has(p.slug);
              const dim = active && !on;
              return (
                <g key={p.id} {...bind(p.id)} role="button" aria-label={p.label} className="cursor-pointer outline-none">
                  <circle cx={p.x} cy={p.y} r={on ? 34 : 26} fill="url(#starGlow)" opacity={dim ? 0.25 : 1} className="transition-all duration-500" />
                  <path
                    d={`M${p.x} ${p.y - 9} L${p.x + 2} ${p.y - 2} L${p.x + 9} ${p.y} L${p.x + 2} ${p.y + 2} L${p.x} ${p.y + 9} L${p.x - 2} ${p.y + 2} L${p.x - 9} ${p.y} L${p.x - 2} ${p.y - 2} Z`}
                    fill={on ? p.accent : '#fff3dc'}
                    opacity={dim ? 0.35 : 1}
                    className="transition-all duration-500"
                  />
                  <text x={p.x} y={p.y + 30} textAnchor="middle" className="fill-paper font-serif text-[22px]" opacity={dim ? 0.35 : 1}>
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </Reveal>

        {/* small screens: the same chart as lists */}
        <div className="mt-12 space-y-10 md:hidden">
          {skillGroups.map((g) => (
            <div key={g.name}>
              <h3 className="font-serif text-2xl italic">{g.label}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {g.skills.map((s) => (
                  <li key={s.name} className="rounded-full border border-line-2 px-3 py-1.5 text-[13px]">
                    {s.label}
                    {s.projects && <span className="ml-1.5 font-mono text-[10.5px] text-accent">{s.projects.length}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
