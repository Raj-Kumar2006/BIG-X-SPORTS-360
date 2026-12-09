// Supabase content services for Big X Sports 360 with strict DB synchronization & Activity Tracking
import { supabase } from '../lib/supabase';
import type { Banner, Tournament, Blog, Video, SocialLink, WebsiteSetting, ActivityItem, OtherSport } from '../types';

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  { id: 's1', platform: 'youtube', url: 'https://www.youtube.com/@bigxsports360', display_order: 1, is_active: true, updated_at: new Date().toISOString() },
  { id: 's2', platform: 'instagram', url: 'https://www.instagram.com/bigxsports360', display_order: 2, is_active: true, updated_at: new Date().toISOString() },
  { id: 's3', platform: 'facebook', url: 'https://www.facebook.com/bigxsports360', display_order: 3, is_active: true, updated_at: new Date().toISOString() },
  { id: 's4', platform: 'x', url: 'https://twitter.com/bigxsports360', display_order: 4, is_active: true, updated_at: new Date().toISOString() },
];

export const DEFAULT_SETTINGS: Record<string, string> = {
  footer_description: 'Your one-stop destination for live cricket scores, breaking sports news, match updates, analysis and more.',
  copyright_text: '© 2026 BIG X SPORTS 360. All rights reserved.',
  footer_links: '',
  admin_security_pin: '',
};

// ============================================================
// FAST IN-MEMORY + IN-FLIGHT DEDUP + LOCAL SNAPSHOT CACHE
// ============================================================
const queryMemoryCache = new Map<string, { data: any; expiry: number }>();
const queryInFlight = new Map<string, Promise<any>>();
const STORAGE_CACHE_PREFIX = 'bigx_db_cache_';
const ADMIN_ACTIVITY_LOGS_SETTING_KEY = 'admin_activity_logs';
const ACTIVITY_LOGS_LOCAL_KEY = 'bigx_activity_logs';
let activityPersistChain: Promise<void> = Promise.resolve();

export function clearContentCache(): void {
  queryMemoryCache.clear();
  try {
    localStorage.removeItem(`${STORAGE_CACHE_PREFIX}recent_activities`);
  } catch {}
}

export function peekContentCache<T>(key: string): T | null {
  const mem = queryMemoryCache.get(key);
  if (mem?.data !== undefined) {
    return mem.data as T;
  }
  return readSnapshot<T>(key);
}

function readSnapshot<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? null;
  } catch {
    return null;
  }
}

function writeSnapshot<T>(key: string, data: T): void {
  try {
    const serialized = JSON.stringify({ data, savedAt: Date.now() });
    if (serialized.length <= 1_500_000) {
      localStorage.setItem(`${STORAGE_CACHE_PREFIX}${key}`, serialized);
    }
  } catch {
    // Ignore localStorage quota errors cleanly
  }
}

async function cachedQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  fallback: T,
  ttlMs = 30000
): Promise<T> {
  const cached = queryMemoryCache.get(key);
  if (cached && Date.now() < cached.expiry) {
    return cached.data as T;
  }

  const pending = queryInFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = (async () => {
    try {
      const fresh = await fetcher();
      queryMemoryCache.set(key, { data: fresh, expiry: Date.now() + ttlMs });
      writeSnapshot(key, fresh);
      return fresh;
    } catch (err) {
      console.warn(`Supabase query fallback triggered for "${key}":`, err);
      if (cached?.data !== undefined) {
        return cached.data as T;
      }
      const snap = readSnapshot<T>(key);
      if (snap !== null) {
        return snap;
      }
      return fallback;
    }
  })().finally(() => {
    queryInFlight.delete(key);
  });

  queryInFlight.set(key, promise);
  return promise;
}

// Dispatch global event whenever content is added, updated, or deleted
export function notifyContentChanged(): void {
  clearContentCache();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bigx_content_updated'));
  }
}

