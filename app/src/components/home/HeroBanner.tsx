import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getActiveBanners, getStorageUrl } from '../../services/contentService';
import type { Banner } from '../../types';

export default function HeroBanner() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchBanners = useCallback(() => {
    getActiveBanners()
      .then((data) => {
        const active = data || [];
        setBanners(active);
        setCurrent((prev) => (active.length > 0 && prev >= active.length ? 0 : prev));
      })
      .catch((err) => {
        console.warn('HeroBanner fetch error:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchBanners();

    const handleUpdate = () => fetchBanners();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, [fetchBanners]);

  const total = banners.length;

  const next = useCallback(() => {
    if (total <= 1) return;
    setCurrent((prev) => (prev + 1) % total);
  }, [total]);

  const prev = useCallback(() => {
    if (total <= 1) return;
    setCurrent((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Auto slide progression every 6s
  useEffect(() => {
    if (total <= 1) return;
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [next, total]);

  // Skeleton while loading to eliminate layout shift
  if (loading) {
    return (
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 mt-2 sm:mt-3.5 select-none">
        <div className="w-full h-[145px] sm:h-[205px] md:h-[260px] lg:h-[290px] xl:h-[345px] 2xl:h-[390px] rounded-xl sm:rounded-2xl bg-gradient-to-r from-gray-900 via-[#0d1627] to-gray-900 animate-pulse border border-gray-800 flex items-center justify-center">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
            <span>Loading Featured Banner...</span>
          </div>
        </div>
      </div>
    );
  }

  // If no active banners exist (e.g. deleted from admin), DO NOT render the banner card!
  if (total === 0) {
    return null;
  }

  const currentBanner = banners[current];
  const resolveBannerUrl = (path?: string | null) => {
    const clean = path?.trim();
    if (!clean) return '';
    if (clean.startsWith('http') || clean.startsWith('/') || clean.startsWith('data:')) {
      return clean;
    }
    return getStorageUrl('banners', clean);
  };

  const imageUrl = resolveBannerUrl(currentBanner?.image_path);
  const mobileImageUrl = resolveBannerUrl(currentBanner?.mobile_image_path);
  const hasSeparateMobile = Boolean(mobileImageUrl);

  const targetLink = currentBanner?.target_url || '';

  const BannerWrapper = targetLink ? 'a' : 'div';
  const wrapperProps = targetLink
    ? {
        href: targetLink,
        target: targetLink.startsWith('http') ? '_blank' : undefined,
        rel: targetLink.startsWith('http') ? 'noopener noreferrer' : undefined,
      }
    : {};

  return (
    <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 mt-2 sm:mt-3.5 select-none">
      {/* Outer Rounded Hero Banner Card - supports dedicated Desktop + Mobile artworks */}
      <div className="relative rounded-xl sm:rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow bg-[#070d19] group">
        <BannerWrapper
          {...wrapperProps}
          className={`block w-full ${
            hasSeparateMobile
              ? 'h-[175px] sm:h-[225px]'
              : 'h-[145px] sm:h-[205px]'
          } md:h-[260px] lg:h-[290px] xl:h-[345px] 2xl:h-[390px] overflow-hidden ${targetLink ? 'cursor-pointer' : ''}`}
        >
          {imageUrl || mobileImageUrl ? (
            <picture className="block w-full h-full">
              {mobileImageUrl && (
                <source media="(max-width: 767px)" srcSet={mobileImageUrl} />
              )}
              <img
                src={imageUrl || mobileImageUrl}
                alt="Promotional Banner"
                fetchPriority="high"
                loading="eager"
                className={`w-full h-full object-cover ${
                  hasSeparateMobile
                    ? 'object-center'
                    : 'object-[8%_center] sm:object-[15%_center] md:object-center'
                } block select-none`}
                decoding="async"
              />
            </picture>
          ) : (
            <div className="w-full h-full bg-slate-800 flex items-center justify-center text-gray-400 text-xs sm:text-sm">
              No banner image uploaded
            </div>
          )}
        </BannerWrapper>

        {/* Left Circular Navigation Arrow (only if > 1 slide) */}
        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              prev();
            }}
            aria-label="Previous slide"
            className="absolute left-1.5 sm:left-4 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-10 sm:h-10 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center cursor-pointer transition-[opacity,transform,background-color] duration-200 z-30 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 shadow-md active:scale-95"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-6 sm:h-6" />
          </button>
        )}

        {/* Right Circular Navigation Arrow (only if > 1 slide) */}
        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              next();
            }}
            aria-label="Next slide"
            className="absolute right-1.5 sm:right-4 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-10 sm:h-10 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center cursor-pointer transition-[opacity,transform,background-color] duration-200 z-30 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 shadow-md active:scale-95"
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-6 sm:h-6" />
          </button>
        )}

        {/* Dot Carousel Indicators (only if > 1 slide) */}
        {total > 1 && (
          <div className="absolute bottom-1.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full bg-black/60">
            {Array.from({ length: total }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrent(idx);
                }}
                aria-label={`Go to slide ${idx + 1}`}
                className={`rounded-full transition-all cursor-pointer ${
                  current === idx
                    ? 'w-3.5 sm:w-5 h-1.5 sm:h-2 bg-red-600'
                    : 'w-1.5 sm:w-2 h-1.5 sm:h-2 bg-white/60 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
