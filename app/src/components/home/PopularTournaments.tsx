import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getActiveTournaments, getStorageUrl } from '../../services/contentService';
import { cn } from '../../lib/utils';
import type { Tournament } from '../../types';

interface PopularCard {
  id: string | number;
  title: string;
  image: string;
  url: string;
  category?: string;
}

const resolveTournamentImage = (imagePath?: string): string => {
  const trimmed = imagePath?.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return getStorageUrl('tournaments', trimmed);
};

export default function PopularTournaments() {
  const [dbTournaments, setDbTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchTournaments = () => {
    getActiveTournaments()
      .then((data) => {
        setDbTournaments(data || []);
      })
      .catch((err) => {
        console.warn('PopularTournaments fetch error:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTournaments();

    const handleUpdate = () => fetchTournaments();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const offset = direction === 'left' ? -220 : 220;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Build tournament cards strictly from database records (no manual fallback posters)
  const allCards = useMemo<PopularCard[]>(() => {
    return dbTournaments
      .map((t) => ({
        id: t.id,
        title: t.title,
        image: resolveTournamentImage(t.image_path),
        url: t.redirect_url || '/sports/cricket',
        category: t.category || 'Cricket',
      }))
      .filter((card) => Boolean(card.image));
  }, [dbTournaments]);

  // Derive unique categories dynamically
  const categories = useMemo(() => {
    const set = new Set<string>();
    allCards.forEach((c) => {
      if (c.category?.trim()) {
        set.add(c.category.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [allCards]);

  // Filter cards based on selected filter
  const filteredCards = useMemo(() => {
    if (activeCategory === 'All') return allCards;
    return allCards.filter(
      (c) => (c.category || 'Cricket').toLowerCase() === activeCategory.toLowerCase()
    );
  }, [allCards, activeCategory]);

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="py-6 sm:py-7 bg-white select-none border-t border-gray-100">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 mb-4">
          <div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Popular <span className="text-red-600">Tournaments</span>
            </h2>
            <p className="text-gray-500 text-xs sm:text-[13px] mt-0.5">
              Explore major international tournaments, leagues and series
            </p>
          </div>

          {/* Filter Pills / Tabs */}
          {categories.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-0.5">
              {categories.map((cat) => {
                const isActive = activeCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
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
        </div>

        {/* Compact Horizontal Tournament Posters Carousel */}
        <div className="relative group">
          {/* Posters Scroll Track */}
          {loading ? (
            <div className="flex items-center gap-2.5 sm:gap-3.5 overflow-hidden py-1 px-0.5 select-none">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="flex-shrink-0 w-[170px] sm:w-[195px] md:w-[210px] aspect-[2.05/1] rounded-xl overflow-hidden border border-gray-200/90 bg-gray-100 shadow-xs animate-pulse"
                >
                  <div className="w-full h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200" />
                </div>
              ))}
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="py-6 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <p className="text-gray-500 text-xs sm:text-sm">
                {allCards.length === 0
                  ? 'No tournaments added yet.'
                  : `No tournaments found for ${activeCategory}.`}
              </p>
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="flex items-center gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-hide py-1 px-0.5 scroll-smooth"
            >
              {filteredCards.map((card) => {
                const isExternal = /^https?:\/\//i.test(card.url);
                const cardClassName =
                  'flex-shrink-0 w-[170px] sm:w-[195px] md:w-[210px] aspect-[2.05/1] rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 border border-gray-200/90 bg-white group block relative';
                const cardImg = (
                  <img
                    src={card.image}
                    alt={card.title}
                    width={210}
                    height={102}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                );

                return isExternal ? (
                  <a
                    key={card.id}
                    href={card.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cardClassName}
                  >
                    {cardImg}
                  </a>
                ) : (
                  <Link key={card.id} to={card.url} className={cardClassName}>
                    {cardImg}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Centered View All Action Button & Left/Right Scroll Arrows */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 mt-3.5 pt-0.5">
          {filteredCards.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-[background-color,border-color,color,transform] active:scale-95 shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}

          <Link
            to="/sports/cricket"
            className="px-3.5 py-1.5 sm:px-4 sm:py-1.5 rounded-full bg-white hover:bg-red-50/70 border border-gray-200 hover:border-red-300 text-[11px] sm:text-xs font-extrabold text-red-600 hover:text-red-700 inline-flex items-center gap-1.5 transition-[background-color,border-color,color,transform] shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <span>View All Tournaments</span>
            <span className="shrink-0">→</span>
          </Link>

          {filteredCards.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Scroll right"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-[background-color,border-color,color,transform] active:scale-95 shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
