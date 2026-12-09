import React, { useEffect, useState, useCallback } from 'react';
import {
  Pencil, Trash2, X, Video, Play, Link as LinkIcon,
} from 'lucide-react';
import {
  AdminPageHero,
  AdminEmptyStage,
  AdminViewToggle,
  useAdminLayoutMode,
  ADMIN_CARD_CLASS,
  ADMIN_INTERACTIVE_CARD_CLASS,
} from '../../components/admin/AdminPrimitives';
import { cn } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import {
  getAllVideos,
  createVideo,
  updateVideo,
  deleteVideo,
  extractYouTubeId,
  getYouTubeThumbnail,
  peekContentCache,
} from '../../services/contentService';
import type { Video as VideoType } from '../../types';

interface VideoFormData {
  youtube_url: string;
  youtube_video_id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  category: string;
  custom_category?: string;
  is_active: boolean;
}

const emptyForm: VideoFormData = {
  youtube_url: '',
  youtube_video_id: '',
  title: '',
  description: '',
  thumbnail_url: '',
  category: 'Cricket',
  custom_category: '',
  is_active: true,
};

const VIDEO_CATEGORIES = [
  'Cricket',
  'IPL',
  'Highlights',
  'Analysis',
  'Interviews',
  'International',
  'Football',
  'Other / Custom',
];

