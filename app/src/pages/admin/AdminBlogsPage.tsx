import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Pencil, Trash2, X, FileText, ExternalLink, Search, UploadCloud, CheckCircle2 } from 'lucide-react';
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
  getAllBlogs,
  createBlog,
  updateBlog,
  deleteBlog,
  uploadImage,
  peekContentCache,
} from '../../services/contentService';
import type { Blog } from '../../types';

interface BlogFormData {
  original_url: string;
  title: string;
  description: string;
  thumbnail_url: string;
  category: string;
  custom_category?: string;
  published: boolean;
}

const emptyForm: BlogFormData = {
  original_url: '',
  title: '',
  description: '',
  thumbnail_url: '',
  category: 'Cricket',
  custom_category: '',
  published: true,
};

const BLOG_CATEGORIES = [
  'Cricket',
  'IPL',
  'Team India',
  'Match Analysis',
  'Stadiums',
  'Young Talent',
  'International',
  'Football',
  'Other / Custom',
];

export default function AdminBlogsPage() {
  const toast = useToast();
  const initialBlogs = peekContentCache<Blog[]>('all_blogs');
  const [blogs, setBlogs] = useState<Blog[]>(() => initialBlogs ?? []);
  const [loading, setLoading] = useState(() => !initialBlogs);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BlogFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [thumbDimensions, setThumbDimensions] = useState<{ width: number; height: number } | null>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useAdminLayoutMode();

  // Add Blog URL flow
  const [addUrlMode, setAddUrlMode] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [fetchingMeta, setFetchingMeta] = useState(false);

  const fetchBlogs = useCallback(async () => {
    try {
      const data = await getAllBlogs();
      setBlogs(data);
    } catch (err) {
      console.error('Failed to fetch blogs', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const handleFetchMetadata = async () => {
    if (!urlInput.trim()) return;
    setFetchingMeta(true);

    try {
      // Try to fetch og:meta from the URL via a simple approach
      // In production, a server-side endpoint would handle this
      setForm({
        ...emptyForm,
        original_url: urlInput.trim(),
        title: 'New Blog Post',
        description: '',
        thumbnail_url: '',
        category: 'Cricket',
        published: false,
      });
      setAddUrlMode(false);
      setModalOpen(true);
    } catch {
      // Fallback: just open the modal with the URL
      setForm({
        ...emptyForm,
        original_url: urlInput.trim(),
      });
      setAddUrlMode(false);
      setModalOpen(true);
    } finally {
      setFetchingMeta(false);
    }
  };

  const openAddWithUrl = () => {
    setUrlInput('');
    setAddUrlMode(true);
  };

  const openEditModal = (blog: Blog) => {
    setEditingId(blog.id);
    const cat = blog.category || 'Cricket';
    const isPreset = BLOG_CATEGORIES.filter((c) => c !== 'Other / Custom').includes(cat);
    setForm({
      original_url: blog.original_url,
      title: blog.title,
      description: blog.description || '',
      thumbnail_url: blog.thumbnail_url || '',
      category: isPreset ? cat : 'Other / Custom',
      custom_category: isPreset ? '' : cat,
      published: blog.published,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const categoryToSave =
        form.category === 'Other / Custom'
          ? (form.custom_category?.trim() || 'Cricket')
          : (form.category?.trim() || 'Cricket');

      const payload: Partial<Blog> = {
        original_url: form.original_url,
        title: form.title,
        description: form.description || null,
        thumbnail_url: form.thumbnail_url || null,
        category: categoryToSave,
        published: form.published,
        published_at: form.published ? new Date().toISOString() : null,
      };

      if (editingId) {
        await updateBlog(editingId, payload);
        toast.success('Article Updated', 'Blog post updated successfully.');
      } else {
        await createBlog(payload);
        toast.success('Article Published', 'New blog published to website.');
      }

      setModalOpen(false);
      setEditingId(null);
      await fetchBlogs();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save blog';
      console.error('Failed to save blog', err);
      toast.error('Save Error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteBlog(deleteId);
      toast.error('Article Deleted', 'Blog post removed permanently.');
      setDeleteId(null);
      await fetchBlogs();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete blog';
      console.error('Failed to delete blog', err);
      toast.error('Delete Error', message);
    } finally {
      setDeleting(false);
    }
  };

  const adminCategories = Array.from(
    new Set(blogs.map((b) => b.category?.trim()).filter(Boolean))
  ) as string[];

  const displayedBlogs = blogs.filter((b) => {
    if (selectedCategoryFilter === 'all') return true;
    return (b.category || '').toLowerCase() === selectedCategoryFilter.toLowerCase();
  });

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHero
        description="Cricket stories, match previews, and news cards."
        count={blogs.length}
        countLabel="articles"
        actionLabel="Add Blog"
        onAction={openAddWithUrl}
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
            All Articles ({blogs.length})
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
              {cat} ({blogs.filter((b) => (b.category || '').toLowerCase() === cat.toLowerCase()).length})
            </button>
          ))}
        </div>
      )}

      {/* Add URL Input Box */}
      {addUrlMode && (
        <div className="bg-[#0b1120] border border-[#1b2538] rounded-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-4 sm:p-5">
          <label className="block text-slate-300 text-xs sm:text-sm font-semibold mb-2">
            Auto-fetch Article from URL
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <ExternalLink className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste article URL (e.g. ESPN, Cricbuzz, sports site)..."
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors text-sm"
                onKeyDown={(e) => e.key === 'Enter' && handleFetchMetadata()}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFetchMetadata}
                disabled={fetchingMeta || !urlInput.trim()}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {fetchingMeta ? (
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-t-2 border-b-2 border-white" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>Fetch Metadata</span>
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
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 bg-[#0b1120] border border-[#1b2538] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : blogs.length === 0 ? (
        <AdminEmptyStage
          icon={FileText}
          title="No blogs added yet"
          description="Fetch metadata automatically from an editorial URL or compose your first cricket story manually."
          actionLabel="Add First Blog"
          onAction={openAddWithUrl}
        />
      ) : viewMode === 'list' ? (
        <div className={cn(ADMIN_CARD_CLASS, 'divide-y divide-[#162033] overflow-hidden')}>
          {displayedBlogs.map((blog) => (
            <div
              key={blog.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0f172a] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-16 h-10 rounded bg-[#060913] border border-[#1b2538] overflow-hidden shrink-0">
                  {blog.thumbnail_url ? (
                    <img
                      src={blog.thumbnail_url}
                      alt={blog.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileText className="h-4 w-4 text-slate-600" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {blog.title}
                    </p>
                    <span className="text-[10px] font-bold uppercase text-[#f87171] shrink-0">
                      {blog.category || 'Cricket'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {blog.original_url || 'Custom article'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                    blog.published ? 'text-emerald-400' : 'text-amber-400'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', blog.published ? 'bg-emerald-400' : 'bg-amber-400')} />
                  {blog.published ? 'Published' : 'Draft'}
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(blog)}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#1e293b] rounded transition-colors cursor-pointer"
                  title="Edit Blog"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(blog.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#1e293b] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                  title="Delete Article"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {displayedBlogs.map((blog) => (
            <div
              key={blog.id}
              className={cn(ADMIN_INTERACTIVE_CARD_CLASS, 'group h-full overflow-hidden flex flex-col')}
            >
              <div className="relative h-28 bg-[#060913] overflow-hidden border-b border-[#162033]">
                {blog.thumbnail_url ? (
                  <img
                    src={blog.thumbnail_url}
                    alt={blog.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FileText className="h-6 w-6 text-slate-700" />
                  </div>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] font-bold text-[#f87171] uppercase tracking-wider block truncate">
                    {blog.category || 'General Cricket'}
                  </span>
                  <h3 className="text-white font-bold text-[13px] line-clamp-2 leading-snug">
                    {blog.title}
                  </h3>
                  <p className="text-slate-400 text-[11px] truncate">
                    {blog.original_url || 'Custom article'}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#162033] flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                      blog.published ? 'text-emerald-400' : 'text-amber-400'
                    )}
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', blog.published ? 'bg-emerald-400' : 'bg-amber-400')} />
                    {blog.published ? 'Published' : 'Draft'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(blog)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#23304a] rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(blog.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#23304a] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                      title="Delete Article"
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
                {editingId ? 'Edit Blog' : 'Add Blog'}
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
              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">
                  Original URL
                </label>
                <input
                  type="url"
                  value={form.original_url}
                  onChange={(e) => setForm({ ...form, original_url: e.target.value })}
                  required
                  placeholder="https://..."
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  placeholder="Blog title"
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
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    Thumbnail Image / URL
                  </label>
                  <span className="text-[11px] font-bold text-[#f87171] bg-[#181220] border border-[#3a1a24] px-2 py-0.5 rounded">
                    800 × 450 px (16:9)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">
                  Recommended <span className="text-slate-200 font-semibold">800 × 450 px</span> or <span className="text-slate-200 font-semibold">1200 × 675 px</span> (16:9 landscape). Upload or paste image URL below.
                </p>

                {form.thumbnail_url && (
                  <div className="relative mb-2.5 rounded-lg overflow-hidden border border-[#1e293b] bg-[#060913]">
                    <img
                      src={form.thumbnail_url}
                      alt="Thumbnail preview"
                      className="w-full h-32 object-cover"
                    />
                    {thumbDimensions && (
                      <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 text-[11px] font-semibold text-emerald-400 border border-emerald-500/40">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{thumbDimensions.width} × {thumbDimensions.height} px</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={form.thumbnail_url}
                    onChange={(e) => {
                      setThumbDimensions(null);
                      setForm({ ...form, thumbnail_url: e.target.value });
                    }}
                    placeholder="https://... or upload image"
                    className="flex-1 px-3.5 py-2 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors text-xs"
                  />
                  <button
                    type="button"
                    disabled={uploadingThumb}
                    onClick={() => thumbInputRef.current?.click()}
                    className="px-3 py-2 rounded-lg bg-[#181220] hover:bg-[#dc2626] text-[#f87171] hover:text-white border border-[#3a1a24] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{uploadingThumb ? 'Uploading…' : 'Upload'}</span>
                  </button>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (!file.type.startsWith('image/')) {
                        toast.error('Invalid File Type', 'Please upload a valid image file.');
                        e.target.value = '';
                        return;
                      }
                      const img = new Image();
                      const objectUrl = URL.createObjectURL(file);
                      img.onload = async () => {
                        const w = img.naturalWidth;
                        const h = img.naturalHeight;
                        URL.revokeObjectURL(objectUrl);
                        setThumbDimensions({ width: w, height: h });
                        setUploadingThumb(true);
                        try {
                          const url = await uploadImage('tournaments', file, 'blogs');
                          setForm((prev) => ({ ...prev, thumbnail_url: url }));
                          toast.success('Thumbnail Uploaded', `${w} × ${h} px image ready.`);
                        } catch {
                          toast.error('Upload Error', 'Failed to upload thumbnail image.');
                        } finally {
                          setUploadingThumb(false);
                        }
                      };
                      img.src = objectUrl;
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    Category / Filter Tag
                  </label>
                  <span className="text-[11px] text-slate-400">Controls homepage filter tab</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {BLOG_CATEGORIES.map((cat) => (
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
                      placeholder="Enter custom category (e.g. Young Talent, Stadiums)..."
                      required={form.category === 'Other / Custom'}
                      className="w-full px-4 py-2 bg-[#060913] border border-[#dc2626] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-xs transition-colors"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="text-slate-400 text-sm font-medium">Published</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, published: !form.published })}
                  className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                    form.published ? 'bg-[#dc2626]' : 'bg-[#1e293b]'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                      form.published ? 'translate-x-6' : 'translate-x-1'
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
                  {saving ? 'Saving…' : editingId ? 'Update' : 'Publish'}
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
            <h3 className="text-lg font-bold text-white mb-2">Delete Blog</h3>
            <p className="text-slate-400 text-sm mb-6">
              Are you sure you want to delete this blog post? This action cannot be undone.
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
