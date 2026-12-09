import { useEffect, useState } from 'react';
import { Search, ChevronRight } from 'lucide-react';
import { searchPlayers } from '../services/cricketApi';
import PlayerStatsModal from '../components/common/PlayerStatsModal';
import PageHeroHeader from '../components/common/PageHeroHeader';
import TeamFlag from '../components/common/TeamFlag';
import type { PlayerProfile } from '../types';

const QUICK_SEARCHES = ['Kohli', 'Rohit', 'Bumrah', 'Cummins', 'Babar', 'Rashid', 'Smriti'];

function formatRoleLabel(role?: string): string {
  switch ((role || '').toLowerCase()) {
    case 'bat':
      return 'Batsman';
    case 'bowl':
      return 'Bowler';
    case 'all':
      return 'All-Rounder';
    case 'wk':
      return 'Wicket-Keeper';
    default:
      return role || 'Cricketer';
  }
}

export default function PlayersPage() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState<{ id: number | string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      searchPlayers(query, page, 24)
        .then((res) => {
          if (!active) return;
          setPlayers(res?.items || []);
          setTotalPages(res?.total_pages || 1);
        })
        .catch(() => {
          if (active) setPlayers([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 260);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, page]);

  return (
    <div className="min-h-screen bg-[#f8fafc] py-5 sm:py-6">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 space-y-5">
        <PageHeroHeader
          badge="Global Player Database"
          title="Player Search"
          accentWord="& Career Stats"
          subtitle="Search international and franchise cricketers for full biography, fitness updates and format-wise career stats."
          rightSlot={
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search cricketer name..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-red-400 focus:bg-slate-900/90 text-xs sm:text-sm text-white placeholder:text-slate-400 outline-none transition"
              />
            </div>
          }
          bottomSlot={
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                Trending:
              </span>
              {QUICK_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery((prev) => (prev.toLowerCase() === term.toLowerCase() ? '' : term));
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition ${
                    query.toLowerCase() === term.toLowerCase()
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {term}
                </button>
              ))}
            </div>
          }
        />

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-24 bg-white border border-gray-200 rounded-2xl" />
            ))}
          </div>
        ) : players.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-sm text-gray-500">
            No players found for &ldquo;{query}&rdquo;. Try another spelling.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {players.map((p) => (
                <button
                  key={p.pid}
                  type="button"
                  onClick={() => setSelectedPlayer({ id: p.pid, name: p.title || p.short_name || 'Player' })}
                  className="bg-white border border-gray-200/90 hover:border-red-300 rounded-2xl p-4 flex items-center justify-between gap-3 text-left shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-red-700 text-white flex items-center justify-center font-extrabold text-base shrink-0 shadow-xs">
                      {(p.title || p.short_name || 'P').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-extrabold text-gray-900 group-hover:text-red-600 truncate transition-colors">
                          {p.title || p.short_name}
                        </h2>
                        <TeamFlag teamName={p.nationality || p.country} size="xs" />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200/70 font-bold">
                          {formatRoleLabel(p.playing_role)}
                        </span>
                        {p.batting_style && (
                          <span className="text-gray-500 font-medium truncate">
                            {p.batting_style}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-red-600 shrink-0 group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:border-red-300 text-xs font-bold text-gray-700 disabled:opacity-40 cursor-pointer transition"
                >
                  Previous
                </button>
                <span className="text-xs font-bold text-gray-600 font-numeric px-2">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:border-red-300 text-xs font-bold text-gray-700 disabled:opacity-40 cursor-pointer transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <PlayerStatsModal
        isOpen={Boolean(selectedPlayer)}
        onClose={() => setSelectedPlayer(null)}
        playerId={selectedPlayer?.id}
        playerName={selectedPlayer?.name}
      />
    </div>
  );
}
