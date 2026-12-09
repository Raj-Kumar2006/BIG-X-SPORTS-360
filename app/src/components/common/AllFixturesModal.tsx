import { useState, useMemo } from 'react';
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

  const filteredList = useMemo(() => {
    return matches.filter((m) => {
      // Status filter
      if (filter === 'live' && !(m.is_live || m.status === 3)) return false;
      if (filter === 'upcoming' && !(m.is_upcoming || m.status === 1)) return false;
      if (filter === 'completed' && m.status !== 2) return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = m.title?.toLowerCase().includes(q);
        const compMatch = m.competition?.toLowerCase().includes(q);
        const teamAMatch = m.teama?.name?.toLowerCase().includes(q) || m.teama?.short_name?.toLowerCase().includes(q);
        const teamBMatch = m.teamb?.name?.toLowerCase().includes(q) || m.teamb?.short_name?.toLowerCase().includes(q);
        return titleMatch || compMatch || teamAMatch || teamBMatch;
      }

      return true;
    });
  }, [matches, filter, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      {/* Modal Box */}
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100">
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-gray-100 flex items-center justify-between gap-3 bg-gradient-to-r from-red-50/40 via-white to-white">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pr-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-500/20 shrink-0">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-extrabold text-gray-900 tracking-tight truncate">
                All Matches <span className="text-red-600">&amp; Fixtures</span>
              </h2>
              <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 truncate sm:whitespace-normal">
                Live scores, upcoming fixtures &amp; completed results (IST)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="p-3 sm:px-5 py-3 border-b border-gray-100 bg-gray-50/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filter === 'all'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('live')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                filter === 'live'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </button>
            <button
              type="button"
              onClick={() => setFilter('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filter === 'upcoming'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filter === 'completed'
                  ? 'bg-gray-800 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              Completed
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team or series..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:border-red-500 transition"
            />
          </div>
        </div>

        {/* Matches List Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
          {filteredList.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Calendar className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-semibold">No matches found</p>
              <p className="text-xs text-gray-400 mt-1">Try changing the filter or search term</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredList.map((match, idx) => {
                const isUpcoming = match.is_upcoming || match.status === 1;
                const isLive = match.is_live || match.status === 3;

                return (
                  <Link
                    key={`${match.match_id}-${idx}`}
                    to={`/match/${match.match_id}?tab=scorecard`}
                    onClick={onClose}
                    className="group block p-3.5 bg-white hover:bg-red-50/30 rounded-xl border border-gray-200 hover:border-red-300 transition-all duration-200 shadow-2xs hover:shadow-md"
                  >
                    {/* Top Row: Series & Badge */}
                    <div className="flex items-center justify-between mb-2 gap-2 text-xs">
                      <span className="font-semibold text-gray-500 truncate text-[11px]">
                        {match.title}
                      </span>
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          LIVE
                        </span>
                      ) : isUpcoming ? (
                        <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                          Upcoming
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                          Ended
                        </span>
                      )}
                    </div>

                    {/* Team Rows */}
                    <div className="space-y-1.5 py-1">
                      {/* Team A */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamFlag
                            teamName={match.teama?.name}
                            shortName={match.teama?.short_name}
                            logoUrl={match.teama?.logo_url}
                            size="xs"
                          />
                          <span className="font-semibold text-xs text-gray-900 truncate">
                            {match.teama?.name || match.teama?.short_name}
                          </span>
                        </div>
                        <span className="font-live-score font-bold text-gray-900 text-sm tracking-tight shrink-0 pl-2">
                          {isUpcoming ? match.upcoming_date : (match.teama?.scores_full || '—')}
                        </span>
                      </div>

                      {/* Team B */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamFlag
                            teamName={match.teamb?.name}
                            shortName={match.teamb?.short_name}
                            logoUrl={match.teamb?.logo_url}
                            size="xs"
                          />
                          <span className="font-semibold text-xs text-gray-900 truncate">
                            {match.teamb?.name || match.teamb?.short_name}
                          </span>
                        </div>
                        <span className="font-live-score font-bold text-gray-900 text-sm tracking-tight shrink-0 pl-2">
                          {isUpcoming ? match.upcoming_time : (match.teamb?.scores_full || '—')}
                        </span>
                      </div>
                    </div>

                    {/* Footer Info */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px]">
                      <span className="text-blue-600 font-medium truncate">
                        {match.result_text || match.status_subtext || (isUpcoming ? `Starts ${match.upcoming_full || match.upcoming_date}` : '')}
                      </span>
                      <span className="text-red-600 group-hover:text-red-700 transition flex items-center gap-0.5 font-bold shrink-0">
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
    </div>
  );
}