function getAdminModulePath(entityType: string): string {
  switch (entityType) {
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

function readLocalActivityLogs(): ActivityItem[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_LOGS_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeAndDedupeActivityLogs(lists: ActivityItem[][]): ActivityItem[] {
  const merged: ActivityItem[] = [];
  const seenIds = new Set<string>();
  for (const list of lists) {
    for (const item of list) {
      if (!item || !item.id || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      merged.push({
        ...item,
        link: item.link && item.link !== '/admin/social' ? item.link : getAdminModulePath(item.entity_type),
      });
    }
  }
  merged.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return merged.slice(0, 80);
}

// ============================================================
// ACTIVITY LOGGING & AUDIT TRAIL (Persisted via website_settings)
// ============================================================
export async function logActivity(item: {
  action_type: 'created' | 'updated' | 'deleted' | 'published';
  entity_type: 'banner' | 'tournament' | 'blog' | 'video' | 'social_link' | 'settings' | 'other_sport';
  entity_title: string;
  entity_id?: string;
  details?: string;
  status?: string;
  image_path?: string | null;
  link?: string;
}): Promise<void> {
  const newActivity: ActivityItem = {
    id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    ...item,
    link: item.link || getAdminModulePath(item.entity_type),
    created_at: new Date().toISOString(),
  };

  // 1. Save to localStorage cache synchronously for instant UI updates
  const nextLocalLogs = mergeAndDedupeActivityLogs([[newActivity], readLocalActivityLogs()]);
  try {
    localStorage.setItem(ACTIVITY_LOGS_LOCAL_KEY, JSON.stringify(nextLocalLogs));
  } catch {}
  queryMemoryCache.delete('recent_activities');

  // 2. Serialize remote persistence into website_settings sequentially (no 404 table & no race condition)
  activityPersistChain = activityPersistChain
    .then(async () => {
      try {
        const { data } = await supabase
          .from('website_settings')
          .select('setting_value')
          .eq('setting_key', ADMIN_ACTIVITY_LOGS_SETTING_KEY)
          .maybeSingle();

        let remoteExisting: ActivityItem[] = [];
        if (data?.setting_value) {
          const parsed = JSON.parse(data.setting_value);
          if (Array.isArray(parsed)) remoteExisting = parsed;
        }

        const combined = mergeAndDedupeActivityLogs([[newActivity], remoteExisting, nextLocalLogs]).slice(0, 60);
        try {
          localStorage.setItem(ACTIVITY_LOGS_LOCAL_KEY, JSON.stringify(combined));
        } catch {}

        await supabase.from('website_settings').upsert(
          {
            setting_key: ADMIN_ACTIVITY_LOGS_SETTING_KEY,
            setting_value: JSON.stringify(combined),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'setting_key' }
        );
      } catch {
        // Keep local logs intact on transient network failure
      }
    })
    .catch(() => {});
}

export function buildActivitiesSnapshot(
  banners: Banner[],
  tournaments: Tournament[],
  blogs: Blog[],
  videos: Video[],
  remoteLogs: ActivityItem[] = [],
  otherSports: OtherSport[] = []
): ActivityItem[] {
  const loggedEvents = mergeAndDedupeActivityLogs([remoteLogs, readLocalActivityLogs()]);
  const loggedEntityKeys = new Set<string>();
  for (const act of loggedEvents) {
    if (act.entity_id) {
      loggedEntityKeys.add(`${act.entity_type}_${act.entity_id}`);
    }
  }

  const fallbackSnapshots: ActivityItem[] = [];

  banners.forEach((b) => {
    if (loggedEntityKeys.has(`banner_${b.id}`)) return;
    fallbackSnapshots.push({
      id: `db_banner_${b.id}`,
      action_type: b.is_active ? 'published' : 'created',
      entity_type: 'banner',
      entity_title: b.title || 'Hero Banner',
      entity_id: b.id,
      details: b.is_active ? 'Active on Homepage Hero Carousel' : 'Saved as Inactive Draft',
      status: b.is_active ? 'Live' : 'Inactive',
      image_path: b.image_path,
      link: '/admin/banners',
      created_at: b.updated_at || b.created_at || new Date().toISOString(),
    });
  });

  tournaments.forEach((t) => {
    if (loggedEntityKeys.has(`tournament_${t.id}`)) return;
    fallbackSnapshots.push({
      id: `db_tournament_${t.id}`,
      action_type: t.is_active ? 'published' : 'created',
      entity_type: 'tournament',
      entity_title: t.title,
      entity_id: t.id,
      details: `Tournament League (${t.is_active ? 'Active on Homepage' : 'Inactive'})`,
      status: t.is_active ? 'Live' : 'Inactive',
      image_path: t.image_path,
      link: '/admin/tournaments',
      created_at: t.updated_at || t.created_at || new Date().toISOString(),
    });
  });

  otherSports.forEach((sp) => {
    if (loggedEntityKeys.has(`other_sport_${sp.id}`)) return;
    fallbackSnapshots.push({
      id: `db_other_sport_${sp.id}`,
      action_type: sp.is_active ? 'published' : 'created',
      entity_type: 'other_sport',
      entity_title: sp.name,
      entity_id: sp.id,
      details: `Other Sport${sp.category ? ` in ${sp.category}` : ''} (${sp.is_active ? 'Live' : 'Hidden'})`,
      status: sp.is_active ? 'Live' : 'Inactive',
      image_path: sp.image,
      link: '/admin/other-sports',
      created_at: sp.updated_at || sp.created_at || new Date().toISOString(),
    });
  });

  blogs.forEach((bl) => {
    if (loggedEntityKeys.has(`blog_${bl.id}`)) return;
    fallbackSnapshots.push({
      id: `db_blog_${bl.id}`,
      action_type: bl.published ? 'published' : 'created',
      entity_type: 'blog',
      entity_title: bl.title,
      entity_id: bl.id,
      details: `Article in ${bl.category || 'General'} (${bl.published ? 'Published Live' : 'Draft'})`,
      status: bl.published ? 'Live' : 'Draft',
      image_path: bl.thumbnail_url,
      link: '/admin/blogs',
      created_at: bl.updated_at || bl.published_at || bl.created_at || new Date().toISOString(),
    });
  });

  videos.forEach((v) => {
    if (loggedEntityKeys.has(`video_${v.id}`)) return;
    fallbackSnapshots.push({
      id: `db_video_${v.id}`,
      action_type: v.is_active ? 'published' : 'created',
      entity_type: 'video',
      entity_title: v.title,
      entity_id: v.id,
      details: `Highlights Video in ${v.category || 'Cricket'} (${v.is_active ? 'Live' : 'Inactive'})`,
      status: v.is_active ? 'Live' : 'Inactive',
      image_path: v.thumbnail_url,
      link: '/admin/videos',
      created_at: v.updated_at || v.created_at || new Date().toISOString(),
    });
  });

  return mergeAndDedupeActivityLogs([loggedEvents, fallbackSnapshots]);
}

export async function getRecentActivities(): Promise<ActivityItem[]> {
  return cachedQuery(
    'recent_activities',
    async () => {
      const [settingsRes, banners, tournaments, blogs, videos, otherSports] = await Promise.all([
        supabase
          .from('website_settings')
          .select('setting_value')
          .eq('setting_key', ADMIN_ACTIVITY_LOGS_SETTING_KEY)
          .maybeSingle(),
        getAllBanners(),
        getAllTournaments(),
        getAllBlogs(),
        getAllVideos(),
        getAllOtherSports(),
      ]);

      let remoteLogs: ActivityItem[] = [];
      if (!settingsRes.error && settingsRes.data?.setting_value) {
        try {
          const parsed = JSON.parse(settingsRes.data.setting_value);
          if (Array.isArray(parsed)) {
            remoteLogs = parsed;
            const synced = mergeAndDedupeActivityLogs([remoteLogs, readLocalActivityLogs()]);
            try {
              localStorage.setItem(ACTIVITY_LOGS_LOCAL_KEY, JSON.stringify(synced));
            } catch {}
          }
        } catch {}
      }

      return buildActivitiesSnapshot(banners, tournaments, blogs, videos, remoteLogs, otherSports);
    },
    buildActivitiesSnapshot([], [], [], []),
    15000
  );
}

export function prefetchAdminContent(): void {
  void Promise.allSettled([
    getAllBanners(),
    getAllTournaments(),
    getAllOtherSports(),
    getAllBlogs(),
    getAllVideos(),
    getAllSocialLinks(),
    getWebsiteSettings(),
  ]);
}

// ============================================================
// BANNERS (Strict DB Source of Truth — Supports Desktop + Mobile Images)
// ============================================================
function parseBannerMeta(rawTitle: string | null | undefined): {
  title: string | null;
  mobile_image_path: string | null;
} {
  if (!rawTitle) return { title: null, mobile_image_path: null };
  const match = rawTitle.match(/\[MOBILE::(.*?)\]\s*(.*)$/);
  if (match) {
    return {
      mobile_image_path: match[1].trim() || null,
      title: match[2].trim() || null,
    };
  }
  return { title: rawTitle, mobile_image_path: null };
}

function formatBannerTitle(title?: string | null, mobileImagePath?: string | null): string | null {
  const cleanTitle = title?.trim() || '';
  const cleanMobile = mobileImagePath?.trim() || '';
  if (cleanMobile) {
    return cleanTitle ? `[MOBILE::${cleanMobile}] ${cleanTitle}` : `[MOBILE::${cleanMobile}]`;
  }
  return cleanTitle || null;
}

function normalizeBannerRow(row: any): Banner {
  const parsed = parseBannerMeta(row.title);
  return {
    ...row,
    title: parsed.title,
    mobile_image_path: row.mobile_image_path || parsed.mobile_image_path || null,
  };
}

export async function getActiveBanners(): Promise<Banner[]> {
  return cachedQuery(
    'active_banners',
    async () => {
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) throw error;
      return Array.isArray(data) ? data.map(normalizeBannerRow) : [];
    },
    []
  );
}

export async function getAllBanners(): Promise<Banner[]> {
  return cachedQuery(
    'all_banners',
    async () => {
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      return Array.isArray(data) ? data.map(normalizeBannerRow) : [];
    },
    [],
    120000
  );
}

export async function createBanner(banner: Partial<Banner>): Promise<Banner> {
  const encodedTitle = formatBannerTitle(banner.title, banner.mobile_image_path);
  const payload = {
    title: encodedTitle,
    image_path: banner.image_path || '',
    target_url: banner.target_url || null,
    display_order: banner.display_order ?? 1,
    is_active: banner.is_active ?? true,
  };

  const { data, error } = await supabase
    .from('banners')
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error('createBanner DB error:', error);
    throw error;
  }

  const normalized = normalizeBannerRow(data);

  logActivity({
    action_type: normalized.is_active ? 'published' : 'created',
    entity_type: 'banner',
    entity_title: normalized.title || 'Hero Banner',
    entity_id: normalized.id,
    details: normalized.is_active
      ? 'Banner published live on Homepage Hero Carousel'
      : 'Banner saved as inactive draft',
    status: normalized.is_active ? 'Live' : 'Inactive',
    image_path: normalized.image_path,
    link: '/admin/banners',
  });

  notifyContentChanged();
  return normalized;
}

export async function updateBanner(id: string, updates: Partial<Banner>): Promise<Banner> {
  const { mobile_image_path, title, ...rest } = updates;
  const dbUpdates: Record<string, any> = {
    ...rest,
    updated_at: new Date().toISOString(),
  };

  if (mobile_image_path !== undefined || title !== undefined) {
    dbUpdates.title = formatBannerTitle(title, mobile_image_path);
  }

  const { data, error } = await supabase
    .from('banners')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('updateBanner DB error:', error);
    throw error;
  }

  const normalized = normalizeBannerRow(data);

  logActivity({
    action_type: 'updated',
    entity_type: 'banner',
    entity_title: normalized.title || 'Hero Banner',
    entity_id: normalized.id,
    details: normalized.is_active
      ? 'Updated banner details (Live on website)'
      : 'Updated banner (Set to Inactive)',
    status: normalized.is_active ? 'Live' : 'Inactive',
    image_path: normalized.image_path,
    link: '/admin/banners',
  });

  notifyContentChanged();
  return normalized;
}

export async function deleteBanner(id: string): Promise<void> {
  const { data: existing } = await supabase.from('banners').select('title').eq('id', id).maybeSingle();
  const resolvedTitle = parseBannerMeta(existing?.title).title || 'Hero Banner';

  const { error } = await supabase.from('banners').delete().eq('id', id);
  if (error) {
    console.error('deleteBanner DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'deleted',
    entity_type: 'banner',
    entity_title: resolvedTitle,
    entity_id: id,
    details: 'Permanently deleted banner from website and database',
    status: 'Deleted',
    link: '/admin/banners',
  });

  notifyContentChanged();
}

// ============================================================
// TOURNAMENTS (Strict DB Source of Truth with Filter Categories)
// ============================================================

export function parseTournamentTitle(rawTitle: string): { title: string; category: string } {
  if (!rawTitle) return { title: 'Tournament', category: 'Cricket' };
  const match = rawTitle.match(/^\[(.*?)\]\s*(.*)$/);
  if (match) {
    return {
      category: match[1].trim() || 'Cricket',
      title: match[2].trim() || match[1].trim(),
    };
  }
  return {
    title: rawTitle.trim(),
    category: 'Cricket',
  };
}

export function formatTournamentTitle(title?: string, category?: string): string {
  const cat = (category || 'Cricket').trim();
  const cleanTitle = (title || 'Tournament').trim();
  return `[${cat}] ${cleanTitle}`;
}

export async function getActiveTournaments(): Promise<Tournament[]> {
  return cachedQuery(
    'active_tournaments',
    async () => {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) throw error;
      if (!Array.isArray(data)) return [];
      return data.map((t) => {
        const parsed = parseTournamentTitle(t.title);
        return {
          ...t,
          title: parsed.title,
          category: (t as any).category || parsed.category || 'Cricket',
        };
      });
    },
    []
  );
}

