import TitleSequence from '@/components/film/TitleSequence';
import Logline from '@/components/film/Logline';
import Season from '@/components/film/Season';
import Journey from '@/components/film/Journey';
import Credits from '@/components/film/Credits';
import PostCredits from '@/components/film/PostCredits';

export default function Home() {
  return (
    <>
      <TitleSequence />
      <Logline />
      <Season />
      <Journey />
      <Credits />
      <PostCredits />
    </>
  );
}
