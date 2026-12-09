// EntitySport Cricket API Service (Cricket Exchange API)
// Documentation: https://www.doc.entitysport.com/cricket-exchange

import type {
  FullMatchData,
  SquadPlayer,
  FallOfWicket,
  PlayerCareerData,
  PlayerProfileResponse,
  PlayerSearchResponse,
  Competition,
  CompetitionSquadsResponse,
  CompetitionStatsResponse,
  MatchStatisticsResponse,
  MatchInningsCommentaryResponse,
  MatchBallEventResponse,
  MatchWagonWheelResponse,
  MatchOddsResponse,
  SettledOddsResponse,
  TeamDetails,
  TeamsListResponse,
  ICCRankingsResponse,
} from '../types';

const API_BASE = 'https://rest.entitysport.com/exchange';
const rawToken = import.meta.env.VITE_ENTITYSPORT_API_TOKEN;
const API_TOKEN = (rawToken || '').trim();

interface EntitySportResponse<T> {
  status: string;
  response: T;
  etag?: string;
  modified?: string;
  datetime?: string;
  api_version?: string;
}

// Multi-layer cache: in-memory + persistent localStorage + cross-tab BroadcastChannel + stale fallback
const cache = new Map<string, { data: any; expiry: number }>();
const staleCache = new Map<string, any>();
const inFlight = new Map<string, Promise<any>>();
const restrictedCache = new Map<string, number>();

const FETCH_TIMEOUT_MS = 8500;
const PERSIST_CACHE_PREFIX = 'bx_es_v1_';
const RESTRICTED_TTL_MS = 30 * 60 * 1000; // 30 minutes negative cache for 403/restricted APIs

const broadcastChannel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('bx_es_cache_sync') : null;

if (broadcastChannel) {
  broadcastChannel.onmessage = (evt) => {
    const msg = evt?.data;
    if (msg?.key && msg?.entry?.data !== undefined && msg?.entry?.expiry > Date.now()) {
      cache.set(msg.key, msg.entry);
      staleCache.set(msg.key, msg.entry.data);
    }
  };
}

function buildPersistKey(endpoint: string, params: Record<string, string>): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return `${PERSIST_CACHE_PREFIX}${endpoint}${sorted ? `?${sorted}` : ''}`;
}

function readPersistentCache<T>(storageKey: string): { data: T; expiry: number } | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data !== undefined && typeof parsed.expiry === 'number') {
      return parsed as { data: T; expiry: number };
    }
  } catch {
    // Ignore localStorage parse errors
  }
  return null;
}

function writePersistentCache<T>(storageKey: string, data: T, ttlMs: number): void {
  if (ttlMs <= 0) return;
  const entry = { data, expiry: Date.now() + ttlMs };
  cache.set(storageKey, entry);
  staleCache.set(storageKey, data);

  try {
    const serialized = JSON.stringify(entry);
    // Only persist reasonably sized payloads (< 350 KB)
    if (serialized.length < 350_000) {
      localStorage.setItem(storageKey, serialized);
    }
  } catch {
    // Ignore localStorage quota exceeded cleanly
  }

  try {
    broadcastChannel?.postMessage({ key: storageKey, entry });
  } catch {
    // Ignore channel errors
  }
}

class EntitySportHttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new EntitySportHttpError(
        response.status,
        `EntitySport API error: ${response.status} ${response.statusText}`
      );
    }
    const data: EntitySportResponse<T> = await response.json();
    if (data.status !== 'ok') {
      throw new Error(`EntitySport API returned status: ${data.status}`);
    }
    return data.response;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchFromEntitySport<T>(
  endpoint: string,
  params: Record<string, string> = {},
  cacheTtlMs: number = 30000,
  resolveDynamicTtl?: (result: T) => number
): Promise<T> {
  const storageKey = buildPersistKey(endpoint, params);

  // Skip restricted (403) endpoints cleanly without burning repeat hits
  const restrictedUntil = restrictedCache.get(storageKey);
  if (restrictedUntil && Date.now() < restrictedUntil) {
    throw new EntitySportHttpError(403, 'EntitySport API error: 403 Forbidden (cached)');
  }

  if (cacheTtlMs > 0) {
    const mem = cache.get(storageKey);
    if (mem && Date.now() < mem.expiry) {
      return mem.data as T;
    }

    const persisted = readPersistentCache<T>(storageKey);
    if (persisted) {
      staleCache.set(storageKey, persisted.data);
      if (Date.now() < persisted.expiry) {
        cache.set(storageKey, persisted);
        return persisted.data;
      }
    }
  }

  // Deduplicate simultaneous calls for the same endpoint & params
  const pending = inFlight.get(storageKey);
  if (pending) {
    return pending as Promise<T>;
  }

  const url = new URL(`${API_BASE}${endpoint}`);
  url.searchParams.set('token', API_TOKEN);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const requestPromise = (async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await fetchJsonWithTimeout<T>(url.toString());
        const effectiveTtl = resolveDynamicTtl ? resolveDynamicTtl(result) : cacheTtlMs;
        writePersistentCache(storageKey, result, effectiveTtl);
        return result;
      } catch (err) {
        lastError = err;
        // Never retry client/plan errors (400/401/403/404) — avoids doubling hits
        if (err instanceof EntitySportHttpError && err.statusCode >= 400 && err.statusCode < 500) {
          if (err.statusCode === 403) {
            restrictedCache.set(storageKey, Date.now() + RESTRICTED_TTL_MS);
          }
          break;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }

    // Serve last known good response on transient outage instead of blanking UI
    if (staleCache.has(storageKey)) {
      return staleCache.get(storageKey) as T;
    }
    throw lastError;
  })().finally(() => {
    inFlight.delete(storageKey);
  });

  inFlight.set(storageKey, requestPromise);
  return requestPromise;
}

// ============================================================
// API METHODS (Optimized TTLs for Low Hit Usage)
// ============================================================

export async function getLiveMatches() {
  return fetchFromEntitySport<{ items: any[] }>(
    '/matches',
    {
      status: '3', // live
      per_page: '20',
    },
    25000 // 25s persistent cache for live list
  );
}

export async function getUpcomingMatches() {
  return fetchFromEntitySport<{ items: any[] }>(
    '/matches',
    {
      status: '1', // upcoming
      per_page: '20',
    },
    300000 // 5m persistent cache for upcoming
  );
}

export async function getRecentMatches() {
  return fetchFromEntitySport<{ items: any[] }>(
    '/matches',
    {
      status: '2', // completed
      per_page: '20',
      order: 'desc',
    },
    900000 // 15m persistent cache for completed
  );
}

let allMatchesInFlight: Promise<{ items: any[] }> | null = null;
let lastAllMatches: { items: any[] } | null = null;

export async function getAllMatches() {
  if (allMatchesInFlight) {
    return allMatchesInFlight;
  }

  allMatchesInFlight = (async () => {
    // Concurrently fetch live, upcoming, and recent completed matches
    const [liveRes, upcomingRes, recentRes] = await Promise.allSettled([
      getLiveMatches(),
      getUpcomingMatches(),
      getRecentMatches(),
    ]);

    const liveItems = liveRes.status === 'fulfilled' ? liveRes.value?.items || [] : [];
    const upcomingItems = upcomingRes.status === 'fulfilled' ? upcomingRes.value?.items || [] : [];
    const recentItems = recentRes.status === 'fulfilled' ? recentRes.value?.items || [] : [];

    // Combine with LIVE first, then Upcoming fixtures, then Recent completed
    const combined = [...liveItems, ...upcomingItems, ...recentItems];

    // De-duplicate by match_id
    const uniqueItems: any[] = [];
    const seenIds = new Set<number>();
    for (const m of combined) {
      if (m && m.match_id && !seenIds.has(m.match_id)) {
        seenIds.add(m.match_id);
        uniqueItems.push(m);
      }
    }

    if (uniqueItems.length > 0) {
      const result = { items: uniqueItems };
      lastAllMatches = result;
      return result;
    }

    return lastAllMatches || { items: [] };
  })().finally(() => {
    allMatchesInFlight = null;
  });

  return allMatchesInFlight;
}