export async function getAllTournaments(): Promise<Tournament[]> {
  return cachedQuery(
    'all_tournaments',
    async () => {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      if (!Array.isArray(data)) return [];
      return data.map((t) => {
        const parsed = parseTournamentTitle(t.title);
        return {
          ...t,
          title: parsed.title,
          category: (t as any).category || parsed.category || 'Cricket',
        };
      });
    },
    [],
    120000
  );
}

export async function createTournament(tournament: Partial<Tournament>): Promise<Tournament> {
  const formattedTitle = formatTournamentTitle(tournament.title, tournament.category);

  const payload = {
    title: formattedTitle,
    image_path: tournament.image_path || '',
    redirect_url: tournament.redirect_url || '#',
    display_order: tournament.display_order ?? 1,
    is_active: tournament.is_active ?? true,
  };

  const { data, error } = await supabase
    .from('tournaments')
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error('createTournament DB error:', error);
    throw error;
  }

  const parsed = parseTournamentTitle(data.title);
  const result: Tournament = {
    ...data,
    title: parsed.title,
    category: parsed.category,
  };

  logActivity({
    action_type: data.is_active ? 'published' : 'created',
    entity_type: 'tournament',
    entity_title: result.title,
    entity_id: data.id,
    details: `New Tournament in ${result.category || 'Cricket'} published live on Homepage`,
    status: data.is_active ? 'Live' : 'Inactive',
    image_path: data.image_path,
    link: '/admin/tournaments',
  });

  notifyContentChanged();
  return result;
}

