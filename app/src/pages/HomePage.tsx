import { lazy, Suspense } from 'react';
import HeroBanner from '../components/home/HeroBanner';
import LiveScores from '../components/home/LiveScores';

const PopularTournaments = lazy(() => import('../components/home/PopularTournaments'));
const OtherSports = lazy(() => import('../components/home/OtherSports'));
const LatestBlogs = lazy(() => import('../components/home/LatestBlogs'));
const LatestVideos = lazy(() => import('../components/home/LatestVideos'));
const SocialNewsletter = lazy(() => import('../components/home/SocialNewsletter'));

function SectionPlaceholder({ height = 'h-64' }: { height?: string }) {
  return (
    <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 py-4">
      <div className={`w-full ${height} rounded-2xl bg-slate-100/70 animate-pulse`} />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <HeroBanner />
      <LiveScores />
      <Suspense fallback={<SectionPlaceholder height="h-52" />}>
        <PopularTournaments />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder height="h-44" />}>
        <OtherSports />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder height="h-72" />}>
        <LatestBlogs />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder height="h-72" />}>
        <LatestVideos />
      </Suspense>
      <Suspense fallback={<SectionPlaceholder height="h-48" />}>
        <SocialNewsletter />
      </Suspense>
    </div>
  );
}
