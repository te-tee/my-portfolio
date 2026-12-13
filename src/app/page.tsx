import Hero from '@/components/home/Hero';
import Prologue from '@/components/home/Prologue';
import Chapters from '@/components/chapters/Chapters';
import Route from '@/components/home/Route';
import Constellations from '@/components/home/Constellations';
import Dawn from '@/components/home/Dawn';

/** One night: dusk over the lake, six invisible things, the route, the night sky, then dawn. */
export default function Home() {
  return (
    <>
      <Hero />
      <Prologue />
      <Chapters />
      <Route />
      <Constellations />
      <Dawn />
    </>
  );
}
