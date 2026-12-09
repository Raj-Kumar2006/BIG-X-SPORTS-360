import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Users, BarChart3, ChevronRight, AlertCircle } from 'lucide-react';
import {
  getCompetitions,
  getCompetitionInfo,
  getCompetitionMatches,
  getCompetitionSquads,
  getCompetitionStats,
  formatMatchDate,
  getMatchStatusColor,
  getMatchStatusLabel,
} from '../services/cricketApi';
import TeamFlag from '../components/common/TeamFlag';
import PlayerStatsModal from '../components/common/PlayerStatsModal';
import PageHeroHeader from '../components/common/PageHeroHeader';
import type {
  Competition,
  CompetitionSquadGroup,
  CompetitionStatTypeGroup,
} from '../types';

type CompStatus = 'live' | 'fixture' | 'result';
type DetailTab = 'matches' | 'squads' | 'stats';

export default function CompetitionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCid = searchParams.get('cid');

  // List state
  const [statusFilter, setStatusFilter] = useState<CompStatus>('live');
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [listLoading, setListLoading] = useState(true);

  // Detail state
  const [compInfo, setCompInfo] = useState<Competition | null>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [squads, setSquads] = useState<CompetitionSquadGroup[]>([]);
  const [statTypes, setStatTypes] = useState<CompetitionStatTypeGroup[]>([]);
  const [selectedStatType, setSelectedStatType] = useState<string>('batting_most_runs');
  const [statRows, setStatRows] = useState<any[]>([]);
  const [detailTab, setDetailTab] = useState<DetailTab>('matches');
  const [detailLoading, setDetailLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);

  const [selectedPlayer, setSelectedPlayer] = useState<{ id: number | string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    setListLoading(true);
    getCompetitions(statusFilter, 1, 30)
      .then((res) => {
        if (active) setCompetitions(res?.items || []);
      })
      .catch(() => {
        if (active) setCompetitions([]);
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  useEffect(() => {
    if (!selectedCid) {
      setCompInfo(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    setDetailTab('matches');

    Promise.allSettled([
      getCompetitionInfo(selectedCid),
      getCompetitionMatches(selectedCid, 1, 50),
      getCompetitionSquads(selectedCid),
      getCompetitionStats(selectedCid),
    ])
      .then(([infoRes, matchesRes, squadsRes, statsRes]) => {
        if (!active) return;
        setCompInfo(infoRes.status === 'fulfilled' ? infoRes.value : null);
        setMatches(matchesRes.status === 'fulfilled' ? matchesRes.value?.items || [] : []);
        setSquads(squadsRes.status === 'fulfilled' ? squadsRes.value?.squads || [] : []);
        if (statsRes.status === 'fulfilled' && statsRes.value) {
          setStatTypes(statsRes.value.stat_types || []);
          const firstGroup = statsRes.value.stat_types?.[0];
          const firstKey = firstGroup ? Object.keys(firstGroup.types || {})[0] : 'batting_most_runs';
          if (firstKey) setSelectedStatType(firstKey);
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCid]);

  useEffect(() => {
    if (!selectedCid || detailTab !== 'stats' || !selectedStatType) return;
    let active = true;
    setStatsLoading(true);

    getCompetitionStats(selectedCid, selectedStatType, undefined, 1, 25)
      .then((res) => {
        if (active) setStatRows(res?.stats || []);
      })
      .catch(() => {
        if (active) setStatRows([]);
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCid, detailTab, selectedStatType]);

  return (
    <div className="min-h-screen bg-[#f8fafc] py-5 sm:py-6">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 space-y-5">
        <PageHeroHeader
          badge={selectedCid ? compInfo?.game_format || compInfo?.category || 'Tournament Hub' : 'Tournaments & Tours'}
          title={selectedCid && compInfo ? compInfo.title : 'Cricket Series'}
          accentWord={selectedCid ? undefined : '& Tournaments'}
          subtitle={
            selectedCid && compInfo
              ? `Season ${compInfo.season || 'Current'} • ${compInfo.total_matches || matches.length} scheduled matches • Complete fixtures, squads & leaderboards.`
              : 'Browse live international tours, T20 leagues, full team squads and series leaderboards.'
          }
          onBack={selectedCid ? () => setSearchParams({}) : undefined}
          backLabel={selectedCid ? 'All Competitions' : undefined}
          rightSlot={
            !selectedCid ? (
              <div className="inline-flex items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/10">
                {[
                  { id: 'live', label: 'Live' },
                  { id: 'fixture', label: 'Upcoming' },
                  { id: 'result', label: 'Completed' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStatusFilter(t.id as CompStatus)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      statusFilter === t.id
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ) : undefined
          }
          bottomSlot={
            selectedCid ? (
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
                {[
                  { id: 'matches', label: `Matches (${matches.length})`, icon: Calendar },
                  { id: 'squads', label: `Squads (${squads.length})`, icon: Users },
                  { id: 'stats', label: 'Series Leaderboards', icon: BarChart3 },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = detailTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDetailTab(tab.id as DetailTab)}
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

        {/* Selected Competition Detail Workspace */}
        {selectedCid ? (
          detailLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-36 bg-white border border-gray-200 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Matches Tab */}
              {detailTab === 'matches' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matches.length === 0 ? (
                    <div className="col-span-full bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
                      No matches found for this competition.
                    </div>
                  ) : (
                    matches.map((m) => (
                      <Link
                        key={m.match_id}
                        to={`/match/${m.match_id}?tab=scorecard`}
                        className="bg-white border border-gray-200/90 hover:border-red-300 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between gap-3 group"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-gray-500 truncate">{m.subtitle || m.format_str}</span>
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${getMatchStatusColor(m.status)}`}>
                            {getMatchStatusLabel(m.status)}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamFlag teamName={m.teama?.name} shortName={m.teama?.short_name} logoUrl={m.teama?.logo_url} size="xs" />
                              <span className="font-bold text-sm text-gray-900 truncate">{m.teama?.short_name || m.teama?.name}</span>
                            </div>
                            <span className="text-sm font-bold text-gray-950 font-numeric shrink-0">{m.teama?.scores_full || '—'}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamFlag teamName={m.teamb?.name} shortName={m.teamb?.short_name} logoUrl={m.teamb?.logo_url} size="xs" />
                              <span className="font-bold text-sm text-gray-900 truncate">{m.teamb?.short_name || m.teamb?.name}</span>
                            </div>
                            <span className="text-sm font-bold text-gray-950 font-numeric shrink-0">{m.teamb?.scores_full || '—'}</span>
                          </div>
                        </div>
                        <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500 gap-2">
                          <span className="truncate">{m.status_note || formatMatchDate(m.date_start)}</span>
                          <span className="text-red-600 font-bold shrink-0 group-hover:translate-x-0.5 transition-transform">Scorecard &gt;</span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              )}

              {/* Squads Tab */}
              {detailTab === 'squads' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {squads.length === 0 ? (
                    <div className="col-span-full bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
                      Squad rosters have not been announced yet.
                    </div>
                  ) : (
                    squads.map((sq, idx) => (
                      <div key={sq.team_id || idx} className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
                        <div className="px-4 py-3.5 bg-[#0f172a] text-white flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <TeamFlag
                              teamName={sq.team?.title || sq.title}
                              shortName={sq.team?.abbr}
                              logoUrl={sq.team?.logo_url}
                              size="sm"
                            />
                            <h3 className="font-extrabold text-sm">{sq.team?.title || sq.title}</h3>
                          </div>
                          <span className="text-[11px] font-bold text-slate-300 bg-white/10 px-2.5 py-0.5 rounded-full">
                            {(sq.players || []).length} players
                          </span>
                        </div>
                        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {(sq.players || []).map((p: any, pIdx: number) => (
                            <button
                              key={p.pid || pIdx}
                              type="button"
                              onClick={() => setSelectedPlayer({ id: p.pid || p.player_id || 0, name: p.title || p.name })}
                              className="px-3 py-2 rounded-xl bg-gray-50/70 hover:bg-red-50/60 border border-gray-100 hover:border-red-200 flex items-center justify-between text-left transition cursor-pointer group"
                            >
                              <span className="text-xs font-bold text-gray-800 group-hover:text-red-600 truncate">
                                {p.title || p.name}
                              </span>
                              <span className="text-[10px] font-bold uppercase text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-full shrink-0">
                                {p.playing_role || p.role || 'player'}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Stats & Statistic Types Tab */}
              {detailTab === 'stats' && (
                <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                    <div>
                      <h3 className="text-base font-extrabold text-gray-900">Series Leaderboard</h3>
                      <p className="text-xs text-gray-500">Top performers sorted by tournament statistics</p>
                    </div>
                    <select
                      value={selectedStatType}
                      onChange={(e) => setSelectedStatType(e.target.value)}
                      className="px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-900 outline-none focus:border-red-500 cursor-pointer"
                    >
                      {statTypes.length > 0 ? (
                        statTypes.map((grp) => (
                          <optgroup key={grp.group_title} label={grp.group_title}>
                            {Object.entries(grp.types || {}).map(([key, label]) => (
                              <option key={key} value={key}>
                                {label}
                              </option>
                            ))}
                          </optgroup>
                        ))
                      ) : (
                        <>
                          <option value="batting_most_runs">Most Runs</option>
                          <option value="bowling_top_wicket_takers">Most Wickets</option>
                        </>
                      )}
                    </select>
                  </div>

                  {statsLoading ? (
                    <div className="space-y-2 animate-pulse">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="h-11 bg-gray-100 rounded-lg" />
                      ))}
                    </div>
                  ) : statRows.length === 0 ? (
                    <div className="py-10 text-center text-xs text-gray-500">
                      <AlertCircle className="w-6 h-6 text-gray-300 mx-auto mb-2" />
                      No leaderboard records returned for this statistic category yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm text-left">
                        <thead>
                          <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10.5px]">
                            <th className="py-2.5 pr-3">Pos</th>
                            <th className="py-2.5 pr-3">Player</th>
                            <th className="py-2.5 pr-3">Team</th>
                            <th className="py-2.5 px-2 text-right">Mat</th>
                            <th className="py-2.5 px-2 text-right">
                              {selectedStatType.startsWith('bowling') ? 'Wkts' : 'Runs'}
                            </th>
                            <th className="py-2.5 px-2 text-right">
                              {selectedStatType.startsWith('bowling') ? 'Econ' : 'SR'}
                            </th>
                            <th className="py-2.5 pl-2 text-right">Avg</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {statRows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-3 pr-3 font-numeric">
                                <span
                                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-extrabold ${
                                    idx === 0
                                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                      : idx === 1
                                        ? 'bg-slate-200 text-slate-800'
                                        : idx === 2
                                          ? 'bg-orange-100 text-orange-800'
                                          : 'text-gray-500'
                                  }`}
                                >
                                  {idx + 1}
                                </span>
                              </td>
                              <td className="py-3 pr-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedPlayer({
                                      id: row.player?.pid || 0,
                                      name: row.player?.title || row.player?.short_name || 'Player',
                                    })
                                  }
                                  className="font-bold text-gray-900 hover:text-red-600 cursor-pointer text-left transition"
                                >
                                  {row.player?.title || row.player?.short_name || '—'}
                                </button>
                              </td>
                              <td className="py-3 pr-3 font-bold text-gray-600 text-xs">
                                {row.team?.abbr || row.team?.title || '—'}
                              </td>
                              <td className="py-3 px-2 text-right font-numeric text-gray-600">{row.matches ?? '—'}</td>
                              <td className="py-3 px-2 text-right font-extrabold text-red-600 font-numeric">
                                {selectedStatType.startsWith('bowling') ? (row.wickets ?? '—') : (row.runs ?? '—')}
                              </td>
                              <td className="py-3 px-2 text-right font-numeric text-gray-700">
                                {selectedStatType.startsWith('bowling') ? (row.econ ?? '—') : (row.strike ?? '—')}
                              </td>
                              <td className="py-3 pl-2 text-right font-numeric text-gray-700">
                                {row.average ?? '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        ) : listLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-36 bg-white border border-gray-200 rounded-2xl" />
            ))}
          </div>
        ) : competitions.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-sm text-gray-500">
            No competitions available in this filter right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {competitions.map((comp) => {
              const isLiveComp = String(comp.status || '').toLowerCase() === 'live';
              return (
                <button
                  key={comp.cid}
                  type="button"
                  onClick={() => setSearchParams({ cid: String(comp.cid) })}
                  className="bg-white border border-gray-200/90 hover:border-red-300 rounded-2xl p-5 text-left shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between gap-3.5 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200/70">
                      {comp.game_format || comp.category || comp.type || 'Cricket'}
                    </span>
                    {isLiveComp ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-gray-400 capitalize">{comp.status}</span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-gray-900 group-hover:text-red-600 transition line-clamp-2 leading-snug">
                      {comp.title}
                    </h2>
                    <p className="text-xs text-gray-500 mt-1.5 font-medium">
                      Season {comp.season || 'Current'}
                      {comp.total_matches ? ` • ${comp.total_matches} Matches` : ''}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-red-600">
                    <span>Matches, Squads &amp; Stats</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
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