export async function updateTournament(id: string, updates: Partial<Tournament>): Promise<Tournament> {
  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.title !== undefined || updates.category !== undefined) {
    updatePayload.title = formatTournamentTitle(updates.title, updates.category);
  }
  if (updates.image_path !== undefined) updatePayload.image_path = updates.image_path;
  if (updates.redirect_url !== undefined) updatePayload.redirect_url = updates.redirect_url;
  if (updates.display_order !== undefined) updatePayload.display_order = updates.display_order;
  if (updates.is_active !== undefined) updatePayload.is_active = updates.is_active;

  const { data, error } = await supabase
    .from('tournaments')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('updateTournament DB error:', error);
    throw error;
  }

  const parsed = parseTournamentTitle(data.title);
  const result: Tournament = {
    ...data,
    title: parsed.title,
    category: parsed.category,
  };

  logActivity({
    action_type: 'updated',
    entity_type: 'tournament',
    entity_title: result.title,
    entity_id: data.id,
    details: `Updated Tournament in ${result.category || 'Cricket'} details`,
    status: data.is_active ? 'Live' : 'Inactive',
    image_path: data.image_path,
    link: '/admin/tournaments',
  });

  notifyContentChanged();
  return result;
}

export async function deleteTournament(id: string): Promise<void> {
  const { data: existing } = await supabase.from('tournaments').select('title').eq('id', id).maybeSingle();
  const resolvedTitle = parseTournamentTitle(existing?.title).title || 'Tournament Series';

  const { error } = await supabase.from('tournaments').delete().eq('id', id);
  if (error) {
    console.error('deleteTournament DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'deleted',
    entity_type: 'tournament',
    entity_title: resolvedTitle,
    entity_id: id,
    details: 'Permanently deleted tournament from database and website',
    status: 'Deleted',
    link: '/admin/tournaments',
  });

  notifyContentChanged();
}

