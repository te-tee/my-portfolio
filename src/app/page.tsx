import Hero from '@/components/hero/Hero';
import Manifesto from '@/components/sections/Manifesto';
import Work from '@/components/sections/Work';
import Journey from '@/components/sections/Journey';
import Toolbox from '@/components/sections/Toolbox';
import Contact from '@/components/sections/Contact';
import Traveller from '@/components/descent/Traveller';

export default function Home() {
  return (
    <>
      <Hero />
      <Manifesto />
      <Work />
      <Journey />
      <Toolbox />
      <Contact />
      {/* the learner that descends through the whole page */}
      <Traveller />
    </>
  );
}