/**
 * Fetches all match details, scorecard, playing XI, and live ball-by-ball commentary in one call.
 * Handles calculation of Did Not Bat, Fall of Wickets normalization, and live updates.
 */
export async function getFullMatchData(matchId: number, bypassCache: boolean = false): Promise<FullMatchData> {
  // Query EntitySport Cricket Exchange /matches/${matchId}/info
  let data: any = null;
  try {
    data = await fetchFromEntitySport<any>(
      `/matches/${matchId}/info`,
      {},
      bypassCache ? 0 : 18000,
      (res) => {
        const status = Number(res?.match_info?.status ?? res?.status);
        // Completed/cancelled match info won't change — cache for 30 minutes
        if (status === 2 || status === 4) return 1_800_000;
        // Upcoming match — cache 3 minutes unless right about to start
        if (status === 1) return 180_000;
        return 18_000;
      }
    );
  } catch {
    // Fallback to scorecard and live endpoints if info fails
    const [scRes, liveRes] = await Promise.allSettled([
      fetchFromEntitySport<any>(`/matches/${matchId}/scorecard`, {}, bypassCache ? 0 : 5000),
      fetchFromEntitySport<any>(`/matches/${matchId}/live`, {}, bypassCache ? 0 : 3000),
    ]);
    const sc = scRes.status === 'fulfilled' ? scRes.value : null;
    const lv = liveRes.status === 'fulfilled' ? liveRes.value : null;
    if (sc || lv) {
      data = {
        match_info: sc || lv,
        scorecard: sc ? { innings: sc.innings || [] } : { innings: [] },
        live: lv,
        man_of_the_match: sc?.man_of_the_match || null,
        players: sc?.players || lv?.players || [],
      };
    }
  }

  if (!data) {
    throw new Error('Match details not found or currently unavailable from API.');
  }

  const matchInfo = data.match_info || data;
  const scorecard = data.scorecard ? { innings: data.scorecard.innings || [] } : { innings: [] };
  const live = data.live || null;
  const man_of_the_match = data.man_of_the_match || null;

  // Extract squads and playing 11
  const p11 = data['match-playing11'];
  let playing11 = {
    teama: { squads: [] as SquadPlayer[] },
    teamb: { squads: [] as SquadPlayer[] },
  };

  if (p11?.teama?.squads || p11?.teamb?.squads) {
    playing11 = {
      teama: {
        squads: (p11.teama?.squads || []).map((p: any) => ({
          player_id: p.player_id || p.pid,
          name: p.name || p.short_name,
          role: (p.role || 'all').toLowerCase(),
          role_str: p.role_str || (p.role ? `(${p.role.toUpperCase()})` : ''),
          playing11: String(p.playing11) === 'true',
          is_captain: p.role_str?.includes('C') || false,
          is_keeper: p.role_str?.includes('WK') || false,
        })),
      },
      teamb: {
        squads: (p11.teamb?.squads || []).map((p: any) => ({
          player_id: p.player_id || p.pid,
          name: p.name || p.short_name,
          role: (p.role || 'all').toLowerCase(),
          role_str: p.role_str || (p.role ? `(${p.role.toUpperCase()})` : ''),
          playing11: String(p.playing11) === 'true',
          is_captain: p.role_str?.includes('C') || false,
          is_keeper: p.role_str?.includes('WK') || false,
        })),
      },
    };
  } else if (data.players && Array.isArray(data.players)) {
    const teamaSquads: SquadPlayer[] = [];
    const teambSquads: SquadPlayer[] = [];
    const teamaName = (matchInfo.teama?.name || '').toLowerCase();
    const teambName = (matchInfo.teamb?.name || '').toLowerCase();
    const teamaShort = (matchInfo.teama?.short_name || '').toLowerCase();
    const teambShort = (matchInfo.teamb?.short_name || '').toLowerCase();

    data.players.forEach((p: any) => {
      const squadItem: SquadPlayer = {
        player_id: p.pid || p.player_id,
        name: p.title || p.name || p.short_name,
        role: (p.playing_role || p.role || 'all').toLowerCase(),
        role_str: p.role_str || (p.playing_role ? `(${p.playing_role.toUpperCase()})` : ''),
        playing11: true,
      };

      const pNat = (p.nationality || '').toLowerCase();
      const pCountry = (p.country || '').toLowerCase();

      if ((pNat && teamaName.includes(pNat)) || (pCountry && teamaShort === pCountry)) {
        teamaSquads.push(squadItem);
      } else if ((pNat && teambName.includes(pNat)) || (pCountry && teambShort === pCountry)) {
        teambSquads.push(squadItem);
      } else if (teamaSquads.length < 11) {
        teamaSquads.push(squadItem);
      } else {
        teambSquads.push(squadItem);
      }
    });

    playing11 = {
      teama: { squads: teamaSquads },
      teamb: { squads: teambSquads },
    };
  }

  // Normalize fall of wickets & did not bat in each inning
  if (scorecard.innings && scorecard.innings.length > 0) {
    scorecard.innings = scorecard.innings.map((inn: any) => {
      const normalizedFows: FallOfWicket[] = (inn.fows || []).map((f: any, idx: number) => ({
        name: f.name || 'Wicket',
        batsman_id: f.batsman_id || 0,
        balls: f.balls || 0,
        wkt_nbr: f.wkt_nbr || f.number || idx + 1,
        number: f.number || f.wkt_nbr || idx + 1,
        score: f.score ?? f.score_at_dismissal ?? 0,
        score_at_dismissal: f.score_at_dismissal ?? f.score ?? 0,
        overs: f.overs ?? f.overs_at_dismissal ?? '0.0',
        overs_at_dismissal: f.overs_at_dismissal ?? f.overs ?? '0.0',
        dismissal: f.dismissal || f.how_out || 'dismissed',
        how_out: f.how_out || f.dismissal || '',
        runs: f.runs ?? 0,
      }));

      return {
        ...inn,
        fows: normalizedFows,
        did_not_bat: inn.did_not_bat || [],
      };
    });
  }

  return {
    match: matchInfo,
    scorecard,
    playing11,
    live,
    man_of_the_match,
  };
}