// ============================================================
// BLOGS (Strict DB Source of Truth)
// ============================================================
export async function getPublishedBlogs(): Promise<Blog[]> {
  return cachedQuery(
    'published_blogs',
    async () => {
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .eq('published', true)
        .order('published_at', { ascending: false });

      if (error) throw error;
      return Array.isArray(data) ? data : [];
    },
    []
  );
}

export async function getPublishedBlogsByCategory(category: string): Promise<Blog[]> {
  const all = await getPublishedBlogs();
  if (!category || category === 'all' || category === 'All Stories') return all;
  return all.filter(b => b.category?.toLowerCase() === category.toLowerCase() ||
    (category.toLowerCase().includes('india') && b.category?.toLowerCase().includes('india'))
  );
}

export async function getAllBlogs(): Promise<Blog[]> {
  return cachedQuery(
    'all_blogs',
    async () => {
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return Array.isArray(data) ? data : [];
    },
    [],
    120000
  );
}

export async function createBlog(blog: Partial<Blog>): Promise<Blog> {
  const payload = {
    title: blog.title || '',
    description: blog.description || null,
    thumbnail_url: blog.thumbnail_url || null,
    category: blog.category || null,
    original_url: blog.original_url || '',
    published: blog.published ?? true,
    published_at: blog.published ? new Date().toISOString() : null,
  };

  const { data, error } = await supabase
    .from('blogs')
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error('createBlog DB error:', error);
    throw error;
  }

  logActivity({
    action_type: data.published ? 'published' : 'created',
    entity_type: 'blog',
    entity_title: data.title,
    entity_id: data.id,
    details: `Article in ${data.category || 'General News'} (${data.published ? 'Live on Website' : 'Saved as Draft'})`,
    status: data.published ? 'Live' : 'Draft',
    image_path: data.thumbnail_url,
    link: '/admin/blogs',
  });

  notifyContentChanged();
  return data;
}

