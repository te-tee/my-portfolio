import type { Metadata } from 'next';
import FestivalWorld from '@/components/festivals/FestivalWorld';

export const metadata: Metadata = {
  title: 'Festivals & Food',
  description: 'Explore Germany city by city in 3D: the Christmas market in Hildesheim, Carnival in Cologne and Oktoberfest in Munich, and the food that goes with them.',
};

export default function Page() {
  return <FestivalWorld />;
}
