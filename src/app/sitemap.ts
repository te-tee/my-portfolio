import type { MetadataRoute } from 'next';
import { projects } from '@/content/projects';
import { profile } from '@/content/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${profile.site}/`, priority: 1 },
    { url: `${profile.site}/projects/`, priority: 0.9 },
    ...projects.map((p) => ({ url: `${profile.site}/work/${p.slug}/`, priority: 0.8 })),
  ];
}
