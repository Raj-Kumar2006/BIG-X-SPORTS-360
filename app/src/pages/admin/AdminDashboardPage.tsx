import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Image,
  Trophy,
  FileText,
  Video,
  Activity,
  ArrowUpRight,
  Clock,
  RefreshCw,
  Compass,
  Mail,
  Plus,
  History,
  Settings,
  Calendar,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  getAllBanners,
  getAllTournaments,
  getAllBlogs,
  getAllVideos,
  getAllOtherSports,
  getRecentActivities,
  buildActivitiesSnapshot,
  peekContentCache,
  clearContentCache,
} from '../../services/contentService';
import { getNewsletterSubscribers } from '../../services/emailService';
import type { ActivityItem, Banner, Tournament, Blog, Video as VideoType, OtherSport } from '../../types';
import {
  ADMIN_CARD_CLASS,
  ADMIN_INTERACTIVE_CARD_CLASS,
  ADMIN_PRIMARY_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
} from '../../components/admin/AdminPrimitives';

interface MetricCount {
  total: number;
  active: number;
}

interface DashboardCounts {
  banners: MetricCount;
  tournaments: MetricCount;
  other_sports: MetricCount;
  blogs: MetricCount;
  videos: MetricCount;
  subscribers: MetricCount;
}

const initialCounts: DashboardCounts = {
  banners: { total: 0, active: 0 },
  tournaments: { total: 0, active: 0 },
  other_sports: { total: 0, active: 0 },
  blogs: { total: 0, active: 0 },
  videos: { total: 0, active: 0 },
  subscribers: { total: 0, active: 0 },
};

const moduleCards = [
  {
    key: 'banners' as const,
    label: 'Banners',
    icon: Image,
    link: '/admin/banners',
    unit: 'live',
  },
  {
    key: 'tournaments' as const,
    label: 'Tournaments',
    icon: Trophy,
    link: '/admin/tournaments',
    unit: 'live',
  },
  {
    key: 'other_sports' as const,
    label: 'Other Sports',
    icon: Compass,
    link: '/admin/other-sports',
    unit: 'live',
  },
  {
    key: 'blogs' as const,
    label: 'Blogs & News',
    icon: FileText,
    link: '/admin/blogs',
    unit: 'published',
  },
  {
    key: 'videos' as const,
    label: 'Videos',
    icon: Video,
    link: '/admin/videos',
    unit: 'live',
  },
  {
    key: 'subscribers' as const,
    label: 'Subscribers',
    icon: Mail,
    link: '/admin/email',
    unit: 'active',
  },
];