export async function updateBlog(id: string, updates: Partial<Blog>): Promise<Blog> {
  const { data, error } = await supabase
    .from('blogs')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('updateBlog DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'updated',
    entity_type: 'blog',
    entity_title: data.title,
    entity_id: data.id,
    details: `Updated article in ${data.category || 'General'} (${data.published ? 'Live' : 'Draft'})`,
    status: data.published ? 'Live' : 'Draft',
    image_path: data.thumbnail_url,
    link: '/admin/blogs',
  });

  notifyContentChanged();
  return data;
}

export async function deleteBlog(id: string): Promise<void> {
  const { data: existing } = await supabase.from('blogs').select('title').eq('id', id).maybeSingle();
  const resolvedTitle = existing?.title?.trim() || 'Blog Article';

  const { error } = await supabase.from('blogs').delete().eq('id', id);
  if (error) {
    console.error('deleteBlog DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'deleted',
    entity_type: 'blog',
    entity_title: resolvedTitle,
    entity_id: id,
    details: 'Permanently deleted blog post from database and website',
    status: 'Deleted',
    link: '/admin/blogs',
  });

  notifyContentChanged();
}

// ============================================================
// VIDEOS (Strict DB Source of Truth)
// ============================================================
export async function getActiveVideos(): Promise<Video[]> {
  return cachedQuery(
    'active_videos',
    async () => {
      const { data, error } = await supabase
        .from('videos')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return Array.isArray(data) ? data : [];
    },
    []
  );
}

export async function getActiveVideosByCategory(category: string): Promise<Video[]> {
  const all = await getActiveVideos();
  if (!category || category === 'all' || category === 'All Videos') return all;
  return all.filter(v =>
    v.category?.toLowerCase().includes(category.toLowerCase()) ||
    v.title?.toLowerCase().includes(category.toLowerCase())
  );
}

export async function getAllVideos(): Promise<Video[]> {
  return cachedQuery(
    'all_videos',
    async () => {
      const { data, error } = await supabase
        .from('videos')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return Array.isArray(data) ? data : [];
    },
    [],
    120000
  );
}

export async function createVideo(video: Partial<Video>): Promise<Video> {
  const payload = {
    title: video.title || '',
    description: video.description || null,
    youtube_url: video.youtube_url || '',
    youtube_video_id: video.youtube_video_id || extractYouTubeId(video.youtube_url || '') || '',
    thumbnail_url: video.thumbnail_url || null,
    category: video.category || 'Highlights',
    is_active: video.is_active ?? true,
  };

  const { data, error } = await supabase
    .from('videos')
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error('createVideo DB error:', error);
    throw error;
  }

  logActivity({
    action_type: data.is_active ? 'published' : 'created',
    entity_type: 'video',
    entity_title: data.title,
    entity_id: data.id,
    details: `Video Highlights added in ${data.category || 'Cricket'} (${data.is_active ? 'Live' : 'Inactive'})`,
    status: data.is_active ? 'Live' : 'Inactive',
    image_path: data.thumbnail_url,
    link: '/admin/videos',
  });

  notifyContentChanged();
  return data;
}

export async function updateVideo(id: string, updates: Partial<Video>): Promise<Video> {
  const payload: Record<string, unknown> = { ...updates, updated_at: new Date().toISOString() };
  if (updates.youtube_url && !updates.youtube_video_id) {
    payload.youtube_video_id = extractYouTubeId(updates.youtube_url) || '';
  }

  const { data, error } = await supabase
    .from('videos')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('updateVideo DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'updated',
    entity_type: 'video',
    entity_title: data.title,
    entity_id: data.id,
    details: `Updated Video in ${data.category || 'Cricket'} (${data.is_active ? 'Live' : 'Inactive'})`,
    status: data.is_active ? 'Live' : 'Inactive',
    image_path: data.thumbnail_url,
    link: '/admin/videos',
  });

  notifyContentChanged();
  return data;
}

