import type { Metadata } from 'next';
import WorldView from '@/components/world/WorldView';

export const metadata: Metadata = {
  title: 'A walk from Yangon',
  description: 'A first look at a small 3D world: a lane in Yangon at golden hour, and a hidden meadow behind a painting.',
};

export default function Page() {
  return <WorldView />;
}