export async function getMatchDetails(matchId: number) {
  const full = await getFullMatchData(matchId);
  return full.match;
}

export async function getMatchScorecard(matchId: number) {
  const full = await getFullMatchData(matchId);
  return full.scorecard;
}

export async function getCompetitions(
  status?: 'live' | 'fixture' | 'result',
  page = 1,
  perPage = 30
) {
  const params: Record<string, string> = {
    per_page: String(perPage),
    paged: String(page),
  };
  if (status) params.status = status;

  return fetchFromEntitySport<{ items: Competition[]; total_items?: number; total_pages?: number }>(
    '/competitions',
    params,
    1_800_000 // 30m cache
  );
}

export async function getCompetitionInfo(cid: number | string) {
  return fetchFromEntitySport<Competition>(`/competitions/${cid}/info`, {}, 1_800_000);
}

export async function getCompetitionMatches(
  cid: number | string,
  page = 1,
  perPage = 50
) {
  return fetchFromEntitySport<{ items: any[]; total_items?: number; total_pages?: number }>(
    `/competitions/${cid}/matches`,
    { per_page: String(perPage), paged: String(page) },
    300_000 // 5m cache
  );
}

export async function getCompetitionSquads(cid: number | string) {
  return fetchFromEntitySport<CompetitionSquadsResponse>(
    `/competitions/${cid}/squads`,
    {},
    1_800_000 // 30m cache
  );
}

export async function getCompetitionStats(
  cid: number | string,
  statType?: string,
  format?: string,
  page = 1,
  perPage = 25
) {
  const endpoint = statType
    ? `/competitions/${cid}/stats/${encodeURIComponent(statType)}`
    : `/competitions/${cid}/stats`;
  const params: Record<string, string> = {
    per_page: String(perPage),
    paged: String(page),
  };
  if (format) params.format = format;

  return fetchFromEntitySport<CompetitionStatsResponse>(endpoint, params, 300_000);
}

