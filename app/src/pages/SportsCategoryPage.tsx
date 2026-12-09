import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  AlertCircle,
  ExternalLink,
  Play,
  Calendar,
  ChevronRight,
  Newspaper,
  Video as VideoIcon,
  Trophy,
} from 'lucide-react';
import { getPublishedBlogsByCategory, getActiveVideosByCategory } from '../services/contentService';
import { getAllMatches } from '../services/cricketApi';
import TeamFlag from '../components/common/TeamFlag';
import PageHeroHeader from '../components/common/PageHeroHeader';
import type { Blog, Video } from '../types';

const CRICKET_MATCH_SLUGS = new Set(['cricket', 'ipl', 'international', 'bbl']);

function formatCategoryDisplayName(slug?: string): string {
  if (!slug) return 'Sports';
  const upperMap: Record<string, string> = {
    ipl: 'IPL',
    bbl: 'BBL',
  };
  if (upperMap[slug.toLowerCase()]) return upperMap[slug.toLowerCase()];
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function matchBelongsToCategory(match: any, slug: string): boolean {
  const s = slug.toLowerCase();
  if (s === 'cricket') return true;
  const comp = `${match?.competition?.title || ''} ${match?.title || ''}`;
  if (s === 'ipl') return /\bindian premier league\b|\bipl\b/i.test(comp);
  if (s === 'bbl') return /\bbig bash\b|\bbbl\b/i.test(comp);
  if (s === 'international') {
    const cat = String(match?.competition?.category || '').toLowerCase();
    return cat === 'international' || cat === 'women' || /tour of|world cup|champions trophy|asia cup/i.test(comp);
  }
  return false;
}

export default function SportsCategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'all' | 'matches' | 'blogs' | 'videos'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sportName = formatCategoryDisplayName(slug);

  useEffect(() => {
    if (!slug) return;
    setPlayingVideoId(null);
    setActiveSection('all');

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const cleanSlug = slug!.toLowerCase();
        const promises: Promise<any>[] = [
          getPublishedBlogsByCategory(slug!),
          getActiveVideosByCategory(slug!),
        ];

        if (CRICKET_MATCH_SLUGS.has(cleanSlug)) {
          promises.push(getAllMatches());
        }

        const results = await Promise.allSettled(promises);

        setBlogs(results[0].status === 'fulfilled' ? results[0].value || [] : []);
        setVideos(results[1].status === 'fulfilled' ? results[1].value || [] : []);
        if (results[2] && results[2].status === 'fulfilled') {
          const rawItems = results[2].value?.items || [];
          setMatches(rawItems.filter((m: any) => matchBelongsToCategory(m, cleanSlug)));
        } else {
          setMatches([]);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load content');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [slug]);

  const sortedMatches = useMemo(() => {
    return [...matches].sort((a, b) => {
      if (a.status === 3 && b.status !== 3) return -1;
      if (a.status !== 3 && b.status === 3) return 1;
      if (a.status === 1 && b.status !== 1) return -1;
      if (a.status !== 1 && b.status === 1) return 1;
      return 0;
    });
  }, [matches]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] py-5 sm:py-6 select-none">
        <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 space-y-6 animate-pulse">
          <div className="h-32 sm:h-40 rounded-2xl bg-[#0f172a] border border-slate-800" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 bg-white rounded-2xl border border-gray-200" />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-60 bg-white rounded-2xl border border-gray-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] px-4">
        <div className="text-center max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-xs">
          <AlertCircle className="w-11 h-11 text-red-600 mx-auto mb-3" />
          <h2 className="text-lg font-extrabold text-gray-900 mb-1.5">Unable to Load Section</h2>
          <p className="text-gray-500 text-xs sm:text-sm mb-5">{error}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-red-600 text-white px-5 py-2.5 rounded-xl hover:bg-red-700 transition font-bold text-xs sm:text-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const hasContent = sortedMatches.length > 0 || blogs.length > 0 || videos.length > 0;
  const showMatches = sortedMatches.length > 0 && (activeSection === 'all' || activeSection === 'matches');
  const showBlogs = blogs.length > 0 && (activeSection === 'all' || activeSection === 'blogs');
  const showVideos = videos.length > 0 && (activeSection === 'all' || activeSection === 'videos');

  return (
    <div className="min-h-screen bg-[#f8fafc] py-5 sm:py-6">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 space-y-6">
        <PageHeroHeader
          badge={`${sportName} Arena`}
          title={sportName}
          accentWord="Center"
          subtitle={`Live scores, upcoming fixtures, match stories and video highlights curated for ${sportName}.`}
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs font-bold text-slate-200 font-numeric">
                {sortedMatches.length} Matches
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs font-bold text-slate-200 font-numeric">
                {blogs.length} Stories
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs font-bold text-slate-200 font-numeric">
                {videos.length} Videos
              </span>
            </div>
          }
          bottomSlot={
            hasContent ? (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {[
                  { id: 'all', label: 'All Coverage' },
                  ...(sortedMatches.length > 0 ? [{ id: 'matches', label: `Matches (${sortedMatches.length})` }] : []),
                  ...(blogs.length > 0 ? [{ id: 'blogs', label: `Articles (${blogs.length})` }] : []),
                  ...(videos.length > 0 ? [{ id: 'videos', label: `Videos (${videos.length})` }] : []),
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSection(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      activeSection === tab.id
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : undefined
          }
        />

        {!hasContent && (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-2xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
              No live {sportName} coverage right now
            </h2>
            <p className="text-gray-500 text-xs sm:text-sm max-w-md mx-auto">
              Matches, breaking news, and highlights for {sportName} will appear here automatically once active.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2.5">
              <Link
                to="/series"
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition"
              >
                Explore All Series
              </Link>
              <Link
                to="/"
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}

        {/* Matches & Fixtures Grid */}
        {showMatches && (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
                <Calendar className="w-4 h-4 text-red-600" />
                <span>Matches <span className="text-red-600">&amp; Fixtures</span></span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedMatches.map((m, idx) => {
                const isLive = m.status === 3;
                const isUpcoming = m.status === 1;

                return (
                  <Link
                    key={`${m.match_id}-${idx}`}
                    to={`/match/${m.match_id}?tab=scorecard`}
                    className="block bg-white p-4 rounded-2xl border border-gray-200/90 hover:border-red-300 hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 shadow-2xs group"
                  >
                    <div className="flex items-center justify-between text-[11px] mb-2.5 gap-2">
                      <span className="font-semibold text-gray-500 truncate">
                        {m.competition?.title || m.subtitle || m.format_str || 'Cricket Match'}
                      </span>
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase bg-red-50 text-red-600 border border-red-200 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                          LIVE
                        </span>
                      ) : isUpcoming ? (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                          Upcoming
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
                          Completed
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 py-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamFlag
                            teamName={m.teama?.name}
                            shortName={m.teama?.short_name}
                            logoUrl={m.teama?.logo_url}
                            size="xs"
                          />
                          <span className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                            {m.teama?.name || m.teama?.short_name}
                          </span>
                        </div>
                        <span className="font-live-score font-bold text-gray-950 text-sm shrink-0">
                          {m.teama?.scores_full || m.teama?.scores || '—'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamFlag
                            teamName={m.teamb?.name}
                            shortName={m.teamb?.short_name}
                            logoUrl={m.teamb?.logo_url}
                            size="xs"
                          />
                          <span className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                            {m.teamb?.name || m.teamb?.short_name}
                          </span>
                        </div>
                        <span className="font-live-score font-bold text-gray-950 text-sm shrink-0">
                          {m.teamb?.scores_full || m.teamb?.scores || '—'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] gap-2">
                      <span className="text-slate-600 font-medium truncate">
                        {m.status_note || m.equation || (isUpcoming ? m.date_start_ist : 'Full Match Details')}
                      </span>
                      <span className="text-red-600 group-hover:text-red-700 transition flex items-center gap-0.5 font-bold shrink-0">
                        Scorecard <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Blogs Section */}
        {showBlogs && (
          <section className="space-y-3.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
              <Newspaper className="w-4 h-4 text-red-600" />
              <span>Latest <span className="text-red-600">Articles</span></span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {blogs.map((blog) => (
                <a
                  key={blog.id}
                  href={blog.original_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white rounded-2xl shadow-2xs border border-gray-200/90 hover:border-red-300 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                      {blog.thumbnail_url ? (
                        <img
                          src={blog.thumbnail_url}
                          alt={blog.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-red-900 flex items-center justify-center">
                          <span className="text-white/90 text-sm font-extrabold uppercase tracking-wider">
                            {sportName}
                          </span>
                        </div>
                      )}
                      {blog.category && (
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-bold uppercase tracking-wider">
                          {blog.category}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-gray-900 text-sm sm:text-base line-clamp-2 group-hover:text-red-600 transition-colors leading-snug">
                        {blog.title}
                      </h3>
                      {blog.description && (
                        <p className="text-xs text-gray-500 mt-1.5 line-clamp-2 leading-relaxed">
                          {blog.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-4 pb-3.5 pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-red-600 font-bold">
                    <span>Read Full Story</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Videos Section */}
        {showVideos && (
          <section className="space-y-3.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
              <VideoIcon className="w-4 h-4 text-red-600" />
              <span>Video <span className="text-red-600">Highlights</span></span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {videos.map((video) => {
                const videoId = video.youtube_video_id;
                const isPlaying = playingVideoId === video.id;
                const thumbUrl =
                  video.thumbnail_url ||
                  (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '');

                return (
                  <div
                    key={video.id}
                    className="group bg-white rounded-2xl shadow-2xs border border-gray-200/90 hover:border-red-300 overflow-hidden hover:shadow-md transition-[box-shadow,border-color] duration-200 flex flex-col justify-between"
                  >
                    <div className="aspect-video overflow-hidden relative bg-slate-900">
                      {videoId && isPlaying ? (
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
                          title={video.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : videoId ? (
                        <button
                          type="button"
                          onClick={() => setPlayingVideoId(video.id)}
                          aria-label={`Play ${video.title}`}
                          className="relative w-full h-full block cursor-pointer"
                        >
                          <img
                            src={thumbUrl}
                            alt={video.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/15 transition">
                            <span className="w-11 h-11 rounded-full bg-red-600 text-white shadow-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Play className="w-4 h-4 fill-white ml-0.5" />
                            </span>
                          </div>
                        </button>
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0f172a] to-red-900 flex items-center justify-center">
                          <span className="text-white/80 text-sm font-bold">Video</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        {video.category && (
                          <span className="inline-block mb-1.5 text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-600 border border-red-200/70 px-2 py-0.5 rounded-full">
                            {video.category}
                          </span>
                        )}
                        <h3 className="font-bold text-gray-900 text-sm sm:text-base line-clamp-2 group-hover:text-red-600 transition-colors">
                          {video.title}
                        </h3>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
