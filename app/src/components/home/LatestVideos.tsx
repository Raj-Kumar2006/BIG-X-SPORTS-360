import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Play } from 'lucide-react';
import { getActiveVideos } from '../../services/contentService';
import { cn } from '../../lib/utils';
import type { Video } from '../../types';

export default function LatestVideos() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All Videos');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchVideos = useCallback(async () => {
    try {
      const data = await getActiveVideos();
      setVideos(data || []);
    } catch (err) {
      console.error('Failed to fetch videos', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos();

    const handleUpdate = () => fetchVideos();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, [fetchVideos]);

  // Dynamically extract categories from admin-created videos
  const dynamicCategories = useMemo(() => {
    const set = new Set<string>();
    videos.forEach((v) => {
      const cat = v.category?.trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [videos]);

  const categories = useMemo(() => {
    if (dynamicCategories.length === 0) return ['All Videos'];
    return ['All Videos', ...dynamicCategories];
  }, [dynamicCategories]);

  // Filter videos based on selected category
  const filteredVideos = useMemo(() => {
    if (activeCategory === 'All Videos') return videos;
    return videos.filter(
      (v) => (v.category || '').toLowerCase() === activeCategory.toLowerCase()
    );
  }, [videos, activeCategory]);

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const amount = 240;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  };

  const handleCategorySelect = (cat: string) => {
    setActiveCategory(cat);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="py-6 sm:py-7 bg-[#f8fafc] border-t border-gray-200/80 select-none relative overflow-hidden">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 sm:gap-3 mb-4">
          <div>
            {/* YouTube Wire Badge */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] bg-red-600/10 text-red-600 border border-red-500/20 mb-1.5">
              <svg className="w-3 h-3 fill-red-600 shrink-0" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              <span>Official YouTube Highlights</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Latest Videos <span className="text-red-600">&amp; Highlights</span>
            </h2>
            <p className="text-gray-500 text-xs sm:text-[13px] mt-0.5 max-w-xl">
              Match finishes, tactical reviews &amp; tournament highlights
            </p>
          </div>

          {/* Filter Pills (Dynamically Managed from Admin) */}
          {categories.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-0.5">
              {categories.map((cat) => {
                const isActive = activeCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategorySelect(cat)}
                    className={cn(
                      'px-2.5 py-1 sm:px-3 sm:py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0',
                      isActive
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 hover:text-gray-900'
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Video Cards Slider */}
        {loading ? (
          <div className="flex gap-3 sm:gap-3.5 overflow-hidden pb-2 select-none">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="w-[215px] sm:w-[240px] bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs animate-pulse flex flex-col justify-between shrink-0"
              >
                <div className="aspect-video bg-gray-200" />
                <div className="p-2.5 sm:p-3 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-full" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <div className="h-2.5 bg-gray-100 rounded w-12" />
                    <div className="h-2.5 bg-gray-100 rounded w-16" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="py-7 text-center bg-white rounded-xl border border-dashed border-gray-300">
            <svg className="w-7 h-7 text-gray-400 mx-auto mb-1.5 fill-current" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <p className="text-gray-600 font-semibold text-xs sm:text-sm">No videos found in {activeCategory}</p>
            <p className="text-gray-400 text-[11px] mt-0.5">Select another category or view all videos.</p>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory scroll-smooth"
          >
            {filteredVideos.map((video) => {
              const videoId = video.youtube_video_id;
              const isPlaying = playingId === video.id;
              const thumbUrl =
                video.thumbnail_url ||
                (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '');

              return (
                <div
                  key={video.id}
                  className="w-[215px] sm:w-[240px] bg-white rounded-xl border border-gray-200/90 hover:border-gray-300 hover:-translate-y-0.5 overflow-hidden shadow-2xs hover:shadow-md transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between shrink-0 snap-start group"
                >
                  {/* Lightweight Click-to-Play YouTube Thumbnail / Embed */}
                  <div className="relative aspect-video bg-gray-900 overflow-hidden">
                    {videoId && isPlaying ? (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
                        title={video.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : videoId ? (
                      <button
                        type="button"
                        onClick={() => setPlayingId(video.id)}
                        aria-label={`Play ${video.title}`}
                        className="relative w-full h-full block cursor-pointer group/play"
                      >
                        <img
                          src={thumbUrl}
                          alt={video.title}
                          width={235}
                          height={132}
                          className="w-full h-full object-cover group-hover/play:scale-105 transition-transform duration-300"
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="absolute inset-0 bg-black/20 group-hover/play:bg-black/10 transition-colors flex items-center justify-center">
                          <span className="w-9 h-9 rounded-full bg-red-600/95 text-white shadow-md flex items-center justify-center group-hover/play:scale-110 transition-transform">
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </span>
                        </div>
                      </button>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-900 text-gray-500 text-xs">
                        Video unavailable
                      </div>
                    )}
                  </div>

                  {/* Title & Category Info */}
                  <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between bg-white">
                    <div>
                      {video.category && (
                        <div className="mb-1">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-red-600/10 text-red-600 border border-red-500/20">
                            {video.category}
                          </span>
                        </div>
                      )}
                      <h4 className="font-bold text-gray-900 text-xs leading-snug line-clamp-2 group-hover:text-red-600 transition-colors">
                        {video.title}
                      </h4>
                      {video.description && video.description.trim() !== video.title.trim() && (
                        <p className="text-gray-500 text-[10px] sm:text-[11px] mt-1 line-clamp-1">
                          {video.description}
                        </p>
                      )}
                    </div>

                    {/* Official YouTube Footer Link */}
                    <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-[10px]">
                      <div className="flex items-center gap-1 text-gray-600 font-semibold">
                        <svg className="w-3 h-3 fill-red-600 shrink-0" viewBox="0 0 24 24">
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                        </svg>
                        <span>YouTube</span>
                      </div>

                      <a
                        href={video.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-600 hover:text-red-700 font-bold inline-flex items-center gap-1 group/link"
                      >
                        <span>Watch</span>
                        <ExternalLink className="w-2.5 h-2.5 group-hover/link:translate-x-0.5 transition-transform" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Centered Channel Action Button & Left/Right Scroll Arrows */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 mt-3.5 pt-0.5">
          {filteredVideos.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}

          <a
            href="https://www.youtube.com/@bigxsports360"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-1.5 sm:px-4 sm:py-1.5 rounded-full bg-white hover:bg-red-50/70 border border-gray-200 hover:border-red-300 text-[11px] sm:text-xs font-extrabold text-red-600 hover:text-red-700 inline-flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <svg className="w-3.5 h-3.5 fill-red-600 shrink-0" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span>Visit YouTube Channel</span>
            <span className="shrink-0">→</span>
          </a>

          {filteredVideos.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Scroll right"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
