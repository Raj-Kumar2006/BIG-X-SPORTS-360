import { useState, useRef, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getAllMatches, getLiveMatches, getMultipleMatchOdds } from '../../services/cricketApi';
import TeamFlag from '../common/TeamFlag';
import AllFixturesModal from '../common/AllFixturesModal';

// Indian Standard Time (IST) formatting utility
function formatIndianDateTime(
  dateStrIst?: string,
  dateStrUtc?: string,
  timestamp?: number
): {
  date: string;
  time: string;
  fullIst: string;
} {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Case 1: EntitySport's date_start_ist (already in IST, format: "YYYY-MM-DD HH:mm:ss")
  if (dateStrIst && typeof dateStrIst === 'string' && dateStrIst.includes(' ')) {
    try {
      const [dPart, tPart] = dateStrIst.trim().split(/\s+/);
      const [year, month, day] = dPart.split('-').map(Number);
      const [hours, minutes] = tPart.split(':').map(Number);

      if (year && month && day !== undefined && hours !== undefined && minutes !== undefined) {
        const d = new Date(year, month - 1, day);
        const dayName = dayNames[d.getDay()] || '';
        const monthName = monthNames[month - 1] || '';

        const ampm = hours >= 12 ? 'PM' : 'AM';
        const h12 = hours % 12 || 12;
        const formattedHours = h12 < 10 ? `0${h12}` : `${h12}`;
        const formattedMins = minutes < 10 ? `0${minutes}` : `${minutes}`;

        const date = `${dayName}, ${day} ${monthName}`;
        const time = `${formattedHours}:${formattedMins} ${ampm}`;

        return {
          date,
          time,
          fullIst: `${date} • ${time} IST`,
        };
      }
    } catch {
      // Fallback below
    }
  }

  // Case 2: UTC string or timestamp converted directly to IST (+05:30)
  try {
    let d: Date | null = null;
    if (timestamp) {
      const ms = timestamp > 10000000000 ? timestamp : timestamp * 1000;
      d = new Date(ms);
    } else if (dateStrUtc) {
      const isoStr = dateStrUtc.includes('T') ? dateStrUtc : dateStrUtc.replace(' ', 'T') + (dateStrUtc.endsWith('Z') ? '' : 'Z');
      d = new Date(isoStr);
    }

    if (d && !isNaN(d.getTime())) {
      const istString = d.toLocaleString('en-US', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const timeMatch = istString.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
      const time = timeMatch ? timeMatch[1].toUpperCase() : '03:30 PM';

      const istDate = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
      const dayName = dayNames[istDate.getDay()];
      const day = istDate.getDate();
      const monthName = monthNames[istDate.getMonth()];
      const date = `${dayName}, ${day} ${monthName}`;

      return {
        date,
        time,
        fullIst: `${date} • ${time} IST`,
      };
    }
  } catch {
    // Fallback below
  }

  return {
    date: '',
    time: '',
    fullIst: '',
  };
}

// Helper to parse "368 & 239/5 (120)" into { score: "368 & 239/5", overs: "(120)" }
function parseScoreAndOvers(scoreStr?: string): { score: string; overs: string } {
  if (!scoreStr) return { score: '', overs: '' };
  const trimmed = scoreStr.trim();
  const match = trimmed.match(/^(.*?)\s*(\(\d+(?:\.\d+)?\))$/);
  if (match) {
    return { score: match[1], overs: match[2] };
  }
  return { score: trimmed, overs: '' };
}

const POPULAR_TOURNAMENTS: Array<{
  key: string;
  label: string;
  pattern: RegExp;
  exclude?: RegExp;
}> = [
  { key: 'ipl', label: 'IPL', pattern: /\bindian premier league\b|\bipl\b/i },
  { key: 'wpl', label: 'WPL', pattern: /\bwomen'?s premier league\b|\bwpl\b/i },
  { key: 'wbbl', label: 'WBBL', pattern: /\bwomen'?s big bash\b|\bwbbl\b/i },
  { key: 'bbl', label: 'BBL', pattern: /\bbig bash\b|\bbbl\b/i },
  { key: 'psl', label: 'PSL', pattern: /\bpakistan super league\b|\bpsl\b/i },
  { key: 'ilt20', label: 'ILT20', pattern: /\binternational league t20\b|\bilt20\b/i },
  { key: 'sa20', label: 'SA20', pattern: /\bsa20\b/i },
  { key: 'cpl', label: 'CPL', pattern: /\bcaribbean premier league\b|\bcpl\b/i },
  { key: 'mlc', label: 'MLC', pattern: /\bmajor league cricket\b|\bmlc\b/i },
  { key: 'hundred', label: 'The Hundred', pattern: /\bthe hundred\b/i },
  { key: 'bpl', label: 'BPL', pattern: /\bbangladesh premier league\b|\bbpl\b/i },
  { key: 'lpl', label: 'LPL', pattern: /\blanka premier league\b|\blpl\b/i },
  { key: 'smat', label: 'SMAT T20', pattern: /\bsy?ed mushtaq\b|\bsmat\b/i },
  { key: 'vijay_hazare', label: 'Vijay Hazare', pattern: /\bvijay hazare\b/i },
  { key: 'ranji', label: 'Ranji Trophy', pattern: /\branji trophy\b/i },
  { key: 'duleep', label: 'Duleep Trophy', pattern: /\bduleep trophy\b/i },
  { key: 'irani', label: 'Irani Cup', pattern: /\birani cup\b/i },
  {
    key: 'womens_t20_wc',
    label: "Women's T20 WC",
    pattern: /\bwomen'?s t20 world cup\b/i,
    exclude: /\b(qualifier|play[- ]?off|sub[- ]?regional|warm[- ]?up)\b/i,
  },
  {
    key: 't20_wc',
    label: 'T20 World Cup',
    pattern: /\bt20 world cup\b/i,
    exclude: /\b(qualifier|play[- ]?off|sub[- ]?regional|warm[- ]?up|u-?19)\b/i,
  },
  {
    key: 'cwc',
    label: 'Cricket World Cup',
    pattern: /\b(icc )?(cricket )?world cup\b/i,
    exclude: /\b(qualifier|play[- ]?off|sub[- ]?regional|league 2|challenge|division|warm[- ]?up|u-?19|under[- ]?19)\b/i,
  },
  {
    key: 'champions_trophy',
    label: 'Champions Trophy',
    pattern: /\bchampions trophy\b/i,
  },
  {
    key: 'wtc',
    label: 'WTC',
    pattern: /\bworld test championship\b/i,
  },
  {
    key: 'asia_cup',
    label: 'Asia Cup',
    pattern: /\basia cup\b/i,
    exclude: /\b(u-?19|under[- ]?19|emerging|qualifier|sub[- ]?regional)\b/i,
  },
  { key: 'ashes', label: 'The Ashes', pattern: /\bthe ashes\b|\bashes\b/i },
  { key: 'bgt', label: 'BGT', pattern: /\bborder[- ]?gavaskar\b/i },
];

const POPULAR_FULL_MEMBER_TEAMS = new Set([
  'IND',
  'AUS',
  'ENG',
  'SA',
  'RSA',
  'NZ',
  'PAK',
  'SL',
  'WI',
  'BAN',
  'AFG',
  'IRE',
  'ZIM',
]);

const MINOR_MATCH_EXCLUSION =
  /\b(qualifier|play[- ]?off|sub[- ]?regional|league 2|challenge|division|warm[- ]?up|u-?19|under[- ]?19|emerging|academy|xi|tba|super 90|d20|t10|ecs|gelephu)\b/i;

function isPopularNationalTeam(shortName?: string): boolean {
  const code = (shortName || '').trim().toUpperCase();
  if (!code || code === 'TBA' || /-A$|-U\d+$|XI$/i.test(code)) return false;
  const base = code.replace(/[-\s]W$/i, '');
  return POPULAR_FULL_MEMBER_TEAMS.has(base);
}

// Return category ONLY for popular tournaments and full-member international series
function getCategoryForMatch(m: any): { key: string; label: string } | null {
  const comp = (m.competition || '').trim();
  const title = (m.title || '').trim();
  const teama = (m.teama?.short_name || '').trim();
  const teamb = (m.teamb?.short_name || '').trim();
  const combinedText = `${comp} ${title}`;

  for (const t of POPULAR_TOURNAMENTS) {
    if (t.pattern.test(combinedText) && (!t.exclude || !t.exclude.test(combinedText))) {
      return { key: t.key, label: t.label };
    }
  }

  if (MINOR_MATCH_EXCLUSION.test(combinedText)) {
    return null;
  }

  // Popular Tri-Series or Bilateral Tours strictly between Full-Member nations
  if (isPopularNationalTeam(teama) && isPopularNationalTeam(teamb)) {
    if (/tri[- ]?series/i.test(comp)) {
      if (/women/i.test(combinedText) || teama.toUpperCase().endsWith('-W') || teamb.toUpperCase().endsWith('-W')) {
        return { key: 'women_tri', label: "Women's Tri-Series" };
      }
      return { key: 'tri_series', label: 'Tri-Series' };
    }

    if (/tour of|series|test|odi|t20/i.test(`${combinedText} ${m.format_str || ''}`)) {
      const canonicalKey = [teama.toLowerCase(), teamb.toLowerCase()].sort().join('_vs_');
      return { key: canonicalKey, label: `${teama} vs ${teamb}` };
    }
  }

  return null;
}

export default function LiveScores() {
  const [activeTab, setActiveTab] = useState('featured');
  const [matches, setMatches] = useState<any[]>([]);
  const [oddsMap, setOddsMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load matches on mount + refresh only live scores cleanly at conservative interval
  useEffect(() => {
    let cancelled = false;
    let hasLiveMatches = false;

    const mapApiMatches = (items: any[]) => {
      const uniqueItems: any[] = [];
      const seenIds = new Set<number>();
      for (const m of items) {
        if (m.match_id && !seenIds.has(m.match_id)) {
          seenIds.add(m.match_id);
          uniqueItems.push(m);
        }
      }

      const mapped = uniqueItems.map((m: any) => {
        const istTiming = formatIndianDateTime(
          m.date_start_ist,
          m.date_start,
          m.timestamp_start
        );

        return {
          match_id: m.match_id,
          title: m.subtitle ? `${m.format_str || 'Match'} • ${m.subtitle}` : `${m.format_str || 'ODI'} • ${m.teama?.short_name || 'A'} vs ${m.teamb?.short_name || 'B'}`,
          status: m.status,
          status_label: m.status === 3 ? 'LIVE' : '',
          is_live: m.status === 3,
          is_upcoming: m.status === 1,
          competition: m.competition?.title || m.subtitle || '',
          format_str: m.format_str || '',
          teama: {
            name: m.teama?.name,
            short_name: m.teama?.short_name || m.teama?.name,
            scores_full: m.teama?.scores_full || m.teama?.scores || '',
            logo_url: m.teama?.logo_url,
          },
          teamb: {
            name: m.teamb?.name,
            short_name: m.teamb?.short_name || m.teamb?.name,
            scores_full: m.teamb?.scores_full || m.teamb?.scores || '',
            logo_url: m.teamb?.logo_url,
          },
          result_text: m.status === 2 ? (m.status_note || m.equation || '') : '',
          status_subtext: m.status === 3 ? (m.status_note || 'In Progress') : '',
          upcoming_date: istTiming.date,
          upcoming_time: istTiming.time,
          upcoming_full: istTiming.fullIst,
          has_points_table: true,
        };
      });

      mapped.sort((a, b) => {
        if (a.is_live && !b.is_live) return -1;
        if (!a.is_live && b.is_live) return 1;
        if (a.is_upcoming && !b.is_upcoming) return -1;
        if (!a.is_upcoming && b.is_upcoming) return 1;
        return 0;
      });

      return mapped;
    };

    let oddsDelayTimer: ReturnType<typeof setTimeout> | null = null;

    const syncLiveOdds = (mappedList: any[], immediate = false) => {
      const targetIds = mappedList
        .filter((m: any) => (m.is_live || m.is_upcoming) && getCategoryForMatch(m))
        .slice(0, 10)
        .map((m: any) => m.match_id);
      if (targetIds.length === 0) return;

      const run = () => {
        if (cancelled) return;
        void getMultipleMatchOdds(targetIds)
          .then((multi) => {
            if (!cancelled && multi) setOddsMap((prev) => ({ ...prev, ...multi }));
          })
          .catch(() => {});
      };

      if (immediate) {
        run();
      } else {
        oddsDelayTimer = setTimeout(run, 900);
      }
    };

    const fetchInitialMatches = async () => {
      try {
        const res = await getAllMatches();
        if (cancelled) return;
        const items = res?.items || [];
        if (items.length > 0) {
          const mappedApi = mapApiMatches(items);
          hasLiveMatches = mappedApi.some((m) => m.is_live);
          setMatches(mappedApi);
          syncLiveOdds(mappedApi);
        } else {
          setMatches((prev) => (prev.length > 0 ? prev : []));
        }
      } catch {
        if (!cancelled) {
          setMatches((prev) => (prev.length > 0 ? prev : []));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const refreshLiveOnly = async () => {
      if (cancelled || !hasLiveMatches || (typeof document !== 'undefined' && document.hidden)) return;
      try {
        // Refresh ONLY live matches (1 API call instead of 3)
        const liveRes = await getLiveMatches();
        if (cancelled || !liveRes?.items) return;
        const liveMapped = mapApiMatches(liveRes.items);
        hasLiveMatches = liveMapped.length > 0;
        const liveById = new Map(liveMapped.map((m) => [m.match_id, m]));
        setMatches((prev) => {
          const updated = prev.map((item) => liveById.get(item.match_id) || item);
          liveMapped.forEach((lm) => {
            if (!updated.some((u) => u.match_id === lm.match_id)) {
              updated.unshift(lm);
            }
          });
          return updated;
        });
        syncLiveOdds(liveMapped, true);
      } catch {
        // Keep last state on transient error
      }
    };

    fetchInitialMatches();
    const interval = setInterval(refreshLiveOnly, 45000);

    return () => {
      cancelled = true;
      if (oddsDelayTimer) clearTimeout(oddsDelayTimer);
      clearInterval(interval);
    };
  }, []);

  // Dynamically calculate category tabs based on the active matches list
  const dynamicTabs = useMemo(() => {
    const tabsMap = new Map<string, { key: string; label: string; count: number; hasLive: boolean }>();

    tabsMap.set('featured', {
      key: 'featured',
      label: 'Featured',
      count: matches.length,
      hasLive: matches.some((m) => m.is_live),
    });

    matches.forEach((m) => {
      const cat = getCategoryForMatch(m);
      if (!cat || !cat.key) return;

      if (!tabsMap.has(cat.key)) {
        tabsMap.set(cat.key, {
          key: cat.key,
          label: cat.label,
          count: 0,
          hasLive: false,
        });
      }

      const entry = tabsMap.get(cat.key)!;
      entry.count += 1;
      if (m.is_live) entry.hasLive = true;
    });

    return Array.from(tabsMap.values());
  }, [matches]);

  // Keep active tab valid if categories change
  useEffect(() => {
    if (activeTab !== 'featured' && !dynamicTabs.some((t) => t.key === activeTab)) {
      setActiveTab('featured');
    }
  }, [dynamicTabs, activeTab]);

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const amount = 300;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  };

  const filteredMatches = useMemo(() => {
    if (activeTab === 'featured') {
      const popularMatches = matches.filter((m) => Boolean(getCategoryForMatch(m)));
      return popularMatches.length > 0 ? popularMatches : matches;
    }
    return matches.filter((m) => {
      const cat = getCategoryForMatch(m);
      return cat?.key === activeTab;
    });
  }, [matches, activeTab]);

  return (
    <section id="live-matches" className="pt-4 pb-5 sm:pt-5 sm:pb-6 bg-white select-none">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6">
        {/* Header Tabs Row with Live Dynamic Updating Categories */}
        <div className="flex items-center justify-between border-b border-gray-200/90 pb-2 mb-3.5">
          {/* Left Dynamic Tabs with Red Underline */}
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto scrollbar-hide py-0.5 w-full">
            {dynamicTabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`text-xs sm:text-sm font-bold transition-all relative pb-2 whitespace-nowrap cursor-pointer ${isActive
                    ? 'text-gray-900 font-black after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-red-600'
                    : 'text-gray-500 hover:text-gray-800'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Carousel Row */}
        <div className="relative group">

          {/* Horizontal Match Cards */}
          {loading ? (
            <div className="flex gap-3 overflow-hidden pb-2 pt-1 select-none">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-[224px] sm:w-[250px] md:w-[265px] h-[156px] bg-white rounded-xl border border-gray-200/80 p-3.5 flex flex-col justify-between shrink-0 shadow-2xs animate-pulse"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="h-3 w-28 bg-gray-200/80 rounded" />
                    <div className="h-3 w-8 bg-gray-200/80 rounded" />
                  </div>
                  <div className="space-y-2 my-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-gray-200/80" />
                        <div className="h-3.5 w-16 bg-gray-200/80 rounded" />
                      </div>
                      <div className="h-3.5 w-12 bg-gray-200/80 rounded" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-gray-200/80" />
                        <div className="h-3.5 w-20 bg-gray-200/80 rounded" />
                      </div>
                      <div className="h-3.5 w-14 bg-gray-200/80 rounded" />
                    </div>
                  </div>
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <div className="h-2.5 w-28 bg-gray-100 rounded" />
                    <div className="h-2.5 w-8 bg-gray-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="py-6 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <p className="text-xs sm:text-sm text-gray-500 font-medium">
                No matches available in this tab right now.
              </p>
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="flex gap-2.5 sm:gap-3 overflow-x-auto pb-2 pt-1 scrollbar-hide snap-x snap-mandatory animate-in fade-in duration-300"
            >
              {filteredMatches.map((match, idx) => {
                const isUpcoming = match.is_upcoming || match.status === 1;
                const teamAScore = parseScoreAndOvers(match.teama?.scores_full);
                const teamBScore = parseScoreAndOvers(match.teamb?.scores_full);

                return (
                  <Link
                    key={`${match.match_id}-${idx}`}
                    to={`/match/${match.match_id}?tab=scorecard`}
                    className="group/card w-[224px] sm:w-[250px] md:w-[265px] min-h-[156px] bg-white rounded-xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-gray-300 hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between shrink-0 snap-start overflow-hidden font-match-card"
                  >
                    {/* Top Card Body */}
                    <div className="p-3.5 pb-2.5 flex-1 flex flex-col justify-between">
                      {/* Header line: Title & Live Badge */}
                      <div className="flex items-center justify-between mb-2 gap-1.5 min-h-[18px]">
                        <span className="text-[11px] font-medium text-gray-500 truncate max-w-[170px]">
                          {match.title}
                        </span>
                        {match.is_live || match.status_label === 'LIVE' ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase tracking-wider text-emerald-600 bg-emerald-50/90 border border-emerald-400/60 shrink-0">
                            LIVE
                          </span>
                        ) : null}
                      </div>

                      {/* Teams and Scores Area */}
                      <div className="space-y-1.5 my-1">
                        {/* Team A Row */}
                        <div className="flex items-center justify-between min-h-[22px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamFlag
                              teamName={match.teama?.name}
                              shortName={match.teama?.short_name}
                              logoUrl={match.teama?.logo_url}
                              size="xs"
                            />
                            <span className="font-semibold text-xs sm:text-[13px] text-gray-800 tracking-tight truncate">
                              {match.teama?.short_name || match.teama?.name}
                            </span>
                          </div>

                          {/* Right side: Score or Upcoming Date or Delayed Badge */}
                          <div className="shrink-0 pl-2 text-right">
                            {isUpcoming ? (
                              <span className="text-[11px] font-medium text-gray-500 block leading-tight">
                                {match.upcoming_date || ''}
                              </span>
                            ) : match.match_badge ? (
                              <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-200/80">
                                {match.match_badge}
                              </span>
                            ) : teamAScore.score ? (
                              <span className="font-live-score font-bold text-gray-950 text-sm sm:text-[15px] tracking-tight">
                                {teamAScore.score}
                                {teamAScore.overs && (
                                  <span className="font-match-card font-normal text-gray-400 text-[11px] ml-1">
                                    {teamAScore.overs}
                                  </span>
                                )}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* Team B Row */}
                        <div className="flex items-center justify-between min-h-[22px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamFlag
                              teamName={match.teamb?.name}
                              shortName={match.teamb?.short_name}
                              logoUrl={match.teamb?.logo_url}
                              size="xs"
                            />
                            <span className="font-semibold text-xs sm:text-[13px] text-gray-800 tracking-tight truncate">
                              {match.teamb?.short_name || match.teamb?.name}
                            </span>
                          </div>

                          {/* Right side: Score or Upcoming Time */}
                          <div className="shrink-0 pl-2 text-right">
                            {isUpcoming ? (
                              <span className="font-live-score font-bold text-gray-900 text-sm block leading-tight">
                                {match.upcoming_time || ''}
                              </span>
                            ) : teamBScore.score ? (
                              <span className="font-live-score font-bold text-gray-950 text-sm sm:text-[15px] tracking-tight">
                                {teamBScore.score}
                                {teamBScore.overs && (
                                  <span className="font-match-card font-normal text-gray-400 text-[11px] ml-1">
                                    {teamBScore.overs}
                                  </span>
                                )}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Result / Status subtext line with Smooth Scrolling Marquee */}
                      <div className="min-h-[18px] flex items-center mt-1.5 overflow-hidden w-full relative">
                        {(() => {
                          const statusText =
                            [match.result_text, match.status_subtext].filter(Boolean).join(' • ') ||
                            (isUpcoming
                              ? match.upcoming_full
                                ? `Starts ${match.upcoming_full}`
                                : `Starts ${match.upcoming_date} • ${match.upcoming_time} IST`
                              : '');

                          if (!statusText) return <div className="h-[18px]" />;

                          return (
                            <p
                              title={statusText}
                              className="text-[11px] font-medium text-[#1a73e8] tracking-tight truncate w-full"
                            >
                              {statusText}
                            </p>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Card Footer Bar: Live Odds / Schedule > | Scorecard > */}
                    <div className="bg-gray-50/90 border-t border-gray-100 px-3.5 py-2 flex items-center justify-between text-[11px] font-semibold text-gray-500 font-btn-action">
                      {(() => {
                        const matchOdds = oddsMap[String(match.match_id)]?.live_odds?.matchodds;
                        const backA = matchOdds?.teama?.back;
                        const backB = matchOdds?.teamb?.back;
                        if (backA && backB && Number(backA) > 0 && Number(backB) > 0) {
                          const favName = Number(backA) <= Number(backB)
                            ? match.teama?.short_name
                            : match.teamb?.short_name;
                          const favOdd = Number(backA) <= Number(backB) ? backA : backB;
                          return (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/70 font-numeric">
                              {favName} {favOdd}
                            </span>
                          );
                        }
                        return match.has_points_table !== false ? (
                          <span className="hover:text-red-600 transition-colors">
                            Schedule &gt;
                          </span>
                        ) : (
                          <span />
                        );
                      })()}
                      <span className="text-red-600 font-extrabold hover:text-red-700 flex items-center gap-0.5 group-hover/card:translate-x-0.5 transition-transform">
                        Scorecard &gt;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Centered All Fixtures Action Button & Left/Right Scroll Arrows */}
        <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 mt-3.5 pt-1">
          <button
            type="button"
            onClick={() => scroll('left')}
            aria-label="Scroll left"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-[background-color,border-color,color,transform] active:scale-95 shrink-0"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('featured');
              scrollRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
              setIsModalOpen(true);
            }}
            className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-white hover:bg-red-50/70 border border-gray-200 hover:border-red-300 text-xs sm:text-sm font-extrabold text-red-600 hover:text-red-700 flex items-center gap-1.5 transition-[background-color,border-color,color,transform] shadow-2xs active:scale-95 cursor-pointer"
          >
            <span>All Fixtures</span>
            <span>→</span>
          </button>

          <button
            type="button"
            onClick={() => scroll('right')}
            aria-label="Scroll right"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-gray-200 text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-red-600 hover:border-red-300 flex items-center justify-center cursor-pointer transition-[background-color,border-color,color,transform] active:scale-95 shrink-0"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* All Fixtures & Matches Full View Modal */}
      <AllFixturesModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        matches={matches}
      />
    </section>
  );
}
