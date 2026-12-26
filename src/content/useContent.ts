'use client';

/**
 * Localized content. Both language versions are built once at module load; the hook only picks one,
 * so switching language is a re-render, not a re-computation.
 */
import { languages, journey, profile, skillGroups } from './site';
import { season } from './film';
import { projects, type Project } from './projects';
import { journeyDe, languagesDe, linkLabelDe, profileDe, projectsDe, skillGroupNamesDe, skillNamesDe, sourceDe, stackDe } from './de';
import { useLang, type Lang } from '@/lib/i18n';

function projectDe(p: Project): Project {
  const d = projectsDe[p.slug];
  if (!d) return p;
  return {
    ...p,
    kicker: d.kicker,
    hook: d.hook,
    summary: d.summary,
    when: d.when,
    role: d.role ?? p.role,
    badge: d.badge ?? p.badge,
    demoHint: d.demoHint ?? p.demoHint,
    problem: d.problem,
    approach: d.approach,
    decisions: d.decisions,
    limits: d.limits,
    metrics: p.metrics.map((m, i) => ({
      ...m,
      value: d.metrics[i]?.value ?? m.value,
      label: d.metrics[i]?.label ?? m.label,
      source: sourceDe[m.source] ?? m.source,
    })),
    links: p.links.map((l) => ({ ...l, label: linkLabelDe[l.label] ?? l.label })),
    stack: p.stack.map((s) => stackDe[s] ?? s),
  };
}

/** the running order everywhere on the site */
const inOrder = (ps: Project[]) => season.map((s) => ps.find((p) => p.slug === s)!).filter(Boolean);

function build(lang: Lang) {
  if (lang === 'en') {
    const skills = skillGroups.map((g) => ({ ...g, label: g.name, skills: g.skills.map((s) => ({ ...s, label: s.name })) }));
    return { profile, journey, skillGroups: skills, languages, projects: inOrder(projects) };
  }
  const ps = inOrder(projects).map(projectDe);
  return {
    profile: { ...profile, ...profileDe },
    journey: journey.map((j, i) => ({ ...j, ...journeyDe[i] })),
    // `name` stays the English id (used for matching); `label` is what is shown.
    skillGroups: skillGroups.map((g) => ({
      ...g,
      label: skillGroupNamesDe[g.name] ?? g.name,
      skills: g.skills.map((s) => ({ ...s, label: skillNamesDe[s.name] ?? s.name })),
    })),
    languages: languages.map((l) => languagesDe[l.name] ?? l),
    projects: ps,
  };
}

const CONTENT = { en: build('en'), de: build('de') } as const;

export function useContent() {
  const { lang } = useLang();
  return CONTENT[lang];
}