export async function deleteVideo(id: string): Promise<void> {
  const { data: existing } = await supabase.from('videos').select('title').eq('id', id).maybeSingle();
  const resolvedTitle = existing?.title?.trim() || 'Highlights Video';

  const { error } = await supabase.from('videos').delete().eq('id', id);
  if (error) {
    console.error('deleteVideo DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'deleted',
    entity_type: 'video',
    entity_title: resolvedTitle,
    entity_id: id,
    details: 'Permanently deleted video from database and website',
    status: 'Deleted',
    link: '/admin/videos',
  });

  notifyContentChanged();
}

// ============================================================
// SOCIAL LINKS (Strict DB Source of Truth)
// ============================================================
export async function getActiveSocialLinks(): Promise<SocialLink[]> {
  try {
    const { data, error } = await supabase
      .from('social_links')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch (err) {
    console.error('getActiveSocialLinks error:', err);
  }
  return DEFAULT_SOCIAL_LINKS;
}

export async function getAllSocialLinks(): Promise<SocialLink[]> {
  return cachedQuery(
    'all_social_links',
    async () => {
      const { data, error } = await supabase
        .from('social_links')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
      return DEFAULT_SOCIAL_LINKS;
    },
    DEFAULT_SOCIAL_LINKS,
    120000
  );
}

export async function updateSocialLink(id: string, updates: Partial<SocialLink>): Promise<SocialLink> {
  const { data, error } = await supabase
    .from('social_links')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('updateSocialLink DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'updated',
    entity_type: 'social_link',
    entity_title: `${data.platform.toUpperCase()} Social Link`,
    entity_id: data.id,
    details: `Updated URL to ${data.url}`,
    status: data.is_active ? 'Live' : 'Inactive',
    link: '/admin/social',
  });

  notifyContentChanged();
  return data;
}

// ============================================================
// WEBSITE SETTINGS (Strict DB Source of Truth)
// ============================================================
export async function getWebsiteSettings(): Promise<Record<string, string>> {
  return cachedQuery(
    'website_settings',
    async () => {
      const { data, error } = await supabase
        .from('website_settings')
        .select('id, setting_key, setting_value, updated_at')
        .not('setting_key', 'in', `("${OTHER_SPORTS_SETTING_KEY}","${ADMIN_ACTIVITY_LOGS_SETTING_KEY}")`);

      if (error) throw error;
      const settings: Record<string, string> = { ...DEFAULT_SETTINGS };
      if (Array.isArray(data)) {
        data.forEach((s: WebsiteSetting) => {
          settings[s.setting_key] = s.setting_value;
        });
      }
      return settings;
    },
    DEFAULT_SETTINGS,
    120000
  );
}

export async function updateWebsiteSetting(key: string, value: string): Promise<void> {
  const { error } = await supabase.from('website_settings').upsert({
    setting_key: key,
    setting_value: value,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'setting_key' });

  if (error) {
    console.error('updateWebsiteSetting DB error:', error);
    throw error;
  }

  logActivity({
    action_type: 'updated',
    entity_type: 'settings',
    entity_title: `Setting: ${key}`,
    details: 'Updated platform configuration value',
    status: 'Saved',
    link: '/admin/settings',
  });

  notifyContentChanged();
}

// ============================================================
// NEWSLETTER
// ============================================================
export async function subscribeNewsletter(email: string): Promise<void> {
  const cleanEmail = email.toLowerCase().trim();
  const { error } = await supabase.from('newsletter_subscribers').upsert({
    email: cleanEmail,
    subscribed_at: new Date().toISOString(),
    is_active: true,
  }, { onConflict: 'email' });

  if (error) {
    console.error('subscribeNewsletter DB error:', error);
    throw error;
  }
}

// ============================================================
// STORAGE & URL HELPERS
// ============================================================
export function getStorageUrl(bucket: string, path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  try {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  } catch {
    return path;
  }
}

export async function uploadImage(bucket: string, file: File, folder: string = ''): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const cleanExt = (fileExt || 'jpg').toLowerCase();
  const fileName = `${folder ? folder + '/' : ''}${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${cleanExt}`;

  try {
    const { data, error } = await supabase.storage.from(bucket).upload(fileName, file, {
      cacheControl: '3600',
      upsert: true,
    });
    if (!error && (data?.path || fileName)) {
      const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(data?.path || fileName);
      if (pubData?.publicUrl) return pubData.publicUrl;
      return data?.path || fileName;
    }
    if (error) {
      console.warn('Supabase storage upload returned error:', error.message);
    }
  } catch (err) {
    console.warn('Storage upload exception, using data URL fallback:', err);
  }

  // Fallback to data URL so user is never blocked even if the storage bucket hasn't been created yet
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

