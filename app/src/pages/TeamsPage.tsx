import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Calendar, Users, ChevronRight } from 'lucide-react';
import {
  getTeamsList,
  getTeamInfo,
  getTeamMatches,
  getTeamPlayers,
  formatMatchDate,
  getMatchStatusColor,
  getMatchStatusLabel,
} from '../services/cricketApi';
import TeamFlag from '../components/common/TeamFlag';
import PlayerStatsModal from '../components/common/PlayerStatsModal';
import PageHeroHeader from '../components/common/PageHeroHeader';
import type { TeamDetails } from '../types';

type TeamTab = 'matches' | 'players';

export default function TeamsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTid = searchParams.get('tid');

  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [teams, setTeams] = useState<TeamDetails[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [listLoading, setListLoading] = useState(true);

  const [teamInfo, setTeamInfo] = useState<TeamDetails | null>(null);
  const [teamMatches, setTeamMatches] = useState<any[]>([]);
  const [teamPlayers, setTeamPlayers] = useState<any[]>([]);
  const [detailTab, setDetailTab] = useState<TeamTab>('matches');
  const [detailLoading, setDetailLoading] = useState(false);

  const [selectedPlayer, setSelectedPlayer] = useState<{ id: number | string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setListLoading(true);
      getTeamsList(page, 24, query)
        .then((res) => {
          if (!active) return;
          setTeams(res?.items || []);
          setTotalPages(res?.total_pages || 1);
        })
        .catch(() => {
          if (active) setTeams([]);
        })
        .finally(() => {
          if (active) setListLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, query]);

  useEffect(() => {
    if (!selectedTid) {
      setTeamInfo(null);
      return;
    }
    let active = true;
    setDetailLoading(true);

    Promise.allSettled([
      getTeamInfo(selectedTid),
      getTeamMatches(selectedTid, 1, 20),
      getTeamPlayers(selectedTid, 1, 40),
    ])
      .then(([infoRes, matchesRes, playersRes]) => {
        if (!active) return;
        setTeamInfo(infoRes.status === 'fulfilled' ? infoRes.value : null);
        setTeamMatches(matchesRes.status === 'fulfilled' ? matchesRes.value?.items || [] : []);
        setTeamPlayers(playersRes.status === 'fulfilled' ? playersRes.value?.items || [] : []);
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedTid]);

  return (
    <div className="min-h-screen bg-[#f8fafc] py-5 sm:py-6">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 space-y-5">
        <PageHeroHeader
          badge={selectedTid ? teamInfo?.type || 'Team Profile' : 'Teams & Franchises'}
          title={selectedTid && teamInfo ? teamInfo.title : 'Cricket Teams'}
          accentWord={selectedTid ? undefined : 'Directory'}
          subtitle={
            selectedTid && teamInfo
              ? `${teamInfo.abbr || ''} • ${(teamInfo.country || '').toUpperCase()} • Official match schedule and squad roster.`
              : 'Explore international cricket boards and T20 league franchises with complete fixtures & squads.'
          }
          onBack={selectedTid ? () => setSearchParams({}) : undefined}
          backLabel={selectedTid ? 'All Teams' : undefined}
          rightSlot={
            selectedTid && teamInfo ? (
              <div className="flex items-center gap-3 bg-white/10 border border-white/10 rounded-2xl px-4 py-2.5">
                <TeamFlag
                  teamName={teamInfo.title}
                  shortName={teamInfo.abbr}
                  logoUrl={teamInfo.logo_url || teamInfo.thumb_url}
                  size="md"
                />
                <div className="text-left">
                  <span className="text-xs font-extrabold text-white block">{teamInfo.abbr || teamInfo.title}</span>
                  <span className="text-[11px] text-slate-300 capitalize">{teamInfo.type || 'Team'}</span>
                </div>
              </div>
            ) : (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search team name..."
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-red-400 focus:bg-slate-900/90 text-xs sm:text-sm text-white placeholder:text-slate-400 outline-none transition"
                />
              </div>
            )
          }
          bottomSlot={
            selectedTid ? (
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
                {[
                  { id: 'matches', label: `Matches (${teamMatches.length})`, icon: Calendar },
                  { id: 'players', label: `Squad Roster (${teamPlayers.length})`, icon: Users },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = detailTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDetailTab(tab.id as TeamTab)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                        active
                          ? 'bg-red-600 text-white shadow-xs'
                          : 'bg-white/5 text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : undefined
          }
        />

        {/* Team Detail vs Teams Directory */}
        {selectedTid ? (
          detailLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-32 bg-white border border-gray-200 rounded-2xl" />
              ))}
            </div>
          ) : detailTab === 'matches' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamMatches.length === 0 ? (
                <div className="col-span-full bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
                  No recent or upcoming fixtures found for this team.
                </div>
              ) : (
                teamMatches.map((m) => (
                  <Link
                    key={m.match_id}
                    to={`/match/${m.match_id}?tab=scorecard`}
                    className="bg-white border border-gray-200/90 hover:border-red-300 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between gap-2.5 group"
                  >
                    <div className="flex items-center justify-between text-[11px] gap-2">
                      <span className="font-semibold text-gray-500 truncate">{m.competition?.title || m.format_str}</span>
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${getMatchStatusColor(m.status)}`}>
                        {getMatchStatusLabel(m.status)}
                      </span>
                    </div>
                    <div className="space-y-2 py-0.5">
                      <div className="flex items-center justify-between text-sm font-bold text-gray-900">
                        <span>{m.teama?.short_name || m.teama?.name}</span>
                        <span className="font-numeric text-sm">{m.teama?.scores_full || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm font-bold text-gray-900">
                        <span>{m.teamb?.short_name || m.teamb?.name}</span>
                        <span className="font-numeric text-sm">{m.teamb?.scores_full || '—'}</span>
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                      <span className="truncate">{m.status_note || formatMatchDate(m.date_start)}</span>
                      <span className="text-red-600 font-bold shrink-0 group-hover:translate-x-0.5 transition-transform">View &gt;</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {teamPlayers.length === 0 ? (
                <div className="col-span-full bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
                  No squad players listed for this team.
                </div>
              ) : (
                teamPlayers.map((p: any, idx: number) => (
                  <button
                    key={p.pid || idx}
                    type="button"
                    onClick={() => setSelectedPlayer({ id: p.pid || 0, name: p.title || p.short_name || 'Player' })}
                    className="bg-white border border-gray-200/90 hover:border-red-300 rounded-2xl p-4 flex items-center justify-between gap-3 text-left shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0f172a] to-slate-800 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                        {(p.title || p.short_name || 'P').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-gray-900 group-hover:text-red-600 truncate transition-colors">
                          {p.title || p.short_name}
                        </p>
                        <p className="text-[11px] text-gray-500 capitalize truncate">
                          {p.playing_role || 'Player'} {p.batting_style ? `• ${p.batting_style}` : ''}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-red-600 shrink-0" />
                  </button>
                ))
              )}
            </div>
          )
        ) : listLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 animate-pulse">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-24 bg-white border border-gray-200 rounded-2xl" />
            ))}
          </div>
        ) : teams.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-sm text-gray-500">
            No teams matched your search.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {teams.map((team) => (
                <button
                  key={team.tid}
                  type="button"
                  onClick={() => setSearchParams({ tid: String(team.tid) })}
                  className="bg-white border border-gray-200/90 hover:border-red-300 rounded-2xl p-4 text-left shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-gray-200/80 flex items-center justify-center shrink-0">
                      <TeamFlag
                        teamName={team.title}
                        shortName={team.abbr}
                        logoUrl={team.logo_url || team.thumb_url}
                        size="sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold text-gray-900 group-hover:text-red-600 truncate transition-colors">
                        {team.title}
                      </h2>
                      <p className="text-[11px] text-gray-500 uppercase font-semibold truncate">
                        {team.abbr} • {team.type || 'team'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-red-600 shrink-0 hidden sm:block" />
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