function formatTimeAgo(isoString: string): string {
  try {
    const date = new Date(isoString);
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffSec < 45) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export default function AdminDashboardPage() {
  const [now, setNow] = useState<Date>(() => new Date());
  const cachedBanners = peekContentCache<Banner[]>('all_banners');
  const cachedTournaments = peekContentCache<Tournament[]>('all_tournaments');
  const cachedSports = peekContentCache<OtherSport[]>('other_sports');
  const cachedBlogs = peekContentCache<Blog[]>('all_blogs');
  const cachedVideos = peekContentCache<VideoType[]>('all_videos');
  const hasAnyCachedData = Boolean(
    cachedBanners || cachedTournaments || cachedSports || cachedBlogs || cachedVideos
  );

  const [counts, setCounts] = useState<DashboardCounts>(() => ({
    banners: {
      total: cachedBanners?.length ?? 0,
      active: cachedBanners?.filter((b) => b.is_active).length ?? 0,
    },
    tournaments: {
      total: cachedTournaments?.length ?? 0,
      active: cachedTournaments?.filter((t) => t.is_active).length ?? 0,
    },
    other_sports: {
      total: cachedSports?.length ?? 0,
      active: cachedSports?.filter((s) => s.is_active).length ?? 0,
    },
    blogs: {
      total: cachedBlogs?.length ?? 0,
      active: cachedBlogs?.filter((b) => b.published).length ?? 0,
    },
    videos: {
      total: cachedVideos?.length ?? 0,
      active: cachedVideos?.filter((v) => v.is_active).length ?? 0,
    },
    subscribers: initialCounts.subscribers,
  }));
  const cachedActivities = peekContentCache<ActivityItem[]>('recent_activities');
  const [activities, setActivities] = useState<ActivityItem[]>(() => {
    if (cachedActivities && cachedActivities.length > 0) return cachedActivities;
    return hasAnyCachedData
      ? buildActivitiesSnapshot(
          cachedBanners || [],
          cachedTournaments || [],
          cachedBlogs || [],
          cachedVideos || [],
          [],
          cachedSports || []
        )
      : [];
  });
  const [loading, setLoading] = useState(!hasAnyCachedData);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');

  const fetchDashboardData = useCallback(async () => {
    try {
      const corePromise = Promise.all([
        getAllBanners(),
        getAllTournaments(),
        getAllBlogs(),
        getAllVideos(),
      ]).then(([banners, tournaments, blogs, videos]) => {
        setCounts((prev) => ({
          ...prev,
          banners: { total: banners.length, active: banners.filter((b) => b.is_active).length },
          tournaments: {
            total: tournaments.length,
            active: tournaments.filter((t) => t.is_active).length,
          },
          blogs: { total: blogs.length, active: blogs.filter((b) => b.published).length },
          videos: { total: videos.length, active: videos.filter((v) => v.is_active).length },
        }));
        setActivities((prev) => {
          if (prev.length > 0) return prev;
          return buildActivitiesSnapshot(banners, tournaments, blogs, videos);
        });
        setLoading(false);
      });

      const historyPromise = getRecentActivities()
        .then((acts) => {
          if (Array.isArray(acts)) {
            setActivities(acts);
          }
        })
        .catch(() => {});

      const sportsPromise = getAllOtherSports().then((otherSports) => {
        setCounts((prev) => ({
          ...prev,
          other_sports: {
            total: otherSports.length,
            active: otherSports.filter((s) => s.is_active).length,
          },
        }));
      });

      const subsPromise = getNewsletterSubscribers()
        .then((subs) => {
          setCounts((prev) => ({
            ...prev,
            subscribers: { total: subs.length, active: subs.length },
          }));
        })
        .catch(() => {});

      await Promise.allSettled([corePromise, historyPromise, sportsPromise, subsPromise]);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchDashboardData();

    const handleUpdate = () => fetchDashboardData();
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, [fetchDashboardData]);

  const handleManualRefresh = () => {
    clearContentCache();
    setRefreshing(true);
    fetchDashboardData();
  };

  // Focus Recent History on website content updates (keep auth events in full Audit History)
  const cleanActivities = useMemo(() => {
    return activities.filter((act) => {
      const title = (act.entity_title || '').toUpperCase();
      return !title.startsWith('SECURITY:');
    });
  }, [activities]);

  const filteredActivities = useMemo(
    () =>
      cleanActivities
        .filter((act) => (selectedFilter === 'all' ? true : act.entity_type === selectedFilter))
        .slice(0, 6),
    [cleanActivities, selectedFilter]
  );

  const resolveActivityLink = (act: ActivityItem): string => {
    if (act.link === '/admin/social') return '/admin/social-links';
    if (act.link) return act.link;
    return '/admin/history';
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'banner':
        return <Image className="w-4 h-4 text-[#f87171]" />;
      case 'tournament':
        return <Trophy className="w-4 h-4 text-amber-400" />;
      case 'other_sport':
        return <Compass className="w-4 h-4 text-cyan-400" />;
      case 'blog':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      case 'video':
        return <Video className="w-4 h-4 text-violet-400" />;
      case 'settings':
        return <Settings className="w-4 h-4 text-slate-300" />;
      default:
        return <Activity className="w-4 h-4 text-slate-400" />;
    }
  };

  const getActionBadgeClass = (action: string) => {
    switch (action) {
      case 'published':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'created':
        return 'bg-[#dc2626]/10 text-[#f87171] border-[#dc2626]/25';
      case 'updated':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'deleted':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
      default:
        return 'bg-[#131d31] text-slate-300 border-[#23304a]';
    }
  };

  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeLabel = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Top Greeting & Live Date/Time Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#162033]">
        <div className="space-y-1.5">
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
            Hello, <span className="text-slate-300 font-medium">Welcome back to Admin Panel</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0b1120] border border-[#1b2538] text-slate-300 font-medium">
              <Calendar className="w-3 h-3 text-[#f87171]" />
              <span>{dateLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0b1120] border border-[#1b2538] text-slate-200 font-semibold tabular-nums">
              <Clock className="w-3 h-3 text-emerald-400" />
              <span>{timeLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className={cn(ADMIN_SECONDARY_BTN_CLASS, 'py-2 px-3.5 text-xs')}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin text-[#dc2626]')} />
            <span>Refresh</span>
          </button>
          <Link to="/admin/tournaments" className={cn(ADMIN_PRIMARY_BTN_CLASS, 'py-2 px-4 text-xs')}>
            <Plus className="w-3.5 h-3.5" />
            <span>New Content</span>
          </Link>
        </div>
      </div>

      {/* Clean 3x2 Horizontal Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
        {moduleCards.map(({ key, label, icon: Icon, link, unit }) => {
          const metric = counts[key];
          return (
            <Link
              key={key}
              to={link}
              className={cn(
                ADMIN_INTERACTIVE_CARD_CLASS,
                'group h-full px-4 py-4 flex items-center justify-between gap-4'
              )}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-md bg-[#16111b] border border-[#3a1a24] group-hover:bg-[#dc2626] group-hover:border-[#dc2626] flex items-center justify-center text-[#f87171] group-hover:text-white shrink-0 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {label}
                  </p>
                  {loading ? (
                    <div className="h-3.5 w-16 bg-[#131d31] rounded animate-pulse mt-1" />
                  ) : (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs font-medium mt-0.5 tabular-nums',
                        metric.active > 0 ? 'text-emerald-400' : 'text-slate-400'
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          metric.active > 0 ? 'bg-emerald-400' : 'bg-slate-600'
                        )}
                      />
                      {metric.active} {unit}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 pl-3 border-l border-[#162033]">
                <div className="text-right">
                  {loading ? (
                    <div className="h-7 w-9 bg-[#131d31] rounded animate-pulse" />
                  ) : (
                    <p className="font-barlow text-3xl font-bold text-white leading-none tabular-nums">
                      {String(metric.total).padStart(2, '0')}
                    </p>
                  )}
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block mt-0.5">
                    Total
                  </span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-white transition-colors" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Equal-Height Bottom Workspace (Recent History + Quick Actions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 7 Cols: Recent History */}
        <div className={cn(ADMIN_CARD_CLASS, 'lg:col-span-7 h-full flex flex-col overflow-hidden')}>
          <div className="px-5 py-3.5 border-b border-[#162033] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#181220] border border-[#3a1a24] flex items-center justify-center text-[#f87171]">
                <History className="w-3.5 h-3.5" />
              </div>
              <h2 className="text-sm font-bold text-white">Recent History</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1 bg-[#060913] p-1 rounded-lg border border-[#1b2538]">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'banner', label: 'Banners' },
                  { id: 'tournament', label: 'Tournaments' },
                  { id: 'other_sport', label: 'Other Sports' },
                  { id: 'blog', label: 'Blogs' },
                  { id: 'video', label: 'Videos' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFilter(f.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer',
                      selectedFilter === f.id
                        ? 'bg-[#dc2626] text-white'
                        : 'text-slate-400 hover:text-white'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            {loading ? (
              <div className="p-5 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-12 bg-[#131d31] rounded-lg animate-pulse" />
                ))}
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-14 px-4">
                <div className="w-10 h-10 rounded-md bg-[#060913] border border-[#1b2538] flex items-center justify-center text-slate-400 mb-3">
                  <Activity className="w-4 h-4" />
                </div>
                <p className="text-sm font-semibold text-slate-200">No content updates yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Added, edited, or published items will show up here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#162033]">
                {filteredActivities.map((act) => (
                  <Link
                    key={act.id}
                    to={resolveActivityLink(act)}
                    className="group px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#101829] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-md bg-[#060913] border border-[#1b2538] group-hover:border-[#2e3f5e] flex items-center justify-center shrink-0 transition-colors">
                        {getEntityIcon(act.entity_type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white group-hover:text-[#f87171] transition-colors truncate max-w-sm">
                            {act.entity_title || 'Untitled Item'}
                          </span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded text-[10px] font-semibold capitalize border shrink-0',
                              getActionBadgeClass(act.action_type)
                            )}
                          >
                            {act.action_type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          <span className="capitalize text-slate-300 font-medium">
                            {act.entity_type.replace('_', ' ')}
                          </span>
                          {act.details && (
                            <>
                              <span className="mx-1.5 text-slate-600">•</span>
                              <span>{act.details}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs font-medium text-slate-400 shrink-0">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{formatTimeAgo(act.created_at)}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-white transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-auto px-5 py-3 bg-[#080d1a] border-t border-[#162033] flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Showing latest <strong className="text-slate-200 font-semibold">{filteredActivities.length}</strong> updates
            </span>
            <Link
              to="/admin/history"
              className="font-semibold text-[#f87171] hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <span>Full Audit History</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right 5 Cols: Clean 2x3 Quick Actions */}
        <div className={cn(ADMIN_CARD_CLASS, 'lg:col-span-5 h-full flex flex-col overflow-hidden')}>
          <div className="px-5 py-3.5 border-b border-[#162033] flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Quick Actions</h2>
            <span className="text-xs font-medium text-slate-400">Create &amp; Manage</span>
          </div>

          <div className="flex-1 p-3.5 flex flex-col justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 auto-rows-fr">
              {[
                { to: '/admin/banners', label: 'Hero Banner', sub: 'Carousel slides', icon: Image },
                { to: '/admin/tournaments', label: 'Tournament', sub: 'Cricket series', icon: Trophy },
                { to: '/admin/other-sports', label: 'Other Sport', sub: 'Multi-sport cards', icon: Compass },
                { to: '/admin/blogs', label: 'Blog & News', sub: 'Publish articles', icon: FileText },
                { to: '/admin/videos', label: 'Video Clip', sub: 'YouTube highlights', icon: Video },
                { to: '/admin/email', label: 'Send Email', sub: 'Resend campaigns', icon: Mail },
              ].map(({ to, label, sub, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="group h-full p-3 rounded-md bg-[#060913] hover:bg-[#101829] border border-[#1b2538] hover:border-[#dc2626] transition-colors flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-7 h-7 rounded-md bg-[#0b1120] border border-[#1b2538] group-hover:bg-[#dc2626] group-hover:border-[#dc2626] flex items-center justify-center text-[#f87171] group-hover:text-white transition-colors">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">{label}</p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{sub}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="pt-3 border-t border-[#162033] flex items-center justify-between text-xs">
              <span className="text-slate-400">Admin access &amp; footer config</span>
              <Link
                to="/admin/settings"
                className="font-semibold text-[#f87171] hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Open Settings</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
