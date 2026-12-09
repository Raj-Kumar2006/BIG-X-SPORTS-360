import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Newspaper, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getPublishedBlogs } from '../../services/contentService';
import { cn } from '../../lib/utils';
import type { Blog } from '../../types';

export default function LatestBlogs() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All Stories');
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchBlogs = useCallback(async () => {
    try {
      const data = await getPublishedBlogs();
      setBlogs(data || []);
    } catch (err) {
      console.error('Failed to fetch blogs', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlogs();

    const handleUpdate = () => fetchBlogs();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, [fetchBlogs]);

  // Dynamically extract categories from admin-created blogs
  const dynamicCategories = useMemo(() => {
    const set = new Set<string>();
    blogs.forEach((b) => {
      const cat = b.category?.trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [blogs]);

  const categories = useMemo(() => {
    if (dynamicCategories.length === 0) return ['All Stories'];
    return ['All Stories', ...dynamicCategories];
  }, [dynamicCategories]);

  // Filter blogs based on selected category
  const filteredBlogs = useMemo(() => {
    if (activeCategory === 'All Stories') return blogs;
    return blogs.filter(
      (b) => (b.category || '').toLowerCase() === activeCategory.toLowerCase()
    );
  }, [blogs, activeCategory]);

  const displayBlogs = filteredBlogs.slice(0, 12);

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
    <section className="py-6 sm:py-7 bg-white select-none relative overflow-hidden">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 sm:gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] bg-red-600/10 text-red-600 border border-red-500/20 mb-1.5">
              <Newspaper className="w-3 h-3 text-red-600" />
              <span>Sports &amp; Cricket Wire</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Latest Blogs <span className="text-red-600">&amp; News</span>
            </h2>
            <p className="text-gray-500 text-xs sm:text-[13px] mt-0.5 max-w-xl">
              Match analysis, tournament updates &amp; breaking stories
            </p>
          </div>

          {/* Filter Pills & Desktop Navigation Controls */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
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
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200/80 hover:text-gray-900'
                      )}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Desktop Navigation Arrows */}
            {displayBlogs.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-gray-200">
                <button
                  type="button"
                  onClick={() => scroll('left')}
                  aria-label="Previous articles"
                  className="w-7 h-7 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 shadow-2xs hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={() => scroll('right')}
                  aria-label="Next articles"
                  className="w-7 h-7 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 shadow-2xs hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95"
                >
                  <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Blog Cards Horizontal Slider Track */}
        {loading ? (
          <div className="flex gap-3 sm:gap-3.5 overflow-hidden pb-2 select-none">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="w-[210px] sm:w-[235px] bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs animate-pulse flex flex-col justify-between shrink-0"
              >
                <div className="aspect-[16/9] bg-gray-200" />
                <div className="p-2.5 sm:p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="h-3 bg-gray-200 rounded w-full" />
                    <div className="h-3 bg-gray-200 rounded w-3/4" />
                    <div className="h-2.5 bg-gray-100 rounded w-full mt-1" />
                  </div>
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <div className="h-2.5 bg-gray-100 rounded w-14" />
                    <div className="h-2.5 bg-gray-100 rounded w-12" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : displayBlogs.length === 0 ? (
          <div className="py-7 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <Newspaper className="h-7 w-7 text-gray-400 mx-auto mb-1.5" />
            <p className="text-gray-600 font-semibold text-xs sm:text-sm">No articles found in {activeCategory}</p>
            <p className="text-gray-400 text-[11px] mt-0.5">Select another category or view all stories.</p>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory scroll-smooth"
          >
            {displayBlogs.map((blog) => {
              const formattedDate = blog.published_at
                ? new Date(blog.published_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Recent';

              return (
                <article
                  key={blog.id}
                  className="w-[210px] sm:w-[235px] shrink-0 snap-start bg-white rounded-xl border border-gray-200/90 hover:border-gray-300 shadow-2xs hover:shadow-md transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between group overflow-hidden hover:-translate-y-0.5"
                >
                  {/* Compact 16:9 Thumbnail Container */}
                  <div className="relative aspect-[16/9] bg-gray-900 overflow-hidden">
                    <img
                      src={
                        blog.thumbnail_url ||
                        'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=600&auto=format&fit=crop'
                      }
                      alt={blog.title}
                      width={235}
                      height={132}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=600&auto=format&fit=crop';
                      }}
                    />

                    {/* Subtle Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

                    {/* Category Pill Tag (from Admin) */}
                    {blog.category && (
                      <span className="absolute top-2 left-2 bg-black/80 border border-white/15 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                        {blog.category}
                      </span>
                    )}
                  </div>

                  {/* Body Content - Compact Padding */}
                  <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between bg-white">
                    <div>
                      {/* Date Only */}
                      <div className="flex items-center gap-1 text-[10px] text-gray-400 font-medium mb-1">
                        <Calendar className="w-2.5 h-2.5 text-red-500 shrink-0" />
                        <span>{formattedDate}</span>
                      </div>

                      {/* Title */}
                      <h3 className="font-bold text-gray-900 text-xs leading-snug line-clamp-2 group-hover:text-red-600 transition-colors">
                        <a
                          href={blog.original_url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline focus:outline-none"
                        >
                          {blog.title}
                        </a>
                      </h3>

                      {/* Single-line Short Description */}
                      {blog.description && blog.description.trim() !== blog.title.trim() && (
                        <p className="text-gray-500 text-[10px] sm:text-[11px] mt-1 line-clamp-1">
                          {blog.description}
                        </p>
                      )}
                    </div>

                    {/* Compact Card Footer */}
                    <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-gray-400 uppercase tracking-wider">
                        Big X Wire
                      </span>

                      <a
                        href={blog.original_url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-600 hover:text-red-700 font-bold inline-flex items-center gap-1 group/btn"
                      >
                        <span>Read Story</span>
                        <ArrowRight className="w-2.5 h-2.5 transition-transform group-hover/btn:translate-x-0.5" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Centered View All Action & Left/Right Scroll Arrows */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 mt-3.5 pt-0.5">
          {displayBlogs.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}

          <Link
            to="/sports/cricket"
            className="px-3.5 py-1.5 sm:px-4 sm:py-1.5 rounded-full bg-white hover:bg-red-50/70 border border-gray-200 hover:border-red-300 text-[11px] sm:text-xs font-extrabold text-red-600 hover:text-red-700 inline-flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <span>View All Articles &amp; Stories</span>
            <span className="shrink-0">→</span>
          </Link>

          {displayBlogs.length > 0 && (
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

