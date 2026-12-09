import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Award, TrendingUp, Target, User, Calendar, ShieldAlert, ExternalLink } from 'lucide-react';
import { getPlayerCareerStats, getPlayerProfile } from '../../services/cricketApi';
import TeamFlag from './TeamFlag';
import type { PlayerCareerData, PlayerCareerStatsFormat, PlayerProfileResponse } from '../../types';

interface PlayerStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerId?: number | string | null;
  playerName?: string | null;
  teamName?: string;
}

const FORMAT_TABS = [
  { key: 'odi', label: 'ODI' },
  { key: 't20i', label: 'T20I' },
  { key: 'test', label: 'Test' },
  { key: 't20', label: 'T20 / Leagues' },
  { key: 'ipl', label: 'IPL' },
  { key: 'lista', label: 'List A' },
];

export default function PlayerStatsModal({
  isOpen,
  onClose,
  playerId,
  playerName,
  teamName,
}: PlayerStatsModalProps) {
  const [data, setData] = useState<PlayerCareerData | null>(null);
  const [profileInfo, setProfileInfo] = useState<PlayerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeFormat, setActiveFormat] = useState('odi');

  useEffect(() => {
    if (!isOpen || (!playerId && !playerName)) return;

    let isMounted = true;
    setLoading(true);
    setProfileInfo(null);

    Promise.allSettled([
      getPlayerCareerStats(playerId || 0, playerName || undefined),
      playerId ? getPlayerProfile(playerId) : Promise.resolve(null),
    ])
      .then(([statsOutcome, profileOutcome]) => {
        if (!isMounted) return;
        const res = statsOutcome.status === 'fulfilled' ? statsOutcome.value : null;
        const prof = profileOutcome.status === 'fulfilled' ? profileOutcome.value : null;
        setData(res);
        setProfileInfo(prof);

        // Check which format has data first and select it
        if (res?.batting) {
          const availableFormats = Object.keys(res.batting).filter(
            (fmt) => res.batting[fmt] && Number(res.batting[fmt].matches) > 0
          );
          if (availableFormats.length > 0 && !availableFormats.includes(activeFormat)) {
            setActiveFormat(availableFormats[0]);
          }
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setData(null);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, playerId, playerName]);

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const player = profileInfo?.player || data?.player;
  const injuryObj =
    profileInfo?.injury && !Array.isArray(profileInfo.injury)
      ? profileInfo.injury
      : Array.isArray(profileInfo?.injury) && profileInfo.injury.length > 0
        ? profileInfo.injury[0]
        : null;
  const battingStats: PlayerCareerStatsFormat | undefined = data?.batting?.[activeFormat];
  const bowlingStats: PlayerCareerStatsFormat | undefined = data?.bowling?.[activeFormat];

  const hasBatting = battingStats && Number(battingStats.matches || 0) > 0;
  const hasBowling = bowlingStats && Number(bowlingStats.innings || 0) > 0;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Click outside backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Card - Clean White Card */}
      <div className="relative w-full max-w-2xl bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh] text-gray-900 animate-in zoom-in-95 duration-200">
        
        {/* ============================================================ */}
        {/* 1. PLAYER HERO HEADER                                        */}
        {/* ============================================================ */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-gray-50 via-slate-50/60 to-white border-b border-gray-200 flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {/* Player Avatar / Monogram */}
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-black text-xl shadow-sm shrink-0">
              {player?.title ? (
                player.title.charAt(0).toUpperCase()
              ) : playerName ? (
                playerName.charAt(0).toUpperCase()
              ) : (
                <User className="w-6 h-6 text-white" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-gray-950 tracking-tight truncate">
                  {player?.title || playerName || 'Player Profile'}
                </h3>
                <TeamFlag teamName={player?.nationality || teamName} size="sm" />
              </div>

              {/* Roles & Details */}
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs text-gray-600 font-medium">
                {player?.playing_role && (
                  <span className="capitalize px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200/80 font-bold text-[11px]">
                    {player.playing_role === 'bat'
                      ? 'Batsman'
                      : player.playing_role === 'bowl'
                      ? 'Bowler'
                      : player.playing_role === 'all'
                      ? 'All-Rounder'
                      : player.playing_role === 'wk'
                      ? 'Wicket-Keeper'
                      : player.playing_role}
                  </span>
                )}
                {player?.batting_style && (
                  <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px] font-semibold border border-gray-200/60">
                    Bat: {player.batting_style}
                  </span>
                )}
                {player?.bowling_style && (
                  <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px] font-semibold border border-gray-200/60">
                    Bowl: {player.bowling_style}
                  </span>
                )}
                {player?.birthplace && (
                  <span className="text-gray-400 text-xs hidden sm:inline">
                    • {player.birthplace}
                  </span>
                )}
              </div>

              {/* Extended Profile Details (DOB, Injury, Official Handles) */}
              {(player?.birthdate || injuryObj || player?.twitter_profile || player?.instagram_profile) && (
                <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-gray-600">
                  {player?.birthdate && (
                    <span className="inline-flex items-center gap-1 bg-white border border-gray-200 px-2 py-0.5 rounded-md font-medium">
                      <Calendar className="w-3 h-3 text-gray-400" />
                      Born: {player.birthdate}
                    </span>
                  )}
                  {injuryObj && (injuryObj.status || injuryObj.reason || injuryObj.details) && (
                    <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md font-bold">
                      <ShieldAlert className="w-3 h-3 text-amber-600" />
                      {injuryObj.status || injuryObj.reason || 'Injury Update'}
                    </span>
                  )}
                  {player?.twitter_profile && (
                    <a
                      href={player.twitter_profile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                    >
                      X <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                  {player?.instagram_profile && (
                    <a
                      href={player.instagram_profile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold"
                    >
                      Instagram <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ============================================================ */}
        {/* 2. FORMAT SWITCHER TABS                                      */}
        {/* ============================================================ */}
        <div className="px-5 sm:px-6 py-2.5 bg-gray-50/80 border-b border-gray-200 overflow-x-auto scrollbar-hide">
          <div className="inline-flex gap-1 bg-gray-100 p-1 rounded-xl border border-gray-200/60">
            {FORMAT_TABS.map((fmt) => (
              <button
                key={fmt.key}
                onClick={() => setActiveFormat(fmt.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeFormat === fmt.key
                    ? 'bg-red-600 text-white shadow-xs font-black'
                    : 'text-gray-600 hover:text-gray-950 hover:bg-white/80'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>
        </div>

        {/* ============================================================ */}
        {/* 3. MODAL BODY (STATS & GRIDS)                                */}
        {/* ============================================================ */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-white">
          {loading ? (
            <div className="space-y-5 animate-pulse py-4">
              {/* Batting Skeleton */}
              <div className="border border-gray-200 rounded-xl p-5 space-y-4">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-16 bg-gray-100 rounded-xl" />
                  ))}
                </div>
              </div>
              {/* Bowling Skeleton */}
              <div className="border border-gray-200 rounded-xl p-5 space-y-4">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-16 bg-gray-100 rounded-xl" />
                  ))}
                </div>
              </div>
            </div>
          ) : !hasBatting && !hasBowling ? (
            <div className="py-12 text-center bg-gray-50 rounded-2xl border border-gray-200 p-8">
              <Award className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <h4 className="font-extrabold text-gray-900 text-sm">No {activeFormat.toUpperCase()} Records</h4>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Official career statistics for {activeFormat.toUpperCase()} fixtures are not available for this player.
              </p>
            </div>
          ) : (
            <>
              {/* Batting Career Statistics Card */}
              {hasBatting && (
                <div className="bg-white rounded-2xl border border-gray-200 p-4.5 sm:p-5 shadow-xs">
                  <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-gray-100">
                    <TrendingUp className="w-4 h-4 text-red-600" />
                    <h4 className="font-extrabold text-xs sm:text-sm text-gray-900 uppercase tracking-wider">
                      Batting Career ({activeFormat.toUpperCase()})
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center">
                    {/* Highlight Card: Total Runs */}
                    <div className="bg-gradient-to-br from-red-50 to-red-100/40 border border-red-200/90 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-red-700 block uppercase font-bold tracking-wider">
                        Total Runs
                      </span>
                      <span className="text-lg sm:text-xl font-black text-red-700 font-numeric">
                        {battingStats?.runs ?? '0'}
                      </span>
                    </div>

                    {/* Average */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Average
                      </span>
                      <span className="text-lg sm:text-xl font-black text-gray-950 font-numeric">
                        {battingStats?.average ?? '—'}
                      </span>
                    </div>

                    {/* Strike Rate */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Strike Rate
                      </span>
                      <span className="text-lg sm:text-xl font-black text-gray-950 font-numeric">
                        {battingStats?.strike ?? '—'}
                      </span>
                    </div>

                    {/* Highest Score */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Highest Score
                      </span>
                      <span className="text-lg sm:text-xl font-black text-gray-950 font-numeric">
                        {battingStats?.highest ?? '—'}
                      </span>
                    </div>

                    {/* Matches */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Matches
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {battingStats?.matches ?? '—'}
                      </span>
                    </div>

                    {/* Innings */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Innings
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {battingStats?.innings ?? '—'}
                      </span>
                    </div>

                    {/* 100s / 50s */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        100s / 50s
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {battingStats?.run100 ?? 0} / {battingStats?.run50 ?? 0}
                      </span>
                    </div>

                    {/* 4s / 6s */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        4s / 6s
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {battingStats?.run4 ?? 0} / {battingStats?.run6 ?? 0}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Bowling Career Statistics Card */}
              {hasBowling && (
                <div className="bg-white rounded-2xl border border-gray-200 p-4.5 sm:p-5 shadow-xs">
                  <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-gray-100">
                    <Target className="w-4 h-4 text-emerald-600" />
                    <h4 className="font-extrabold text-xs sm:text-sm text-gray-900 uppercase tracking-wider">
                      Bowling Career ({activeFormat.toUpperCase()})
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center">
                    {/* Highlight Card: Wickets */}
                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/40 border border-emerald-200/90 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-emerald-700 block uppercase font-bold tracking-wider">
                        Wickets
                      </span>
                      <span className="text-lg sm:text-xl font-black text-emerald-700 font-numeric">
                        {bowlingStats?.wickets ?? '0'}
                      </span>
                    </div>

                    {/* Best Bowling */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Best Bowling
                      </span>
                      <span className="text-lg sm:text-xl font-black text-gray-950 font-numeric">
                        {bowlingStats?.bestinning || '—'}
                      </span>
                    </div>

                    {/* Economy */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Economy
                      </span>
                      <span className="text-lg sm:text-xl font-black text-gray-950 font-numeric">
                        {bowlingStats?.econ ?? '—'}
                      </span>
                    </div>

                    {/* Average */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Average
                      </span>
                      <span className="text-lg sm:text-xl font-black text-gray-950 font-numeric">
                        {bowlingStats?.average ?? '—'}
                      </span>
                    </div>

                    {/* Innings */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Innings
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {bowlingStats?.innings ?? '—'}
                      </span>
                    </div>

                    {/* Overs */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Overs
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {bowlingStats?.overs ?? '—'}
                      </span>
                    </div>

                    {/* Strike Rate */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        Strike Rate
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {bowlingStats?.strike ?? '—'}
                      </span>
                    </div>

                    {/* 4w / 5w */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 sm:p-3">
                      <span className="text-[10px] sm:text-[11px] text-gray-500 block uppercase font-bold tracking-wider">
                        4w / 5w
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-800 font-numeric">
                        {bowlingStats?.wicket4i ?? 0} / {bowlingStats?.wicket5i ?? 0}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ============================================================ */}
        {/* 4. FOOTER                                                    */}
        {/* ============================================================ */}
        <div className="px-5 sm:px-6 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <span className="font-medium">BIG X SPORTS 360 · Player Career Analytics</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-gray-900 text-white font-bold text-xs hover:bg-red-600 transition cursor-pointer shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
