import { useEffect, useState } from 'react';
import { BarChart3, Compass, MapPin, TrendingUp, AlertCircle } from 'lucide-react';
import { getMatchStatistics, getMatchWagonWheel } from '../../services/cricketApi';
import type { MatchStatisticsResponse, MatchWagonWheelResponse } from '../../types';

interface MatchStatsChartsPanelProps {
  matchId: string | number;
}

export default function MatchStatsChartsPanel({ matchId }: MatchStatsChartsPanelProps) {
  const [stats, setStats] = useState<MatchStatisticsResponse | null>(null);
  const [wagon, setWagon] = useState<MatchWagonWheelResponse | null>(null);
  const [selectedInningIdx, setSelectedInningIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([getMatchStatistics(matchId), getMatchWagonWheel(matchId)])
      .then(([statsData, wagonData]) => {
        if (!active) return;
        setStats(statsData);
        setWagon(wagonData);
        if (statsData?.innings?.length) {
          setSelectedInningIdx(statsData.innings.length - 1);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load match statistics right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [matchId]);

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4 animate-pulse">
        <div className="h-5 w-48 bg-gray-200 rounded" />
        <div className="h-44 bg-gray-100 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="h-20 bg-gray-100 rounded-xl" />
          <div className="h-20 bg-gray-100 rounded-xl" />
          <div className="h-20 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-gray-500">
        <AlertCircle className="w-7 h-7 text-gray-400 mx-auto mb-2" />
        <p className="text-sm font-semibold text-gray-700">{error || 'Match statistics are not yet available.'}</p>
      </div>
    );
  }

  const innings = stats.innings || [];
  const safeIdx = selectedInningIdx < innings.length ? selectedInningIdx : 0;
  const activeInning = innings[safeIdx];
  const manhattan = activeInning?.statistics?.manhattan || [];
  const runrates = activeInning?.statistics?.runrates || [];
  const maxOverRuns = Math.max(...manhattan.map((m) => Number(m.runs || 0)), 12);
  const venueStats = stats.venue_stats;

  return (
    <div className="space-y-4">
      {/* Innings Switcher + Manhattan Bar Chart */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-red-600" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-gray-950 tracking-tight">
                Manhattan &amp; Run Progression
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Over-by-over scoring breakdown from Match Statistics API
              </p>
            </div>
          </div>

          {innings.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
              {innings.map((inn, idx) => (
                <button
                  key={inn.inning_id || idx}
                  type="button"
                  onClick={() => setSelectedInningIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    safeIdx === idx
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {inn.name || `Innings ${idx + 1}`} ({inn.runs}/{inn.wickets})
                </button>
              ))}
            </div>
          )}
        </div>

        {manhattan.length > 0 ? (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[520px] h-48 bg-gray-50/70 border border-gray-200/80 rounded-xl px-4 pt-6 pb-3 flex items-end gap-1.5 sm:gap-2">
                {manhattan.map((item, idx) => {
                  const runs = Number(item.runs || 0);
                  const heightPct = Math.max(6, Math.round((runs / maxOverRuns) * 100));
                  const isBigOver = runs >= 15;
                  return (
                    <div
                      key={`${item.over}_${idx}`}
                      className="flex-1 flex flex-col items-center justify-end h-full group"
                      title={`Over ${item.over}: ${runs} runs`}
                    >
                      <span className="text-[10px] font-extrabold text-gray-600 font-numeric mb-1 opacity-80 group-hover:opacity-100">
                        {runs}
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[22px] rounded-t-md transition-all ${
                          isBigOver
                            ? 'bg-red-600 group-hover:bg-red-700'
                            : runs >= 10
                              ? 'bg-amber-500 group-hover:bg-amber-600'
                              : 'bg-slate-700 group-hover:bg-slate-900'
                        }`}
                      />
                      <span className="text-[10px] font-semibold text-gray-400 font-numeric mt-1.5">
                        {item.over}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {runrates.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  Run Rate Snapshots:
                </span>
                {runrates
                  .filter((_, i) => i % Math.max(1, Math.floor(runrates.length / 6)) === 0 || i === runrates.length - 1)
                  .map((rr) => (
                    <span
                      key={rr.over}
                      className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-[11px] font-bold font-numeric"
                    >
                      Ov {rr.over}: {Number(rr.runrate).toFixed(2)} RPO
                    </span>
                  ))}
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            Over-by-over Manhattan data will populate once play progresses.
          </div>
        )}
      </div>

      {/* Venue Analytics + Wagon Wheel Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Venue History */}
        <div className="lg:col-span-6 bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <MapPin className="w-4 h-4 text-red-600" />
            <h4 className="font-extrabold text-sm sm:text-base text-gray-900">Venue Scoring Profile</h4>
          </div>

          {venueStats ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Highest Total</span>
                  <span className="text-lg font-black text-gray-900 font-numeric">
                    {venueStats.highest_total?.score || '—'}
                  </span>
                  {venueStats.highest_total?.overs && (
                    <span className="text-[11px] text-gray-500 block font-numeric">
                      ({venueStats.highest_total.overs} ov)
                    </span>
                  )}
                </div>
                <div className="bg-rose-50/70 border border-rose-200/70 rounded-xl p-3">
                  <span className="text-[10px] font-bold uppercase text-rose-700 block">Lowest Total</span>
                  <span className="text-lg font-black text-gray-900 font-numeric">
                    {venueStats.lowest_total?.score || '—'}
                  </span>
                  {venueStats.lowest_total?.overs && (
                    <span className="text-[11px] text-gray-500 block font-numeric">
                      ({venueStats.lowest_total.overs} ov)
                    </span>
                  )}
                </div>
              </div>

              {Array.isArray(venueStats.average_score_for_venue) &&
                venueStats.average_score_for_venue.length > 0 && (
                  <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden text-xs">
                    {venueStats.average_score_for_venue.map((avg, idx) => (
                      <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between bg-gray-50/40">
                        <span className="font-bold text-gray-700">Innings {avg.inningnumber || idx + 1} Avg</span>
                        <div className="flex items-center gap-3 font-numeric">
                          <span className="font-black text-gray-950">{avg.avgruns} runs</span>
                          <span className="text-gray-500">{avg.avgwickets} wkts</span>
                          {avg.avgstrike && (
                            <span className="text-emerald-700 font-bold">SR {avg.avgstrike}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          ) : (
            <p className="text-xs text-gray-500 py-6 text-center">Venue stats unavailable for this fixture.</p>
          )}
        </div>

        {/* Wagon Wheel Map */}
        <div className="lg:col-span-6 bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-red-600" />
              <h4 className="font-extrabold text-sm sm:text-base text-gray-900">Match Wagon Wheel</h4>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-100 text-gray-600">
              Shot Map
            </span>
          </div>

          {wagon?.available && wagon.wagons.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <svg viewBox="0 0 220 220" className="w-44 h-44 shrink-0">
                <circle cx="110" cy="110" r="100" fill="#065f46" stroke="#10b981" strokeWidth="2" />
                <circle cx="110" cy="110" r="55" fill="none" stroke="rgba(255,255,255,0.22)" strokeDasharray="4 4" />
                <rect x="103" y="88" width="14" height="44" rx="2" fill="#d97706" opacity="0.85" />
                {wagon.wagons.slice(0, 80).map((shot, idx) => {
                  const angle = ((Number(shot.zone || idx) * 45) % 360) * (Math.PI / 180);
                  const runs = Number(shot.runs || 1);
                  const dist = runs >= 6 ? 98 : runs === 4 ? 90 : Math.min(72, 24 + runs * 14);
                  const tx = typeof shot.x === 'number' ? shot.x : 110 + Math.cos(angle) * dist;
                  const ty = typeof shot.y === 'number' ? shot.y : 110 + Math.sin(angle) * dist;
                  const color = runs >= 6 ? '#facc15' : runs === 4 ? '#38bdf8' : '#e2e8f0';
                  return (
                    <line
                      key={idx}
                      x1="110"
                      y1="100"
                      x2={tx}
                      y2={ty}
                      stroke={color}
                      strokeWidth={runs >= 4 ? '2' : '1.2'}
                      strokeOpacity="0.85"
                    />
                  );
                })}
              </svg>
              <div className="text-xs text-gray-600 space-y-1.5">
                <p className="font-bold text-gray-900">{wagon.wagons.length} Scoring Shots Tracked</p>
                <div className="flex items-center gap-2"><span className="w-3 h-0.5 bg-yellow-400 inline-block" /> Sixes</div>
                <div className="flex items-center gap-2"><span className="w-3 h-0.5 bg-sky-400 inline-block" /> Fours</div>
                <div className="flex items-center gap-2"><span className="w-3 h-0.5 bg-slate-300 inline-block" /> 1s / 2s / 3s</div>
              </div>
            </div>
          ) : (
            <div className="py-8 px-4 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200 space-y-1.5">
              <p className="text-xs font-bold text-gray-700">
                {wagon?.reason || 'No shot coordinate data available for this fixture.'}
              </p>
              <p className="text-[11px] text-gray-500">
                Endpoint wired: <code className="text-gray-700">/matches/{matchId}/wagons</code>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
