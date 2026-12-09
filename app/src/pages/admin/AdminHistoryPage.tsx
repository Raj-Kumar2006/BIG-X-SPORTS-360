import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Image,
  Trophy,
  FileText,
  Video,
  Compass,
  Settings,
  Search,
  RefreshCw,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  getRecentActivities,
  peekContentCache,
  clearContentCache,
} from '../../services/contentService';
import type { ActivityItem } from '../../types';
import {
  AdminPageHero,
  AdminEmptyStage,
  ADMIN_CARD_CLASS,
  ADMIN_INPUT_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
} from '../../components/admin/AdminPrimitives';

function formatRelative(isoString: string): string {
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

function formatExactDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function resolveLink(act: ActivityItem): string {
  if (act.link === '/admin/social') return '/admin/social-links';
  if (act.link) return act.link;
  switch (act.entity_type) {
    case 'banner':
      return '/admin/banners';
    case 'tournament':
      return '/admin/tournaments';
    case 'other_sport':
      return '/admin/other-sports';
    case 'blog':
      return '/admin/blogs';
    case 'video':
      return '/admin/videos';
    case 'social_link':
      return '/admin/social-links';
    case 'settings':
      return '/admin/settings';
    default:
      return '/admin';
  }
}

export default function AdminHistoryPage() {
  const initialHistory = peekContentCache<ActivityItem[]>('recent_activities');
  const [activities, setActivities] = useState<ActivityItem[]>(() => initialHistory ?? []);
  const [loading, setLoading] = useState(() => !initialHistory);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');

  const fetchHistory = useCallback(async () => {
    try {
      const data = await getRecentActivities();
      setActivities(data);
    } catch (err) {
      console.error('Failed to fetch activity history', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
    const handleUpdate = () => fetchHistory();
    window.addEventListener('bigx_content_updated', handleUpdate);
    return () => {
      window.removeEventListener('bigx_content_updated', handleUpdate);
    };
  }, [fetchHistory]);

  const handleManualRefresh = () => {
    clearContentCache();
    setRefreshing(true);
    fetchHistory();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((act) => {
      if (entityFilter !== 'all' && act.entity_type !== entityFilter) return false;
      if (actionFilter !== 'all' && act.action_type !== actionFilter) return false;
      if (!q) return true;
      return (
        (act.entity_title || '').toLowerCase().includes(q) ||
        (act.details || '').toLowerCase().includes(q) ||
        act.entity_type.toLowerCase().includes(q)
      );
    });
  }, [activities, search, entityFilter, actionFilter]);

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

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'published':
        return 'bg-[#0a221d] text-emerald-400 border-[#134e3f]';
      case 'created':
        return 'bg-[#181220] text-[#f87171] border-[#3a1a24]';
      case 'updated':
        return 'bg-[#1f1910] text-amber-400 border-[#473316]';
      case 'deleted':
        return 'bg-[#23121a] text-rose-400 border-[#4c1d2b]';
      default:
        return 'bg-[#131d31] text-slate-300 border-[#23304a]';
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHero
        description="Complete audit log of created, published, edited, and deleted CMS records."
        count={filtered.length}
        countLabel="events"
        rightSlot={
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className={cn(ADMIN_SECONDARY_BTN_CLASS, 'py-1.5 px-3 text-xs')}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin text-[#dc2626]')} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Clean Search & Filter Bar */}
      <div className={cn(ADMIN_CARD_CLASS, 'p-4 space-y-3')}>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, or action details..."
              className={cn(ADMIN_INPUT_CLASS, 'pl-10 py-2 text-xs sm:text-sm')}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-[#060913] p-1 rounded-lg border border-[#1b2538]">
            {[
              { id: 'all', label: 'All Actions' },
              { id: 'published', label: 'Published' },
              { id: 'created', label: 'Created' },
              { id: 'updated', label: 'Updated' },
              { id: 'deleted', label: 'Deleted' },
            ].map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setActionFilter(a.id)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                  actionFilter === a.id
                    ? 'bg-[#dc2626] text-white'
                    : 'text-slate-400 hover:text-white'
                )}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#162033]">
          {[
            { id: 'all', label: 'All Modules' },
            { id: 'banner', label: 'Banners' },
            { id: 'tournament', label: 'Tournaments' },
            { id: 'other_sport', label: 'Other Sports' },
            { id: 'blog', label: 'Blogs' },
            { id: 'video', label: 'Videos' },
            { id: 'settings', label: 'Settings' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setEntityFilter(m.id)}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer',
                entityFilter === m.id
                  ? 'bg-[#131d31] border-[#dc2626] text-white'
                  : 'bg-[#060913] border-[#1b2538] text-slate-400 hover:text-white hover:border-[#2e3f5e]'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* History List */}
      {loading ? (
        <div className={cn(ADMIN_CARD_CLASS, 'p-5 space-y-3')}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-14 bg-[#131d31] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <AdminEmptyStage
          icon={Activity}
          title="No matching history found"
          description="Try clearing your filters or create/update items in any CMS section to record new events."
        />
      ) : (
        <div className={cn(ADMIN_CARD_CLASS, 'overflow-hidden divide-y divide-[#162033]')}>
          {filtered.map((act) => (
            <div
              key={act.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#101829] transition-colors"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-[#060913] border border-[#1b2538] flex items-center justify-center shrink-0">
                  {getEntityIcon(act.entity_type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-white truncate max-w-md">
                      {act.entity_title || 'Untitled Item'}
                    </h3>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border shrink-0',
                        getActionBadge(act.action_type)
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

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-12 sm:pl-0">
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatRelative(act.created_at)}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatExactDate(act.created_at)}
                  </p>
                </div>

                <Link
                  to={resolveLink(act)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white bg-[#131d31] hover:bg-[#dc2626] border border-[#1e293b] hover:border-[#dc2626] transition-colors"
                  title="Open Module"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
