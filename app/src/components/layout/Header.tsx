import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Menu,
  ChevronRight,
  Flame,
  Trophy,
  Globe,
  Sparkles,
  Video,
  Radio,
  Newspaper,
  Loader2,
  Calendar,
  ArrowUpRight,
  Award,
  Flag,
  Users,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { getAllMatches } from '../../services/cricketApi';
import {
  getActiveTournaments,
  getPublishedBlogs,
  getActiveOtherSports,
  getActiveVideos,
} from '../../services/contentService';
import TeamFlag from '../common/TeamFlag';

// Navigation Menu
const navLinks = [
  { label: 'Cricket', href: '/', icon: Flame },
  { label: 'IPL', href: '/sports/ipl', icon: Trophy },
  { label: 'International', href: '/sports/international', icon: Globe },
  { label: 'BBL', href: '/sports/bbl', icon: Sparkles },
  { label: 'Series', href: '/series', icon: Calendar },
  { label: 'Rankings', href: '/rankings', icon: Award },
  { label: 'Teams', href: '/teams', icon: Flag },
  { label: 'Players', href: '/players', icon: Users },
];

export default function Header() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [allMatches, setAllMatches] = useState<any[]>([]);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [otherSports, setOtherSports] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const lastFetchedAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close mobile drawer and search popup on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close search popup on click/tap outside (pointerdown works cleanly on touch & mouse)
  useEffect(() => {
    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      const insideHeaderSearch = searchContainerRef.current?.contains(target);
      if (!insideHeaderSearch) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside);
  }, []);

  // Fetch search data with automatic retry on empty/stale index
  const loadSearchData = useCallback(async (force = false) => {
    const isFresh = Date.now() - lastFetchedAtRef.current < 60000;
    if (!force && dataLoaded && isFresh && allMatches.length > 0) return;
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    setIsLoadingSearch(true);
    try {
      const [matchesRes, tournsRes, blogsRes, sportsRes, videosRes] = await Promise.allSettled([
        getAllMatches(),
        getActiveTournaments(),
        getPublishedBlogs(),
        getActiveOtherSports(),
        getActiveVideos(),
      ]);

      let loadedAnything = false;
      if (matchesRes.status === 'fulfilled') {
        const items = matchesRes.value?.items || [];
        if (items.length > 0 || !dataLoaded) {
          setAllMatches(items);
        }
        if (items.length > 0) loadedAnything = true;
      }
      if (tournsRes.status === 'fulfilled') {
        setTournaments(tournsRes.value || []);
        loadedAnything = true;
      }
      if (blogsRes.status === 'fulfilled') {
        setBlogs(blogsRes.value || []);
        loadedAnything = true;
      }
      if (sportsRes.status === 'fulfilled') {
        setOtherSports(sportsRes.value || []);
        loadedAnything = true;
      }
      if (videosRes.status === 'fulfilled') {
        setVideos(videosRes.value || []);
        loadedAnything = true;
      }

      if (loadedAnything) {
        lastFetchedAtRef.current = Date.now();
        setDataLoaded(true);
      }
    } catch (err) {
      console.error('Failed to load search index:', err);
    } finally {
      inFlightRef.current = false;
      setIsLoadingSearch(false);
    }
  }, [dataLoaded, allMatches.length]);

  // Pre-load on mount + keep in sync when admin edits content
  useEffect(() => {
    const timer = setTimeout(() => {
      loadSearchData();
    }, 1000);

    const handleContentUpdated = () => loadSearchData(true);
    window.addEventListener('bigx_content_updated', handleContentUpdated);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('bigx_content_updated', handleContentUpdated);
    };
  }, [loadSearchData]);

  // Filtered Results (multi-word token match across all content types)
  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { matches: [], categories: [], blogs: [], videos: [], totalCount: 0 };

    const tokens = q.split(/\s+/).filter(Boolean);
    const matchesAllTokens = (text: string) => {
      const normalized = text.toLowerCase();
      return tokens.every((t) => normalized.includes(t));
    };

    // 1. Matches filter
    const matches = allMatches
      .filter((m) => {
        const compTitle =
          typeof m.competition === 'string' ? m.competition : m.competition?.title || '';
        const haystack = [
          m.title,
          m.short_title,
          m.subtitle,
          m.teama?.name,
          m.teama?.short_name,
          m.teamb?.name,
          m.teamb?.short_name,
          compTitle,
          m.venue?.name,
          m.venue?.location,
          m.status_note,
        ]
          .filter(Boolean)
          .join(' ');
        return matchesAllTokens(haystack);
      })
      .slice(0, 6);

    // 2. Categories, Tournaments & Other Sports filter
    const matchedNav = navLinks.filter((l) => matchesAllTokens(l.label));
    const matchedTourns = tournaments
      .filter((t) => matchesAllTokens(`${t.title || ''} ${t.category || ''}`))
      .map((t) => ({
        label: t.title,
        href: t.redirect_url || `/sports/${(t.category || 'cricket').toLowerCase().replace(/\s+/g, '-')}`,
        icon: Trophy,
      }));
    const matchedSports = otherSports
      .filter((s) => matchesAllTokens(`${s.name || ''} ${s.leagues || ''} ${s.category || ''}`))
      .map((s) => ({
        label: s.name,
        href: s.redirect_url || `/sports/${s.slug || 'other-sports'}`,
        icon: Flame,
      }));

    const categories = [...matchedNav, ...matchedTourns, ...matchedSports].slice(0, 5);

    // 3. Blogs & Stories filter
    const matchedBlogs = blogs
      .filter((b) => matchesAllTokens(`${b.title || ''} ${b.category || ''} ${b.description || ''}`))
      .slice(0, 4);

    // 4. Videos filter
    const matchedVideos = videos
      .filter((v) => matchesAllTokens(`${v.title || ''} ${v.category || ''}`))
      .slice(0, 3);

    const totalCount =
      matches.length + categories.length + matchedBlogs.length + matchedVideos.length;

    return {
      matches,
      categories,
      blogs: matchedBlogs,
      videos: matchedVideos,
      totalCount,
    };
  }, [searchQuery, allMatches, tournaments, otherSports, blogs, videos]);

  const navigateOrOpen = (href: string) => {
    if (!href) return;
    if (/^https?:\/\//i.test(href)) {
      window.open(href, '_blank', 'noopener,noreferrer');
    } else {
      navigate(href);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    if (filteredResults.matches.length > 0) {
      navigate(`/match/${filteredResults.matches[0].match_id}`);
      setSearchQuery('');
      setIsSearchOpen(false);
    } else if (filteredResults.categories.length > 0) {
      navigateOrOpen(filteredResults.categories[0].href);
      setSearchQuery('');
      setIsSearchOpen(false);
    } else if (filteredResults.blogs.length > 0 && filteredResults.blogs[0].original_url) {
      window.open(filteredResults.blogs[0].original_url, '_blank', 'noopener,noreferrer');
      setSearchQuery('');
      setIsSearchOpen(false);
    } else if (filteredResults.videos.length > 0 && filteredResults.videos[0].youtube_url) {
      window.open(filteredResults.videos[0].youtube_url, '_blank', 'noopener,noreferrer');
      setSearchQuery('');
      setIsSearchOpen(false);
    }

    setIsMobileMenuOpen(false);
  };

  const handleSelectMatch = (matchId: number | string) => {
    navigate(`/match/${matchId}`);
    setSearchQuery('');
    setIsSearchOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleSelectCategory = (href: string) => {
    navigateOrOpen(href);
    setSearchQuery('');
    setIsSearchOpen(false);
    setIsMobileMenuOpen(false);
  };

  // Render search results content (reused for mobile/desktop header popover & drawer)
  const renderSearchResults = () => {
    if (!searchQuery.trim()) {
      return (
        <div className="p-3.5">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-2">
            Quick Search
          </span>
          <div className="flex flex-wrap gap-1.5">
            {['India', 'IPL', 'Australia', 'BBL', 'Football', 'Cricket'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setSearchQuery(chip);
                  setIsSearchOpen(true);
                  loadSearchData();
                  searchInputRef.current?.focus();
                }}
                className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-red-50 hover:text-red-600 text-gray-700 text-xs font-semibold transition cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (isLoadingSearch && allMatches.length === 0 && blogs.length === 0 && tournaments.length === 0) {
      return (
        <div className="p-7 text-center text-gray-500">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-red-600 mb-2" />
          <p className="text-xs font-semibold">Searching matches &amp; sports...</p>
        </div>
      );
    }

    if (filteredResults.totalCount === 0) {
      return (
        <div className="p-5 text-center">
          <div className="w-9 h-9 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-2">
            <Search className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-gray-800">
            No results found for "{searchQuery}"
          </p>
          <p className="text-[11px] text-gray-400 mt-1">
            Try a team name, series, sport, or video title
          </p>

          {/* Quick Suggestions Chips */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3 pt-3 border-t border-gray-100">
            {['India', 'Australia', 'IPL', 'Cricket', 'BBL'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setSearchQuery(chip);
                  loadSearchData(true);
                  searchInputRef.current?.focus();
                }}
                className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-red-50 hover:text-red-600 text-gray-600 text-[11px] font-semibold transition cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="p-2 space-y-3 divide-y divide-gray-100 max-h-[420px] overflow-y-auto">
        {/* Section 1: Matches */}
        {filteredResults.matches.length > 0 && (
          <div className="pt-1 first:pt-0">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block px-2.5 py-1">
              Live & Upcoming Matches ({filteredResults.matches.length})
            </span>
            <div className="space-y-1 mt-1">
              {filteredResults.matches.map((m) => {
                const isLive = m.is_live || m.status === 3;
                const isUpcoming = m.is_upcoming || m.status === 1;
                const isCompleted = m.status === 2;

                return (
                  <button
                    key={m.match_id}
                    type="button"
                    onClick={() => handleSelectMatch(m.match_id)}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-red-50/60 group transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      {/* Competition Title */}
                      <p className="text-[10px] text-gray-400 font-semibold truncate mb-1">
                        {typeof m.competition === 'string'
                          ? m.competition
                          : m.competition?.title || m.subtitle || 'Cricket Match'}
                      </p>

                      {/* Teams Row */}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TeamFlag
                            teamName={m.teama?.name}
                            shortName={m.teama?.short_name}
                            logoUrl={m.teama?.logo_url}
                            size="sm"
                          />
                          <span className="text-xs font-bold text-gray-900 group-hover:text-red-600 transition-colors truncate">
                            {m.teama?.short_name || m.teama?.name || 'Team A'}
                          </span>
                        </div>

                        <span className="text-[11px] text-gray-400 font-bold shrink-0">vs</span>

                        <div className="flex items-center gap-1.5 min-w-0">
                          <TeamFlag
                            teamName={m.teamb?.name}
                            shortName={m.teamb?.short_name}
                            logoUrl={m.teamb?.logo_url}
                            size="sm"
                          />
                          <span className="text-xs font-bold text-gray-900 group-hover:text-red-600 transition-colors truncate">
                            {m.teamb?.short_name || m.teamb?.name || 'Team B'}
                          </span>
                        </div>
                      </div>

                      {/* Match Status Note */}
                      {m.status_note && (
                        <p className="text-[10px] text-gray-500 mt-1 truncate font-medium">
                          {m.status_note}
                        </p>
                      )}
                    </div>

                    {/* Status Badge */}
                    <div className="shrink-0 flex items-center gap-1.5">
                      {isLive && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-600 font-extrabold text-[10px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                          LIVE
                        </span>
                      )}
                      {isUpcoming && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold text-[10px] flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Upcoming
                        </span>
                      )}
                      {isCompleted && (
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-bold text-[10px]">
                          Result
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-red-600 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 2: Tournaments & Sports */}
        {filteredResults.categories.length > 0 && (
          <div className="pt-2">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block px-2.5 py-1">
              Tournaments & Categories
            </span>
            <div className="space-y-1 mt-1">
              {filteredResults.categories.map((c, i) => {
                const Icon = c.icon || Trophy;
                return (
                  <button
                    key={`${c.label}-${i}`}
                    type="button"
                    onClick={() => handleSelectCategory(c.href)}
                    className="w-full text-left p-2 rounded-xl hover:bg-gray-100 group transition-all flex items-center justify-between gap-2.5 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0 group-hover:bg-red-600 group-hover:text-white transition-colors">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-gray-900 group-hover:text-red-600 transition-colors truncate">
                        {c.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-400 font-semibold px-2 py-0.5 rounded-full bg-gray-50 group-hover:bg-red-50 group-hover:text-red-600 transition-colors shrink-0">
                      View Hub →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3: News & Articles */}
        {filteredResults.blogs.length > 0 && (
          <div className="pt-2">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block px-2.5 py-1">
              Latest Sports Stories
            </span>
            <div className="space-y-1 mt-1">
              {filteredResults.blogs.map((b) => (
                <a
                  key={b.id}
                  href={b.original_url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsSearchOpen(false)}
                  className="p-2 rounded-xl hover:bg-gray-100 group transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-1">
                      {b.title}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                      {b.category || 'Big X Wire'}
                    </p>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-red-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Section 4: Highlights & Videos */}
        {filteredResults.videos.length > 0 && (
          <div className="pt-2">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block px-2.5 py-1">
              Highlights &amp; Videos
            </span>
            <div className="space-y-1 mt-1">
              {filteredResults.videos.map((v) => (
                <a
                  key={v.id}
                  href={v.youtube_url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsSearchOpen(false)}
                  className="p-2 rounded-xl hover:bg-gray-100 group transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="w-7 h-7 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                      <Video className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-1">
                        {v.title}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate">
                        {v.category || 'YouTube Highlights'}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-red-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0f172b] border-b border-slate-800 shadow-sm select-none">
        <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 relative">
          <div className="flex items-center justify-between h-15 sm:h-16 gap-2 sm:gap-4">

            {/* ============================================================ */}
            {/* LEFT: Brand Logo                                             */}
            {/* ============================================================ */}
            <div className="flex items-center shrink-0 z-10">
              <Link to="/" className="flex items-center group py-1">
                <img
                  src="/logo-sm.png"
                  alt="BIG X SPORTS 360"
                  width={124}
                  height={40}
                  decoding="async"
                  className="h-8 sm:h-9 md:h-10 w-auto object-contain transition-transform group-hover:scale-102"
                  onError={(e) => {
                    const target = e.currentTarget;
                    target.style.display = 'none';
                    const fallback = target.nextElementSibling as HTMLElement;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
                <div className="hidden items-center gap-1.5 font-black text-lg tracking-tight text-white">
                  <span className="text-red-500 font-extrabold text-xl tracking-tighter">BIG X</span>
                  <span className="text-white font-extrabold text-base">SPORTS 360</span>
                </div>
              </Link>
            </div>

            {/* ============================================================ */}
            {/* CENTER: Navigation Menu (Desktop >= lg screens)              */}
            {/* ============================================================ */}
            <nav className="hidden lg:flex items-center justify-center flex-1 min-w-0 mx-2 z-10 pointer-events-auto">
              <div className="inline-flex items-center gap-0.5 xl:gap-1 bg-slate-800/80 p-1 rounded-full border border-slate-700/80 shadow-inner max-w-full overflow-x-auto scrollbar-hide">
                {navLinks.map((link) => {
                  const isCricket =
                    link.label === 'Cricket' &&
                    (location.pathname === '/' || location.pathname === '/sports/cricket');
                  const isActive = isCricket || location.pathname === link.href;

                  return (
                    <Link
                      key={link.label}
                      to={link.href}
                      className={cn(
                        'px-2.5 xl:px-3.5 py-1.5 text-xs xl:text-[13px] font-nav-menu transition-[background-color,color,box-shadow] duration-200 rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0',
                        isActive
                          ? 'bg-[#1e293b] text-white shadow-xs border border-slate-600/70 font-bold'
                          : 'text-slate-300 hover:text-white hover:bg-slate-700/60 font-semibold'
                      )}
                    >
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      )}
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* ============================================================ */}
            {/* RIGHT: Search Bar with Live Results Dropdown & Hamburger     */}
            {/* ============================================================ */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 z-20">
              {/* Search Container with Mobile & Desktop Live Popover */}
              <div ref={searchContainerRef} className="relative">
                <form
                  onSubmit={handleSearchSubmit}
                  className="relative flex items-center bg-slate-800/90 hover:bg-slate-800 focus-within:bg-slate-900 border border-slate-700 focus-within:border-red-500 rounded-full pl-2.5 sm:pl-3.5 pr-1 py-1 transition-[background-color,border-color,box-shadow] duration-200 focus-within:ring-2 focus-within:ring-red-500/20 shadow-inner group w-40 sm:w-52 md:w-56 xl:w-64"
                >
                  <Search className="w-3.5 h-3.5 text-slate-400 group-focus-within:text-red-500 transition-colors shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    enterKeyHint="search"
                    value={searchQuery}
                    onFocus={() => {
                      loadSearchData();
                      setIsSearchOpen(true);
                    }}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      loadSearchData();
                      setIsSearchOpen(true);
                    }}
                    placeholder="Search"
                    className="w-full min-w-0 bg-transparent px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-base sm:text-[13px] text-white placeholder:text-slate-400 font-medium outline-none"
                  />

                  {/* Loading spinner or clear button */}
                  {isLoadingSearch && allMatches.length === 0 ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400 mr-1 shrink-0" />
                  ) : searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition-colors mr-0.5 cursor-pointer"
                      title="Clear"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  ) : null}

                  {/* Red Search Action Button */}
                  <button
                    type="submit"
                    aria-label="Submit search"
                    className="shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-tr from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 active:scale-95 text-white flex items-center justify-center transition-[transform,background-color] duration-200 shadow-xs shadow-red-600/30 cursor-pointer"
                  >
                    <Search className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
                  </button>
                </form>

                {/* Mobile & Desktop Live Results Popover */}
                {isSearchOpen && (
                  <div className="fixed inset-x-2.5 top-[64px] sm:inset-x-auto sm:absolute sm:top-full sm:right-0 sm:mt-2 sm:w-[440px] md:w-[480px] bg-white rounded-xl sm:rounded-2xl shadow-2xl border border-gray-200/90 overflow-hidden z-50 animate-in fade-in duration-150 max-h-[75vh] flex flex-col">
                    {/* Popover Header */}
                    <div className="px-4 py-2 bg-gray-50/90 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500 font-medium shrink-0">
                      <span>{searchQuery.trim() ? 'Search Results' : 'Search Sports Hub'}</span>
                      <div className="flex items-center gap-2">
                        {searchQuery.trim() && (
                          <span className="text-[10px] text-gray-400">
                            {filteredResults.totalCount} matches found
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsSearchOpen(false)}
                          aria-label="Close search results"
                          className="sm:hidden p-1 rounded-md text-gray-400 hover:text-gray-800 hover:bg-gray-200/70"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {renderSearchResults()}
                  </div>
                )}
              </div>

              {/* Hamburger Menu Button (Visible on mobile & tablets < lg) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="lg:hidden w-9 h-9 rounded-lg bg-[#141e33] hover:bg-[#1b2742] active:scale-95 text-white transition flex items-center justify-center cursor-pointer border border-slate-700/80"
              >
                {isMobileMenuOpen ? (
                  <X className="w-4 h-4 stroke-[2.2]" />
                ) : (
                  <Menu className="w-4 h-4 stroke-[2.2]" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* MOBILE SLIDE-OVER DRAWER SHEET                               */}
      {/* ============================================================ */}
      <div
        className={cn(
          'fixed inset-0 z-50 transition-visibility duration-300 lg:hidden',
          isMobileMenuOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none delay-300'
        )}
      >
        {/* Backdrop Overlay */}
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className={cn(
            'fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity duration-300 ease-out',
            isMobileMenuOpen ? 'opacity-100' : 'opacity-0'
          )}
        />

        {/* Slide-over Drawer Panel */}
        <div
          className={cn(
            'fixed top-0 right-0 bottom-0 w-[285px] sm:w-[320px] max-w-[85vw] bg-[#090e1b] border-l border-slate-800/90 text-slate-100 shadow-2xl flex flex-col z-50 transition-transform duration-300 ease-out',
            isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          )}
        >
          {/* Top Crimson Hairline */}
          <div className="h-[2px] w-full bg-gradient-to-r from-red-600 via-red-500 to-transparent shrink-0" />

          {/* Drawer Header */}
          <div className="px-4 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-[#0b1120]">
            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center"
            >
              <img
                src="/logo-sm.png"
                alt="BIG X SPORTS 360"
                width={87}
                height={28}
                loading="lazy"
                decoding="async"
                className="h-7 w-auto object-contain"
              />
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close menu"
              className="w-8 h-8 rounded-lg bg-slate-800/70 border border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body - Clean Navigation Lists */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {/* Sports Categories */}
            <div>
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-[0.14em] block mb-2 px-2.5">
                Browse Sports
              </span>
              <div className="space-y-0.5">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const isCricket =
                    link.label === 'Cricket' &&
                    (location.pathname === '/' || location.pathname === '/sports/cricket');
                  const isActive = isCricket || location.pathname === link.href;

                  return (
                    <Link
                      key={link.label}
                      to={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors text-[13px] font-semibold group',
                        isActive
                          ? 'bg-red-600/12 text-white border-l-2 border-red-500 font-bold'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={cn(
                            'w-4 h-4 shrink-0 transition-colors',
                            isActive ? 'text-red-400' : 'text-slate-400 group-hover:text-white'
                          )}
                        />
                        <span>{link.label}</span>
                      </div>
                      <ChevronRight
                        className={cn(
                          'w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5',
                          isActive ? 'text-red-400' : 'text-slate-600 group-hover:text-slate-400'
                        )}
                      />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Quick Links */}
            <div className="pt-3 border-t border-slate-800/80">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-[0.14em] block mb-2 px-2.5">
                Quick Access
              </span>
              <div className="space-y-0.5">
                <a
                  href="/#live-matches"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <Radio className="w-4 h-4 text-red-400 shrink-0" />
                    <span>Live Scoreboard</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-red-600/15 text-red-400 border border-red-500/25">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    LIVE
                  </span>
                </a>

                <Link
                  to="/policies"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <Newspaper className="w-4 h-4 text-slate-400 group-hover:text-white shrink-0" />
                    <span>Policies &amp; Legal</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                </Link>

                <Link
                  to="/contact-us"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-slate-400 group-hover:text-white shrink-0" />
                    <span>Contact Support</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                </Link>
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div className="px-4 py-3 border-t border-slate-800/80 bg-[#050811] text-[11px] text-slate-500 flex items-center justify-between">
            <span className="font-semibold text-slate-300">BIG X SPORTS 360</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </div>
    </>
  );
}
