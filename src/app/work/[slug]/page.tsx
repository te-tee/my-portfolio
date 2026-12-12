import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { featured, getProject } from '@/content/projects';
import CaseStudy from '@/components/CaseStudy';

export const dynamicParams = false;

export function generateStaticParams() {
  return featured.map((p) => ({ slug: p.slug }));
}

// Metadata stays English: it is what search engines and link previews index.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return { title: p.title, description: `${p.hook} ${p.summary}` };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProject((await params).slug);
  if (!p || !p.featured) notFound();
  return <CaseStudy slug={p.slug} />;
}