export function getMatchStatusLabel(status: number): string {
  switch (status) {
    case 1:
      return 'Upcoming';
    case 2:
      return 'Completed';
    case 3:
      return 'Live';
    case 4:
      return 'Cancelled';
    default:
      return 'Scheduled';
  }
}

export function getMatchStatusColor(status: number): string {
  switch (status) {
    case 1:
      return 'text-emerald-700 bg-emerald-50 border border-emerald-200';
    case 2:
      return 'text-gray-700 bg-gray-100 border border-gray-200';
    case 3:
      return 'text-red-700 bg-red-50 border border-red-200';
    case 4:
      return 'text-amber-700 bg-amber-50 border border-amber-200';
    default:
      return 'text-gray-700 bg-gray-100 border border-gray-200';
  }
}

export function formatMatchDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const isoStr = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + (dateStr.endsWith('Z') ? '' : 'Z');
    const date = new Date(isoStr);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('en-US', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

export function formatMatchTime(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const isoStr = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + (dateStr.endsWith('Z') ? '' : 'Z');
    const date = new Date(isoStr);
    if (!isNaN(date.getTime())) {
      const timeStr = date.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return `${timeStr} IST`;
    }
    return '';
  } catch {
    return '';
  }
}

// ============================================================
// MATCH ADVANCED ENDPOINTS (Wagon Wheel, Stats, Innings Comm, Ball Event)
// ============================================================

export async function getMatchWagonWheel(matchId: number | string): Promise<MatchWagonWheelResponse> {
  try {
    const res = await fetchFromEntitySport<any>(`/matches/${matchId}/wagons`, {}, 300_000);
    const shots = Array.isArray(res)
      ? res
      : Array.isArray(res?.wagons)
        ? res.wagons
        : Array.isArray(res?.items)
          ? res.items
          : [];
    return { available: true, wagons: shots, raw: res };
  } catch (err: any) {
    const msg = String(err?.message || '');
    return {
      available: false,
      reason: msg.includes('403')
        ? 'Wagon Wheel feed requires the EntitySport Wagon Wheel API add-on on this token.'
        : 'Wagon Wheel shot map is currently unavailable for this match.',
      wagons: [],
    };
  }
}

export async function getMatchStatistics(matchId: number | string): Promise<MatchStatisticsResponse> {
  return fetchFromEntitySport<MatchStatisticsResponse>(
    `/matches/${matchId}/statistics`,
    {},
    120_000
  );
}

export async function getMatchInningsCommentary(
  matchId: number | string,
  inningNumber: number | string
): Promise<MatchInningsCommentaryResponse> {
  return fetchFromEntitySport<MatchInningsCommentaryResponse>(
    `/matches/${matchId}/innings/${inningNumber}/commentary`,
    {},
    25_000
  );
}

export async function getMatchBallEvent(matchId: number | string): Promise<MatchBallEventResponse> {
  return fetchFromEntitySport<MatchBallEventResponse>(
    `/matches/${matchId}/ballevent`,
    {},
    8_000
  );
}

// ============================================================
// MATCH ODDS ENDPOINTS (Live Odds, Multi Odds, Settled Odds)
// ============================================================

export async function getMatchOdds(matchId: number | string): Promise<MatchOddsResponse> {
  return fetchFromEntitySport<MatchOddsResponse>(`/matches/${matchId}/odds`, {}, 20_000);
}

export async function getMultipleMatchOdds(
  matchIds: Array<number | string>
): Promise<Record<string, MatchOddsResponse>> {
  const cleanIds = matchIds.map((id) => String(id).trim()).filter(Boolean);
  if (cleanIds.length === 0) return {};

  try {
    const res = await fetchFromEntitySport<Record<string, MatchOddsResponse>>(
      '/matchesmultiodds',
      { match_id: cleanIds.join(',') },
      20_000
    );
    if (res && typeof res === 'object') {
      return res;
    }
  } catch {
    // Fallback skipped when bulk odds fails to conserve hits
  }

  return {};
}

