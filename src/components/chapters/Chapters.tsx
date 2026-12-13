'use client';

import { chapters } from '@/content/world';
import { useContent } from '@/content/useContent';
import Chapter from './Chapter';

export default function Chapters() {
  const { projects } = useContent();
  return (
    <section id="work" aria-label="Work" className="relative scroll-mt-16">
      {chapters.map((c, i) => (
        <Chapter key={c.slug} c={c} p={projects.find((p) => p.slug === c.slug)!} index={i} total={chapters.length} />
      ))}
    </section>
  );
}
