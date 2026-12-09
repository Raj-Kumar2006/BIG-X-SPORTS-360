import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, Search, Calendar, ChevronRight } from 'lucide-react';
import TeamFlag from './TeamFlag';

interface AllFixturesModalProps {
  isOpen: boolean;
  onClose: () => void;
  matches: any[];
}

export default function AllFixturesModal({
  isOpen,
  onClose,
  matches,
}: AllFixturesModalProps) {
  const [filter, setFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Lock background page scroll and close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const counts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let completed = 0;
    for (const m of matches) {
      if (m.is_live || m.status === 3) live++;
      else if (m.is_upcoming || m.status === 1) upcoming++;
      else if (m.status === 2) completed++;
    }
    return { all: matches.length, live, upcoming, completed };
  }, [matches]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (filter === 'live' && !(m.is_live || m.status === 3)) return false;
      if (filter === 'upcoming' && !(m.is_upcoming || m.status === 1)) return false;
      if (filter === 'completed' && m.status !== 2) return false;

      if (q) {
        const compText =
          typeof m.competition === 'string'
            ? m.competition
            : m.competition?.title || '';
        const titleMatch = (m.title || '').toLowerCase().includes(q);
        const compMatch = compText.toLowerCase().includes(q);
        const teamAMatch =
          (m.teama?.name || '').toLowerCase().includes(q) ||
          (m.teama?.short_name || '').toLowerCase().includes(q);
        const teamBMatch =
          (m.teamb?.name || '').toLowerCase().includes(q) ||
          (m.teamb?.short_name || '').toLowerCase().includes(q);
        return titleMatch || compMatch || teamAMatch || teamBMatch;
      }

      return true;
    });
  }, [matches, filter, searchQuery]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="All Matches and Fixtures"
    >
      {/* Modal / Mobile Bottom Sheet */}
      <div
        className="bg-white w-full max-w-4xl max-h-[92vh] h-[92dvh] sm:h-auto sm:max-h-[88vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200/80 select-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dark Broadcast Header */}
        <div className="px-4 pt-2.5 pb-3.5 sm:p-5 bg-gradient-to-r from-[#0a101d] via-[#111b2e] to-[#0f172a] text-white shrink-0">
          {/* Mobile Pull Bar */}
          <div className="sm:hidden w-10 h-1 rounded-full bg-slate-600/80 mx-auto mb-2.5" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-600/25 shrink-0">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-xl font-extrabold tracking-tight truncate">
                  All Matches <span className="text-red-500">&amp; Fixtures</span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-300/90 truncate">
                  Live scores, upcoming schedule &amp; results (IST)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
              aria-label="Close fixtures modal"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="px-3.5 py-3 sm:px-5 border-b border-gray-200/80 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          {/* Status Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5 sm:pb-0">
            {[
              { id: 'all', label: 'All', count: counts.all, activeClass: 'bg-red-600 text-white border-red-600 shadow-xs' },
              { id: 'live', label: 'Live', count: counts.live, dot: true, activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs' },
              { id: 'upcoming', label: 'Upcoming', count: counts.upcoming, activeClass: 'bg-[#0f172a] text-white border-[#0f172a] shadow-xs' },
              { id: 'completed', label: 'Completed', count: counts.completed, activeClass: 'bg-gray-800 text-white border-gray-800 shadow-xs' },
            ].map((tab) => {
              const isActive = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as any)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap border ${
                    isActive
                      ? tab.activeClass
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border-gray-200'
                  }`}
                >
                  {tab.dot && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? 'bg-white animate-pulse' : 'bg-emerald-500 animate-pulse'
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-numeric px-1.5 py-0.2 rounded-full ${
                      isActive ? 'bg-white/20 text-white' : 'bg-gray-200/80 text-gray-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input (16px on mobile prevents iOS Safari auto-zoom) */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team or series..."
              className="w-full pl-9 pr-8 py-2 sm:py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-[16px] sm:text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-red-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-200/80 hover:bg-gray-300 text-gray-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Matches List */}
        <div className="p-3.5 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain flex-1 bg-[#f8fafc]">
          {filteredList.length === 0 ? (
            <div className="text-center py-12 px-4 bg-white border border-gray-200 rounded-2xl text-gray-400">
              <Calendar className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-bold text-gray-700">No matches found</p>
              <p className="text-xs text-gray-500 mt-1">Try switching tabs or clearing your search filter</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredList.map((match, idx) => {
                const isUpcoming = match.is_upcoming || match.status === 1;
                const isLive = match.is_live || match.status === 3;
                const compLabel =
                  (typeof match.competition === 'string'
                    ? match.competition
                    : match.competition?.title) || match.title;

                return (
                  <Link
                    key={`${match.match_id}-${idx}`}
                    to={`/match/${match.match_id}?tab=scorecard`}
                    onClick={onClose}
                    className="group block p-3.5 bg-white hover:bg-red-50/20 rounded-2xl border border-gray-200/90 hover:border-red-300 transition-[border-color,box-shadow,background-color] duration-200 shadow-2xs hover:shadow-md"
                  >
                    {/* Top Row: Series & Status Badge */}
                    <div className="flex items-center justify-between mb-2.5 gap-2">
                      <span className="font-semibold text-gray-500 truncate text-[11px] min-w-0 flex-1">
                        {compLabel}
                      </span>
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          LIVE
                        </span>
                      ) : isUpcoming ? (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 shrink-0">
                          Upcoming
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
                          Result
                        </span>
                      )}
                    </div>

                    {/* Team Rows */}
                    <div className="space-y-2 py-0.5">
                      {/* Team A */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <TeamFlag
                            teamName={match.teama?.name}
                            shortName={match.teama?.short_name}
                            logoUrl={match.teama?.logo_url}
                            size="xs"
                          />
                          <span className="font-bold text-xs sm:text-[13px] text-gray-900 truncate">
                            {match.teama?.name || match.teama?.short_name}
                          </span>
                        </div>
                        <span className="font-numeric font-bold text-gray-900 text-xs sm:text-sm tracking-tight shrink-0 max-w-[48%] text-right truncate">
                          {isUpcoming ? (match.upcoming_date || '—') : (match.teama?.scores_full || '—')}
                        </span>
                      </div>

                      {/* Team B */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <TeamFlag
                            teamName={match.teamb?.name}
                            shortName={match.teamb?.short_name}
                            logoUrl={match.teamb?.logo_url}
                            size="xs"
                          />
                          <span className="font-bold text-xs sm:text-[13px] text-gray-900 truncate">
                            {match.teamb?.name || match.teamb?.short_name}
                          </span>
                        </div>
                        <span className="font-numeric font-bold text-gray-900 text-xs sm:text-sm tracking-tight shrink-0 max-w-[48%] text-right truncate">
                          {isUpcoming ? (match.upcoming_time || '—') : (match.teamb?.scores_full || '—')}
                        </span>
                      </div>
                    </div>

                    {/* Footer Info */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-600 font-medium truncate min-w-0 flex-1">
                        {match.result_text ||
                          match.status_subtext ||
                          (isUpcoming ? `Starts ${match.upcoming_full || match.upcoming_date || 'Soon'}` : match.title)}
                      </span>
                      <span className="text-red-600 group-hover:text-red-700 transition inline-flex items-center gap-0.5 font-extrabold shrink-0">
                        Scorecard <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