export async function getMatchSettledOdds(matchId: number | string): Promise<SettledOddsResponse> {
  try {
    const res = await fetchFromEntitySport<any>(`/matches/${matchId}/settleodds`, {}, 300_000);
    const items = Array.isArray(res?.session_odds)
      ? res.session_odds
      : Array.isArray(res?.items)
        ? res.items
        : Array.isArray(res)
          ? res
          : [];
    return { available: true, items, raw: res };
  } catch (err: any) {
    const msg = String(err?.message || '');
    return {
      available: false,
      reason: msg.includes('403')
        ? 'Settled Odds history requires the EntitySport Settled Odds API add-on on this token.'
        : 'Settled odds are not yet available for this match.',
      items: [],
    };
  }
}

// ============================================================
// TEAMS APIs (List, Info, Matches, Players)
// ============================================================

export async function getTeamsList(page = 1, perPage = 30, search = ''): Promise<TeamsListResponse> {
  const params: Record<string, string> = {
    paged: String(page),
    per_page: String(perPage),
  };
  if (search.trim()) params.search = search.trim();
  return fetchFromEntitySport<TeamsListResponse>('/teams', params, 3_600_000);
}

export async function getTeamInfo(teamId: number | string): Promise<TeamDetails> {
  return fetchFromEntitySport<TeamDetails>(`/teams/${teamId}`, {}, 3_600_000);
}

export async function getTeamMatches(teamId: number | string, page = 1, perPage = 20) {
  return fetchFromEntitySport<{ items: any[]; total_items: number; total_pages: number }>(
    `/teams/${teamId}/matches`,
    { paged: String(page), per_page: String(perPage) },
    300_000
  );
}

export async function getTeamPlayers(teamId: number | string, page = 1, perPage = 40) {
  return fetchFromEntitySport<{ items: any[]; total_items: number; total_pages: number }>(
    `/teams/${teamId}/player`,
    { paged: String(page), per_page: String(perPage) },
    3_600_000
  );
}

// ============================================================
// PLAYER SEARCH, PROFILE & CAREER STATISTICS APIs
// ============================================================

export async function searchPlayers(
  search: string,
  page = 1,
  perPage = 24
): Promise<PlayerSearchResponse> {
  const params: Record<string, string> = {
    paged: String(page),
    per_page: String(perPage),
  };
  if (search.trim()) params.search = search.trim();
  return fetchFromEntitySport<PlayerSearchResponse>('/players', params, 1_800_000);
}

export async function getPlayerProfile(playerId: number | string): Promise<PlayerProfileResponse | null> {
  if (!playerId || Number(playerId) <= 0) return null;
  try {
    const res = await fetchFromEntitySport<PlayerProfileResponse>(`/players/${playerId}`, {}, 3_600_000);
    if (res && res.player) return res;
  } catch (err) {
    console.warn(`Could not load profile for player ${playerId}:`, err);
  }
  return null;
}

export async function getPlayerCareerStats(playerId: number | string, _playerName?: string): Promise<PlayerCareerData | null> {
  // Query real API /players/{playerId}/stats
  if (playerId && Number(playerId) > 0) {
    try {
      const data = await fetchFromEntitySport<any>(`/players/${playerId}/stats`, {}, 3_600_000);
      if (data && data.player) {
        return {
          player: data.player,
          batting: data.batting || {},
          bowling: data.bowling || {},
        };
      }
    } catch (err) {
      console.warn(`Could not load stats for player ${playerId}:`, err);
    }
  }

  return null;
}

// ============================================================
// ICC CRICKET RANKINGS API
// ============================================================

export async function getICCRankings(): Promise<ICCRankingsResponse> {
  return fetchFromEntitySport<ICCRankingsResponse>('/iccranks', {}, 7_200_000);
}

export function getEntitySportApiToken(): string {
  return API_TOKEN;
}
