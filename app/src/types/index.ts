// ============================================================
// Big X Sports 360 — Type Definitions
// ============================================================

// ---- Supabase Content Types ----

export interface Banner {
  id: string;
  title: string | null;
  image_path: string;
  mobile_image_path?: string | null;
  target_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tournament {
  id: string;
  title: string;
  category?: string;
  image_path: string;
  redirect_url: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OtherSport {
  id: string;
  name: string;
  slug?: string;
  category?: string;
  image: string;
  redirect_url: string;
  leagues?: string;
  badge?: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Blog {
  id: string;
  original_url: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  category: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Video {
  id: string;
  youtube_url: string;
  youtube_video_id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  url: string;
  display_order: number;
  is_active: boolean;
  updated_at: string;
}

export interface WebsiteSetting {
  id: string;
  setting_key: string;
  setting_value: string;
  updated_at: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribed_at: string;
  is_active: boolean;
}

export interface AdminProfile {
  user_id: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityItem {
  id: string;
  action_type: 'created' | 'updated' | 'deleted' | 'published';
  entity_type: 'banner' | 'tournament' | 'blog' | 'video' | 'social_link' | 'settings' | 'other_sport';
  entity_title: string;
  entity_id?: string;
  details?: string;
  status?: string;
  image_path?: string | null;
  link?: string;
  created_at: string;
}

// ---- EntitySport Types ----

export interface CricketMatch {
  match_id: number;
  title: string;
  short_title: string;
  subtitle: string;
  format: number;
  format_str: string;
  status: number;
  status_str: string;
  status_note: string;
  verified: string;
  pre_squad: string;
  odds_available: string;
  game_state: number;
  game_state_str: string;
  domestic: string;
  competition: Competition;
  teama: Team;
  teamb: Team;
  date_start: string;
  date_end: string;
  timestamp_start: number;
  timestamp_end: number;
  date_start_ist: string;
  date_end_ist: string;
  venue: Venue;
  umpires: string;
  referee: string;
  equation: string;
  live: string;
  result: string;
  result_type: number;
  win_margin: string;
  winning_team_id: number;
  commentary: number;
  wagon: number;
  latest_inning_number: number;
  presquad_time: string;
  verify_time: string;
  toss?: Toss;
}

export interface Competition {
  cid: number;
  title: string;
  abbr: string;
  type: string;
  category: string;
  match_format: string;
  game_format?: string;
  season: string;
  status: string;
  datestart: string;
  dateend: string;
  country: string;
  total_matches: string;
  total_rounds: string;
  total_teams: string;
}

export interface Team {
  team_id: number;
  name: string;
  short_name: string;
  logo_url: string;
  scores_full?: string;
  scores?: string;
  overs?: string;
  thumb_url?: string;
}

export interface Venue {
  venue_id: string;
  name: string;
  location: string;
  country: string;
  timezone: string;
}

export interface Toss {
  text: string;
  winner: number;
  decision: number;
}

export interface MatchScorecard {
  match_id?: number | string;
  innings: Innings[];
}

export interface Innings {
  iid?: number | string;
  number: number;
  name: string;
  short_name?: string;
  status?: number;
  result?: number;
  batting_team_id?: number;
  fielding_team_id?: number;
  scores: string;
  scores_full: string;
  batsmen: Batsman[];
  bowlers: Bowler[];
  fows?: FallOfWicket[];
  extras?: string;
  equations?: string;
  current_partnership?: string;
  did_not_bat?: Array<string | { player_id?: string | number; name: string }>;
}

export interface Batsman {
  name: string;
  batsman_id: number | string;
  batting?: number | string | boolean;
  position?: number | string;
  role?: string;
  role_str?: string;
  runs: number | string;
  balls_faced: number | string;
  fours: number | string;
  sixes: number | string;
  run0?: number | string;
  run1?: number | string;
  run2?: number | string;
  run3?: number | string;
  run5?: number | string;
  how_out?: string;
  dismissal?: string;
  strike_rate: string | number;
  thumb_url?: string;
}

export interface Bowler {
  name: string;
  bowler_id: number | string;
  bowling?: number | string | boolean;
  position?: number | string;
  overs: string;
  maidens: number | string;
  runs_conceded: number | string;
  wickets: number | string;
  noballs?: number | string;
  wides?: number | string;
  econ: string | number;
  run0?: number | string;
  bowledcount?: number | string;
  lbwcount?: number | string;
  thumb_url?: string;
}

export interface FallOfWicket {
  name: string;
  batsman_id?: string | number;
  balls?: number | string;
  wkt_nbr?: number;
  number?: number;
  score?: number | string;
  score_at_dismissal?: number | string;
  overs?: string;
  overs_at_dismissal?: string;
  how_out?: string;
  dismissal?: string;
  runs?: number | string;
}

export interface SquadPlayer {
  player_id: string | number;
  name: string;
  role: 'bat' | 'bowl' | 'all' | 'wk' | string;
  role_str?: string;
  substitute?: string | boolean;
  playing11?: string | boolean;
  is_captain?: boolean;
  is_keeper?: boolean;
}

export interface CommentaryItem {
  event_id?: string;
  event?: string;
  over: string;
  ball: string;
  score: number;
  commentary: string;
  noball_dismissal?: boolean;
  text?: string;
  timestamp?: number;
  run: number;
  noball_run?: string | number;
  wide_run?: string | number;
  bye_run?: string | number;
  legbye_run?: string | number;
  bat_run?: string | number;
  six?: boolean;
  four?: boolean;
  freehit?: boolean;
  xball?: number;
}

export interface LiveScoreData {
  mid?: number;
  status?: number;
  status_str?: string;
  game_state?: number;
  game_state_str?: string;
  status_note?: string;
  team_batting?: string;
  team_bowling?: string;
  live_inning_number?: number;
  live_score?: {
    runs?: number;
    overs?: number | string;
    wickets?: number;
    target?: number | string;
    runrate?: number | string;
    required_runrate?: number | string;
  };
  batsmen?: Batsman[];
  bowlers?: Bowler[];
  commentaries?: CommentaryItem[];
}

export interface PlayerCareerStatsFormat {
  matches: number | string;
  innings: number | string;
  notout?: number | string;
  runs?: number | string;
  balls?: number | string;
  highest?: number | string;
  run100?: number | string;
  run50?: number | string;
  run4?: number | string;
  run6?: number | string;
  average?: string | number;
  strike?: string | number;
  catches?: number | string;
  stumpings?: number | string;
  overs?: number | string;
  wickets?: number | string;
  bestinning?: string;
  econ?: string | number;
  wicket4i?: number | string;
  wicket5i?: number | string;
}

export interface PlayerProfile {
  pid: number | string;
  title: string;
  short_name?: string;
  first_name?: string;
  last_name?: string;
  birthdate?: string;
  birthplace?: string;
  country?: string;
  nationality?: string;
  playing_role?: string;
  batting_style?: string;
  bowling_style?: string;
  bowling_type?: string;
  fielding_position?: string;
  facebook_profile?: string;
  twitter_profile?: string;
  instagram_profile?: string;
  logo_url?: string;
  thumb_url?: string;
}

export interface PlayerInjuryInfo {
  status?: string;
  reason?: string;
  details?: string;
  return_date?: string;
  [key: string]: any;
}

export interface PlayerProfileResponse {
  player: PlayerProfile;
  injury?: PlayerInjuryInfo | any[] | null;
}

export interface PlayerSearchResponse {
  items: PlayerProfile[];
  total_items: number;
  total_pages: number;
}

// ---- Competition Extended Types ----

export interface CompetitionSquadGroup {
  title?: string;
  team_id?: number;
  format?: string;
  format_str?: string;
  team?: TeamDetails;
  players?: SquadPlayer[];
}

export interface CompetitionSquadsResponse {
  squad_type?: string;
  squads: CompetitionSquadGroup[];
}

export interface CompetitionStatTypeGroup {
  group_title: string;
  types: Record<string, string>;
}

export interface CompetitionStatsResponse {
  stats: any[];
  total_items: number;
  total_pages: number;
  formats?: string[];
  stat_types?: CompetitionStatTypeGroup[];
  format?: string;
  teams?: Team[];
}

// ---- Match Statistics, Wagon Wheel, Innings Commentary & Ball Event ----

export interface MatchStatisticsInning {
  inning_id?: number;
  number?: number;
  name?: string;
  runs?: number;
  overs?: string | number;
  wickets?: number;
  batting_team_id?: number;
  fielding_team_id?: number;
  statistics?: {
    manhattan?: Array<{ over: number; runs: number }>;
    worm?: Array<{ over: number; runs: number }>;
    runrates?: Array<{ over: number; runrate: number }>;
    partnerships?: any[];
    runtypes?: Record<string, number>;
    [key: string]: any;
  };
}

export interface MatchStatisticsResponse {
  innings: MatchStatisticsInning[];
  teams?: Team[];
  players?: any[];
  venue_stats?: {
    average_score_for_venue?: Array<{
      avgruns?: string;
      avgwickets?: string;
      inningnumber?: string;
      avgstrike?: string;
    }>;
    highest_total?: { score?: string; overs?: string; wickets?: string };
    lowest_total?: { score?: string; overs?: string; wickets?: string };
    [key: string]: any;
  };
}

export interface MatchInningsCommentaryResponse {
  match?: CricketMatch;
  inning?: Innings;
  commentaries: CommentaryItem[];
  teams?: Team[];
  players?: any[];
}

export interface MatchBallEventResponse {
  match_id: number | string;
  ball_event: string;
}

export interface MatchWagonShot {
  batsman_id?: number | string;
  bowler_id?: number | string;
  over?: number | string;
  ball?: number | string;
  runs?: number;
  x?: number;
  y?: number;
  z?: number;
  zone?: string | number;
  [key: string]: any;
}

export interface MatchWagonWheelResponse {
  available: boolean;
  reason?: string;
  wagons: MatchWagonShot[];
  raw?: any;
}

// ---- Match Odds & Settled Odds ----

export interface OddsSidePrice {
  back?: string;
  lay?: string;
  back_volume?: string;
  lay_volume?: string;
}

export interface SessionOddItem {
  question_id?: number | string;
  team_batting?: string;
  title?: string;
  back_condition?: string;
  back?: string;
  lay_condition?: string;
  lay?: string;
  status?: string;
  category?: string;
  result?: string;
}

export interface MatchOddsResponse {
  match_info?: CricketMatch;
  live_odds?: {
    matchodds?: {
      teama?: OddsSidePrice;
      teamb?: OddsSidePrice;
      draw?: OddsSidePrice;
    };
    bookmaker?: {
      teama?: OddsSidePrice;
      teamb?: OddsSidePrice;
      draw?: OddsSidePrice;
    };
  } | any[];
  session_odds?: SessionOddItem[];
  total_items?: number;
  total_pages?: number;
}

export interface SettledOddsResponse {
  available: boolean;
  reason?: string;
  items: SessionOddItem[];
  raw?: any;
}

// ---- Teams Types ----

export interface TeamDetails {
  tid: number;
  title: string;
  abbr: string;
  alt_name?: string;
  type?: string;
  thumb_url?: string;
  logo_url?: string;
  country?: string;
  sex?: string;
}

export interface TeamsListResponse {
  items: TeamDetails[];
  total_items: number;
  total_pages: number;
}

// ---- ICC Rankings Types ----

export interface ICCRankEntry {
  rank: string | number;
  pid?: string | number;
  tid?: string | number;
  team_id?: string | number;
  player?: string;
  team?: string;
  rating?: string | number;
  points?: string | number;
  matches?: string | number;
  careerbestrating?: string;
  logo_url?: string;
}

export interface WTCRankEntry {
  team_id: string | number;
  team_name: string;
  rank: string | number;
  qualified?: string | boolean;
  total_match?: string | number;
  win?: string | number;
  loss?: string | number;
  drawn?: string | number;
  noresult?: string | number;
  points?: string | number;
  pct?: string | number;
}

export interface ICCRankingsResponse {
  ranks: {
    teams?: Record<string, ICCRankEntry[]>;
    batsmen?: Record<string, ICCRankEntry[]>;
    bowlers?: Record<string, ICCRankEntry[]>;
    'all-rounders'?: Record<string, ICCRankEntry[]>;
  };
  women_ranks?: {
    teams?: Record<string, ICCRankEntry[]>;
    batsmen?: Record<string, ICCRankEntry[]>;
    bowlers?: Record<string, ICCRankEntry[]>;
    'all-rounders'?: Record<string, ICCRankEntry[]>;
  };
  groups?: Record<string, string>;
  formats?: Record<string, string>;
  test_championship_ranking?: WTCRankEntry[];
}

export interface PlayerCareerData {
  player: PlayerProfile;
  batting: Record<string, PlayerCareerStatsFormat>;
  bowling: Record<string, PlayerCareerStatsFormat>;
}

export interface FullMatchData {
  match: CricketMatch;
  scorecard: MatchScorecard;
  playing11: {
    teama?: { team_id?: number; squads?: SquadPlayer[] };
    teamb?: { team_id?: number; squads?: SquadPlayer[] };
  };
  live?: LiveScoreData;
  man_of_the_match?: any;
}

// ---- Sports Category ----

export interface SportCategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
  image: string;
}

// ---- Match Filter Tab ----

export type MatchTab = 'all' | 'live' | 'upcoming' | 'recent';

// ---- API Response wrapper ----

export interface ApiResponse<T> {
  status: string;
  response: T;
  etag?: string;
  modified?: string;
  datetime?: string;
  api_version?: string;
}
