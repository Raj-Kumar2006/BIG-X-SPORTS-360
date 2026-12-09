import HeroBanner from '../components/home/HeroBanner';
import LiveScores from '../components/home/LiveScores';
import PopularTournaments from '../components/home/PopularTournaments';
import OtherSports from '../components/home/OtherSports';
import LatestBlogs from '../components/home/LatestBlogs';
import LatestVideos from '../components/home/LatestVideos';
import SocialNewsletter from '../components/home/SocialNewsletter';
import RevealSection from '../components/common/RevealSection';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <HeroBanner />
      <LiveScores />
      <RevealSection>
        <PopularTournaments />
      </RevealSection>
      <RevealSection>
        <OtherSports />
      </RevealSection>
      <RevealSection>
        <LatestBlogs />
      </RevealSection>
      <RevealSection>
        <LatestVideos />
      </RevealSection>
      <RevealSection>
        <SocialNewsletter />
      </RevealSection>
    </div>
  );
}