export async function deleteImage(bucket: string, path: string): Promise<void> {
  if (!path || path.startsWith('data:') || path.startsWith('http')) return;
  try {
    await supabase.storage.from(bucket).remove([path]);
  } catch (err) {
    console.warn('deleteImage error:', err);
  }
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function getYouTubeThumbnail(videoId: string): string {
  if (!videoId) return '';
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

// ============================================================
// OTHER SPORTS (Strict DB Source of Truth via website_settings)
// ============================================================
export const DEFAULT_OTHER_SPORTS: OtherSport[] = [];

const OTHER_SPORTS_SETTING_KEY = 'other_sports_items';

export async function getAllOtherSports(): Promise<OtherSport[]> {
  return cachedQuery(
    'other_sports',
    async () => {
      const { data, error } = await supabase
        .from('website_settings')
        .select('setting_value')
        .eq('setting_key', OTHER_SPORTS_SETTING_KEY)
        .maybeSingle();

      if (error) throw error;

      if (data?.setting_value) {
        const parsed: OtherSport[] = JSON.parse(data.setting_value);
        if (Array.isArray(parsed)) {
          try {
            localStorage.setItem('bigx_other_sports', JSON.stringify(parsed));
          } catch {}
          return parsed.sort((a, b) => a.display_order - b.display_order);
        }
      }

      // Check local storage fallback before returning empty list
      try {
        const cached = localStorage.getItem('bigx_other_sports');
        if (cached) {
          const parsed: OtherSport[] = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            return parsed.sort((a, b) => a.display_order - b.display_order);
          }
        }
      } catch {}

      return [];
    },
    (() => {
      try {
        const cached = localStorage.getItem('bigx_other_sports');
        if (cached) {
          const parsed: OtherSport[] = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            return parsed.sort((a, b) => a.display_order - b.display_order);
          }
        }
      } catch {}
      return [];
    })()
  );
}

export async function getActiveOtherSports(): Promise<OtherSport[]> {
  const all = await getAllOtherSports();
  return all
    .filter((s) => s.is_active)
    .sort((a, b) => a.display_order - b.display_order);
}

export async function saveAllOtherSports(items: OtherSport[]): Promise<void> {
  const jsonValue = JSON.stringify(items);

  // 1. Cache locally
  try {
    localStorage.setItem('bigx_other_sports', jsonValue);
  } catch {}

  // 2. Persist in Supabase website_settings
  const { error } = await supabase.from('website_settings').upsert({
    setting_key: OTHER_SPORTS_SETTING_KEY,
    setting_value: jsonValue,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'setting_key' });

  if (error) {
    console.error('saveAllOtherSports DB error:', error);
  }

  notifyContentChanged();
}

export async function createOtherSport(sport: Omit<OtherSport, 'id'>): Promise<OtherSport> {
  const all = await getAllOtherSports();
  const newSport: OtherSport = {
    ...sport,
    id: `sport_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    slug: sport.slug || sport.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const updatedList = [...all, newSport];
  await saveAllOtherSports(updatedList);

  logActivity({
    action_type: 'created',
    entity_type: 'other_sport',
    entity_title: newSport.name,
    entity_id: newSport.id,
    details: `Added new sport ${newSport.category ? `with filter [${newSport.category}]` : ''}`,
    status: newSport.is_active ? 'Live' : 'Inactive',
    image_path: newSport.image,
    link: '/admin/other-sports',
  });

  return newSport;
}

export async function updateOtherSport(id: string, updates: Partial<OtherSport>): Promise<OtherSport> {
  const all = await getAllOtherSports();
  const index = all.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new Error('Sport not found');
  }

  const updated: OtherSport = {
    ...all[index],
    ...updates,
    slug: updates.name ? updates.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : all[index].slug,
    updated_at: new Date().toISOString(),
  };

  all[index] = updated;
  await saveAllOtherSports(all);

  logActivity({
    action_type: 'updated',
    entity_type: 'other_sport',
    entity_title: updated.name,
    entity_id: updated.id,
    details: `Updated details and filter: ${updated.category || 'All'}`,
    status: updated.is_active ? 'Live' : 'Inactive',
    image_path: updated.image,
    link: '/admin/other-sports',
  });

  return updated;
}

export async function deleteOtherSport(id: string): Promise<void> {
  const all = await getAllOtherSports();
  const target = all.find((s) => s.id === id);
  const filtered = all.filter((s) => s.id !== id);

  await saveAllOtherSports(filtered);

  if (target) {
    logActivity({
      action_type: 'deleted',
      entity_type: 'other_sport',
      entity_title: target.name,
      entity_id: target.id,
      details: 'Removed from other sports showcase',
      status: 'Deleted',
      link: '/admin/other-sports',
    });
  }
}
