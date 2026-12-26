import type { Metadata } from 'next';
import { projects } from '@/content/projects';
import AllProjects from '@/components/film/AllProjects';

// Metadata stays English, as on the project pages.
export const metadata: Metadata = {
  title: 'All projects',
  description: `${projects.length} projects by Phyo Wai Lin, each with a case study, its evidence and its limitations: ${projects.map((p) => p.title).join(', ')}.`,
};

export default function Page() {
  return <AllProjects />;
}