export default function AdminVideosPage() {
  const toast = useToast();
  const initialVideos = peekContentCache<VideoType[]>('all_videos');
  const [videos, setVideos] = useState<VideoType[]>(() => initialVideos ?? []);
  const [loading, setLoading] = useState(() => !initialVideos);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VideoFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useAdminLayoutMode();

  // Add video URL flow
  const [addUrlMode, setAddUrlMode] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');

  const fetchVideos = useCallback(async () => {
    try {
      const data = await getAllVideos();
      setVideos(data);
    } catch (err) {
      console.error('Failed to fetch videos', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const handleExtractUrl = () => {
    const url = urlInput.trim();
    if (!url) return;

    const videoId = extractYouTubeId(url);
    if (!videoId) {
      setUrlError('Invalid YouTube URL. Please enter a valid YouTube link.');
      return;
    }

    setForm({
      ...emptyForm,
      youtube_url: url,
      youtube_video_id: videoId,
      thumbnail_url: getYouTubeThumbnail(videoId),
      title: 'New Video',
    });
    setAddUrlMode(false);
    setUrlError('');
    setModalOpen(true);
  };

  const openEditModal = (video: VideoType) => {
    setEditingId(video.id);
    const cat = video.category || 'Cricket';
    const isPreset = VIDEO_CATEGORIES.filter((c) => c !== 'Other / Custom').includes(cat);
    setForm({
      youtube_url: video.youtube_url,
      youtube_video_id: video.youtube_video_id,
      title: video.title,
      description: video.description || '',
      thumbnail_url: video.thumbnail_url || '',
      category: isPreset ? cat : 'Other / Custom',
      custom_category: isPreset ? '' : cat,
      is_active: video.is_active,
    });
    setModalOpen(true);
  };

  const handleYouTubeUrlChange = (url: string) => {
    setForm({ ...form, youtube_url: url });
    const videoId = extractYouTubeId(url);
    if (videoId) {
      setForm((prev) => ({
        ...prev,
        youtube_url: url,
        youtube_video_id: videoId,
        thumbnail_url: getYouTubeThumbnail(videoId),
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const categoryToSave =
        form.category === 'Other / Custom'
          ? (form.custom_category?.trim() || 'Cricket')
          : (form.category?.trim() || 'Cricket');

      const payload: Partial<VideoType> = {
        youtube_url: form.youtube_url,
        youtube_video_id: form.youtube_video_id,
        title: form.title,
        description: form.description || null,
        thumbnail_url: form.thumbnail_url || null,
        category: categoryToSave,
        is_active: form.is_active,
      };

      if (editingId) {
        await updateVideo(editingId, payload);
        toast.success('Video Updated', 'Highlights updated successfully.');
      } else {
        await createVideo(payload);
        toast.success('Video Added', 'New highlight video published.');
      }

      setModalOpen(false);
      setEditingId(null);
      await fetchVideos();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save video';
      console.error('Failed to save video', err);
      toast.error('Save Error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteVideo(deleteId);
      toast.error('Video Deleted', 'Highlights video removed.');
      setDeleteId(null);
      await fetchVideos();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete video';
      console.error('Failed to delete video', err);
      toast.error('Delete Error', message);
    } finally {
      setDeleting(false);
    }
  };

  const adminCategories = Array.from(
    new Set(videos.map((v) => v.category?.trim()).filter(Boolean))
  ) as string[];

  const displayedVideos = videos.filter((v) => {
    if (selectedCategoryFilter === 'all') return true;
    return (v.category || '').toLowerCase() === selectedCategoryFilter.toLowerCase();
  });

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHero
        description="Curated YouTube highlights and tournament video clips."
        count={videos.length}
        countLabel="videos"
        actionLabel="Add Video"
        onAction={() => {
          setUrlInput('');
          setUrlError('');
          setAddUrlMode(true);
        }}
        rightSlot={<AdminViewToggle mode={viewMode} onChange={setViewMode} />}
      />

      {/* Admin Category Filter Tabs */}
      {adminCategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
              selectedCategoryFilter === 'all'
                ? 'bg-[#dc2626] text-white '
                : 'bg-[#0b1120] text-slate-400 hover:text-white border border-[#1b2538] hover:border-[#2e3f5e]'
            )}
          >
            All Videos ({videos.length})
          </button>
          {adminCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategoryFilter(cat)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                selectedCategoryFilter.toLowerCase() === cat.toLowerCase()
                  ? 'bg-[#dc2626] text-white '
                  : 'bg-[#0b1120] text-slate-400 hover:text-white border border-[#1b2538] hover:border-[#2e3f5e]'
              )}
            >
              {cat} ({videos.filter((v) => (v.category || '').toLowerCase() === cat.toLowerCase()).length})
            </button>
          ))}
        </div>
      )}

      {/* Add URL Input Box */}
      {addUrlMode && (
        <div className="bg-[#0b1120] border border-[#1b2538] rounded-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-4 sm:p-5">
          <label className="block text-slate-300 text-xs sm:text-sm font-semibold mb-2">
            Auto-extract YouTube Video
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setUrlError('');
                }}
                placeholder="https://www.youtube.com/watch?v=... or shorts URL"
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors text-sm"
                onKeyDown={(e) => e.key === 'Enter' && handleExtractUrl()}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExtractUrl}
                disabled={!urlInput.trim()}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Extract Info</span>
              </button>
              <button
                type="button"
                onClick={() => setAddUrlMode(false)}
                className="px-4 py-2.5 border border-[#1e293b] text-slate-400 hover:text-white hover:bg-[#131d31] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
          {urlError && <p className="text-rose-400 text-xs mt-2">{urlError}</p>}
        </div>
      )}

      {/* Video List */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 bg-[#0b1120] border border-[#1b2538] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <AdminEmptyStage
          icon={Video}
          title="No videos added yet"
          description="Paste a YouTube watch or Shorts URL to automatically pull the thumbnail and publish highlights."
          actionLabel="Add First Video"
          onAction={() => {
            setUrlInput('');
            setUrlError('');
            setAddUrlMode(true);
          }}
        />
      ) : viewMode === 'list' ? (
        <div className={cn(ADMIN_CARD_CLASS, 'divide-y divide-[#162033] overflow-hidden')}>
          {displayedVideos.map((video) => (
            <div
              key={video.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0f172a] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative w-16 h-10 rounded bg-[#060913] border border-[#1b2538] overflow-hidden shrink-0">
                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Video className="h-4 w-4 text-slate-600" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                    <Play className="h-3 w-3 text-white fill-white" />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {video.title}
                    </p>
                    <span className="text-[10px] font-bold uppercase text-[#f87171] shrink-0">
                      {video.category || 'Highlights'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono truncate">
                    ID: {video.youtube_video_id || '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                    video.is_active ? 'text-emerald-400' : 'text-slate-400'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', video.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                  {video.is_active ? 'Live' : 'Hidden'}
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(video)}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#1e293b] rounded transition-colors cursor-pointer"
                  title="Edit Video"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(video.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#1e293b] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                  title="Delete Video"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {displayedVideos.map((video) => (
            <div
              key={video.id}
              className={cn(ADMIN_INTERACTIVE_CARD_CLASS, 'group h-full overflow-hidden flex flex-col')}
            >
              <div className="relative h-28 bg-[#060913] overflow-hidden border-b border-[#162033]">
                {video.thumbnail_url ? (
                  <img
                    src={video.thumbnail_url}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Video className="h-6 w-6 text-slate-700" />
                  </div>
                )}

                <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-[#dc2626] flex items-center justify-center text-white">
                    <Play className="h-3.5 w-3.5 fill-white ml-0.5" />
                  </div>
                </div>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] font-bold text-[#f87171] uppercase tracking-wider block truncate">
                    {video.category || 'Highlights'}
                  </span>
                  <h3 className="text-white font-bold text-[13px] line-clamp-2 leading-snug">
                    {video.title}
                  </h3>
                  <p className="text-slate-400 text-[11px] font-mono truncate">
                    ID: {video.youtube_video_id || '—'}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#162033] flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                      video.is_active ? 'text-emerald-400' : 'text-slate-400'
                    )}
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', video.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                    {video.is_active ? 'Live' : 'Hidden'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(video)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#23304a] rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(video.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#23304a] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                      title="Delete Video"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0b1120] border border-[#24324d] rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_28px_72px_-12px_rgba(0,0,0,0.95)] w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-[#1b2538]">
              <h2 className="text-lg font-bold text-white">
                {editingId ? 'Edit Video' : 'Add Video'}
              </h2>
              <button
                onClick={() => {
                  setModalOpen(false);
                  setEditingId(null);
                }}
                className="p-1 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Thumbnail Preview */}
              {form.thumbnail_url && (
                <div className="rounded-lg overflow-hidden">
                  <img
                    src={form.thumbnail_url}
                    alt="Video thumbnail"
                    className="w-full h-40 object-cover"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">
                  YouTube URL
                </label>
                <input
                  type="url"
                  value={form.youtube_url}
                  onChange={(e) => handleYouTubeUrlChange(e.target.value)}
                  required
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors"
                />
                {form.youtube_video_id && (
                  <p className="text-slate-400 text-xs mt-1">
                    Video ID: {form.youtube_video_id}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  placeholder="Video title"
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  placeholder="Short description..."
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors resize-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    Category / Filter Tag
                  </label>
                  <span className="text-[11px] text-slate-400">Controls homepage filter tab</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {VIDEO_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setForm({ ...form, category: cat })}
                      className={cn(
                        'px-2.5 py-2 rounded-lg text-xs font-medium border text-center transition-all cursor-pointer',
                        form.category === cat
                          ? 'bg-[#dc2626] border-[#dc2626] text-white font-bold'
                          : 'bg-[#070b14] border-[#1e293b] text-slate-400 hover:text-white hover:border-[#2c3d5c]'
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {form.category === 'Other / Custom' && (
                  <div className="mt-2.5">
                    <input
                      type="text"
                      value={form.custom_category || ''}
                      onChange={(e) => setForm({ ...form, custom_category: e.target.value })}
                      placeholder="Enter custom category (e.g. Highlights, Finals, T20)..."
                      required={form.category === 'Other / Custom'}
                      className="w-full px-4 py-2 bg-[#060913] border border-[#dc2626] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-xs transition-colors"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="text-slate-400 text-sm font-medium">Active</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, is_active: !form.is_active })}
                  className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                    form.is_active ? 'bg-[#dc2626]' : 'bg-[#1e293b]'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                      form.is_active ? 'translate-x-6' : 'translate-x-1'
                    )}
                  />
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditingId(null);
                  }}
                  className="flex-1 py-2.5 border border-[#23304a] text-slate-300 hover:bg-[#131d31] rounded-lg transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-lg transition-colors font-medium disabled:opacity-50"
                >
                  {saving ? 'Saving…' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0b1120] border border-[#24324d] rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_28px_72px_-12px_rgba(0,0,0,0.95)] w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-white mb-2">Delete Video</h3>
            <p className="text-slate-400 text-sm mb-6">
              Are you sure you want to delete this video? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 border border-[#23304a] text-slate-300 hover:bg-[#131d31] rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
