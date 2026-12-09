import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Flame, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { getActiveOtherSports, getStorageUrl } from '../../services/contentService';
import type { OtherSport } from '../../types';

export default function OtherSports() {
  const [sports, setSports] = useState<OtherSport[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All Sports');
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchSports = useCallback(async () => {
    try {
      const data = await getActiveOtherSports();
      setSports(data);
    } catch (err) {
      console.error('Failed to load other sports', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSports();

    const handleUpdate = () => fetchSports();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, [fetchSports]);

  // Extract unique categories defined by admin (ignoring empty ones)
  const customCategories = useMemo(() => {
    const set = new Set<string>();
    sports.forEach((s) => {
      const cat = s.category?.trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [sports]);

  const categories = useMemo(() => {
    if (customCategories.length === 0) return ['All Sports'];
    return ['All Sports', ...customCategories];
  }, [customCategories]);

  const filteredSports = useMemo(() => {
    if (activeCategory === 'All Sports') return sports;
    return sports.filter(
      (s) => (s.category || '').toLowerCase() === activeCategory.toLowerCase()
    );
  }, [sports, activeCategory]);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const offset = direction === 'left' ? -240 : 240;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleCategorySelect = (cat: string) => {
    setActiveCategory(cat);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="py-6 sm:py-7 bg-[#f8fafc] border-y border-gray-200/80 select-none relative overflow-hidden">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 sm:gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] bg-red-600/10 text-red-600 border border-red-500/20 mb-1.5">
              <Flame className="w-3 h-3 text-red-600 fill-red-600" />
              <span>Multi-Sport Arena</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Explore Other <span className="text-red-600">Sports</span>
            </h2>
            <p className="text-gray-500 text-xs sm:text-[13px] mt-0.5 max-w-xl">
              Live tournament action, fixture schedules &amp; match centers
            </p>
          </div>

          {/* Filter Pills (Only if admin defined custom categories) & Carousel Controls */}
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
                          : 'bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 hover:text-gray-900'
                      )}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Desktop Navigation Arrows */}
            {filteredSports.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-gray-200">
                <button
                  type="button"
                  onClick={() => scroll('left')}
                  aria-label="Previous sport"
                  className="w-7 h-7 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 shadow-2xs hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95"
                >
                  <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={() => scroll('right')}
                  aria-label="Next sport"
                  className="w-7 h-7 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 shadow-2xs hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-all active:scale-95"
                >
                  <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sport Circles Carousel Track */}
        <div className="relative group/track">
          {loading ? (
            <div className="flex items-start gap-4 sm:gap-6 overflow-hidden py-2 px-1">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={i}
                  className="flex-shrink-0 w-[96px] sm:w-[116px] md:w-[126px] flex flex-col items-center gap-2.5 animate-pulse"
                >
                  <div className="w-[84px] h-[84px] sm:w-[104px] sm:h-[104px] md:w-[114px] md:h-[114px] rounded-full bg-gray-200 border border-gray-300" />
                  <div className="h-3.5 w-16 bg-gray-200 rounded" />
                </div>
              ))}
            </div>
          ) : filteredSports.length === 0 ? (
            <div className="py-7 text-center bg-white rounded-xl border border-dashed border-gray-300">
              <p className="text-gray-500 text-xs sm:text-sm">
                {sports.length === 0 ? 'No sports added yet.' : 'No sports available in this category.'}
              </p>
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="flex items-start gap-4 sm:gap-6 overflow-x-auto scrollbar-hide py-2 px-1 scroll-smooth snap-x snap-mandatory"
            >
              {filteredSports.map((sport) => {
                const imgUrl = sport.image ? getStorageUrl('tournaments', sport.image) : '';
                const showImage = Boolean(imgUrl) && !brokenImageIds[sport.id];
                const targetHref = sport.redirect_url || `/sports/${sport.slug || ''}`;
                const isExternal = /^https?:\/\//i.test(targetHref);
                const itemClassName =
                  'flex-shrink-0 snap-start w-[96px] sm:w-[116px] md:w-[126px] flex flex-col items-center text-center group';

                const itemInner = (
                  <>
                    <div className="w-[84px] h-[84px] sm:w-[104px] sm:h-[104px] md:w-[114px] md:h-[114px] rounded-full overflow-hidden border-2 border-gray-200 group-hover:border-red-500 shadow-xs group-hover:shadow-md transition-[border-color,box-shadow] duration-200 bg-gray-100 flex items-center justify-center">
                      {showImage ? (
                        <img
                          src={imgUrl}
                          alt={sport.name}
                          width={114}
                          height={114}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-108"
                          loading="lazy"
                          decoding="async"
                          onError={() => {
                            setBrokenImageIds((prev) => ({ ...prev, [sport.id]: true }));
                          }}
                        />
                      ) : (
                        <Compass className="w-7 h-7 sm:w-8 sm:h-8 text-gray-400 group-hover:text-red-500 transition-colors" />
                      )}
                    </div>
                    <h3 className="text-[13px] sm:text-sm font-bold text-gray-800 group-hover:text-red-600 transition-colors mt-2.5 leading-tight line-clamp-1 w-full">
                      {sport.name}
                    </h3>
                  </>
                );

                return isExternal ? (
                  <a
                    key={sport.id}
                    href={targetHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={itemClassName}
                  >
                    {itemInner}
                  </a>
                ) : (
                  <Link key={sport.id} to={targetHref} className={itemClassName}>
                    {itemInner}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile Carousel Action Footer */}
        {filteredSports.length > 0 && (
          <div className="flex sm:hidden items-center justify-between pt-2.5 mt-1">
            <p className="text-[11px] text-gray-500 font-medium">
              Showing <span className="font-bold text-gray-800">{filteredSports.length}</span> sports
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scroll('left')}
                aria-label="Previous sport"
                className="w-7 h-7 rounded-full bg-white border border-gray-200 text-gray-700 flex items-center justify-center active:scale-95 shadow-2xs"
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                aria-label="Next sport"
                className="w-7 h-7 rounded-full bg-white border border-gray-200 text-gray-700 flex items-center justify-center active:scale-95 shadow-2xs"
              >
                <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
