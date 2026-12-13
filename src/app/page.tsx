import TitleSequence from '@/components/film/TitleSequence';
import Logline from '@/components/film/Logline';
import Season from '@/components/film/Season';
import Journey from '@/components/film/Journey';
import Credits from '@/components/film/Credits';
import PostCredits from '@/components/film/PostCredits';
import Motto from '@/components/film/Motto';
import Companion from '@/components/system/Companion';

export default function Home() {
  return (
    <>
      <TitleSequence />
      <Logline />
      <Season />
      <Journey />
      <Credits />
      <Motto />
      <PostCredits />
      <Companion />
    </>
  );
}
