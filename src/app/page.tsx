import TitleSequence from '@/components/film/TitleSequence';
import Logline from '@/components/film/Logline';
import Season from '@/components/film/Season';
import Reviews from '@/components/film/Reviews';
import Previously from '@/components/film/Previously';
import Credits from '@/components/film/Credits';
import PostCredits from '@/components/film/PostCredits';

export default function Home() {
  return (
    <>
      <TitleSequence />
      <Logline />
      <Season />
      <Reviews />
      <Previously />
      <Credits />
      <PostCredits />
    </>
  );
}
