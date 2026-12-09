import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Pencil, Trash2, X, Compass, AlertCircle, UploadCloud, CheckCircle2 } from 'lucide-react';
import {
  AdminPageHero,
  AdminEmptyStage,
  AdminViewToggle,
  useAdminLayoutMode,
  ADMIN_CARD_CLASS,
  ADMIN_INTERACTIVE_CARD_CLASS,
} from '../../components/admin/AdminPrimitives';

function resolveSportImageSrc(raw?: string | null): string {
  if (!raw) return '';
  if (raw.startsWith('http') || raw.startsWith('/')) return raw;
  return getStorageUrl('tournaments', raw);
}
import { cn } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import {
  getAllOtherSports,
  createOtherSport,
  updateOtherSport,
  deleteOtherSport,
  uploadImage,
  getStorageUrl,
  peekContentCache,
} from '../../services/contentService';
import type { OtherSport } from '../../types';

interface SportFormData {
  name: string;
  category: string;
  image: string;
  redirect_url: string;
  leagues: string;
  badge: string;
  display_order: number;
  is_active: boolean;
}

const emptyForm: SportFormData = {
  name: '',
  category: '',
  image: '',
  redirect_url: '/sports/',
  leagues: '',
  badge: '',
  display_order: 1,
  is_active: true,
};

export default function AdminOtherSportsPage() {
  const toast = useToast();
  const initialSports = peekContentCache<OtherSport[]>('other_sports');
  const [sportsList, setSportsList] = useState<OtherSport[]>(() => initialSports ?? []);
  const [loading, setLoading] = useState(() => !initialSports);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SportFormData>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imageError, setImageError] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedFilterTab, setSelectedFilterTab] = useState<string>('all');
  const [viewMode, setViewMode] = useAdminLayoutMode();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSports = useCallback(async () => {
    try {
      const data = await getAllOtherSports();
      setSportsList(data);
    } catch (err) {
      console.error('Failed to fetch other sports', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSports();
  }, [fetchSports]);

  // Dynamic category tabs for the admin view
  const adminCategories = Array.from(
    new Set(sportsList.map((s) => s.category?.trim()).filter(Boolean))
  ) as string[];

  const displayedSports = sportsList.filter((s) => {
    if (selectedFilterTab === 'all') return true;
    return (s.category || '').toLowerCase() === selectedFilterTab.toLowerCase();
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      display_order: sportsList.length + 1,
    });
    setImageFile(null);
    setImagePreview('');
    setImageError('');
    setModalOpen(true);
  };

  const openEditModal = (s: OtherSport) => {
    setEditingId(s.id);
    setForm({
      name: s.name || '',
      category: s.category || '',
      image: s.image || '',
      redirect_url: s.redirect_url || `/sports/${s.slug || ''}`,
      leagues: s.leagues || '',
      badge: s.badge || '',
      display_order: s.display_order ?? 1,
      is_active: s.is_active ?? true,
    });
    setImageFile(null);
    setImagePreview(s.image ? getStorageUrl('tournaments', s.image) : '');
    setImageDimensions(null);
    setImageError('');
    setModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImageFile(null);
      setImagePreview('');
      setImageDimensions(null);
      setImageError('Please select a valid image file (.jpg, .png, .webp).');
      toast.error('Invalid File Type', 'Please upload a valid image file.');
      e.target.value = '';
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;

      if (w < 200 || h < 200) {
        setImageFile(null);
        setImagePreview('');
        setImageDimensions(null);
        setImageError(`Resolution too small (${w} × ${h} px). Minimum 200 × 200 px required (Recommended 400 × 400 px square for circle icons).`);
        toast.error('Image Too Small', `Minimum 200 × 200 px required. Recommended 400 × 400 px (1:1).`);
        e.target.value = '';
      } else {
        setImageFile(file);
        setImagePreview(objectUrl);
        setImageDimensions({ width: w, height: h });
        setImageError('');
      }
    };

    img.onerror = () => {
      setImageFile(null);
      setImagePreview('');
      setImageDimensions(null);
      setImageError('Failed to load image. Please select a valid file.');
      e.target.value = '';
    };

    img.src = objectUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error('Name Required', 'Please enter a valid sport name.');
      return;
    }

    if (!editingId && !imageFile && !form.image.trim()) {
      toast.error('Image Required', 'Please upload an image or provide an image URL.');
      return;
    }

    if (imageError) {
      toast.error('Invalid Image', imageError);
      return;
    }

    setSaving(true);

    try {
      let finalImagePath = form.image.trim();
      if (imageFile) {
        finalImagePath = await uploadImage('tournaments', imageFile, 'sports');
      }

      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        image: finalImagePath,
        redirect_url: form.redirect_url.trim() || `/sports/${form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        leagues: form.leagues.trim(),
        badge: form.badge.trim(),
        display_order: Number(form.display_order) || 1,
        is_active: form.is_active,
      };

      if (editingId) {
        await updateOtherSport(editingId, payload);
        toast.success('Sport Updated', `${payload.name} changes saved successfully.`);
      } else {
        await createOtherSport(payload);
        toast.success('Sport Added', `${payload.name} added to Other Sports section.`);
      }

      setModalOpen(false);
      await fetchSports();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save sport';
      console.error('Failed to save sport', err);
      toast.error('Save Error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteOtherSport(deleteId);
      toast.error('Sport Deleted', 'Removed from Other Sports section.');
      setDeleteId(null);
      await fetchSports();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete sport';
      console.error('Failed to delete sport', err);
      toast.error('Delete Error', message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <AdminPageHero
        description="Manage sport cards, custom categories, and links on the homepage showcase."
        count={sportsList.length}
        countLabel="sports"
        actionLabel="Add Sport Card"
        onAction={openAddModal}
        rightSlot={<AdminViewToggle mode={viewMode} onChange={setViewMode} />}
      />

      {/* Admin Quick Filter Tabs */}
      {adminCategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
          <button
            type="button"
            onClick={() => setSelectedFilterTab('all')}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
              selectedFilterTab === 'all'
                ? 'bg-[#dc2626] text-white '
                : 'bg-[#0b1120] text-slate-400 hover:text-white border border-[#1b2538] hover:border-[#2e3f5e]'
            )}
          >
            All Sports ({sportsList.length})
          </button>
          {adminCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedFilterTab(cat)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                selectedFilterTab.toLowerCase() === cat.toLowerCase()
                  ? 'bg-[#dc2626] text-white '
                  : 'bg-[#0b1120] text-slate-400 hover:text-white border border-[#1b2538] hover:border-[#2e3f5e]'
              )}
            >
              {cat} ({sportsList.filter((s) => (s.category || '').toLowerCase() === cat.toLowerCase()).length})
            </button>
          ))}
        </div>
      )}

      {/* Sports Cards / List */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 bg-[#0b1120] border border-[#1b2538] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : displayedSports.length === 0 ? (
        <AdminEmptyStage
          icon={Compass}
          title="No sports found"
          description="Add a new sport showcase card to highlight Football, Tennis, Kabaddi, or Esports on the homepage."
          actionLabel="Add First Sport"
          onAction={openAddModal}
        />
      ) : viewMode === 'list' ? (
        <div className={cn(ADMIN_CARD_CLASS, 'divide-y divide-[#162033] overflow-hidden')}>
          {displayedSports.map((sport) => (
            <div
              key={sport.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0f172a] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-full bg-[#060913] border border-[#1b2538] overflow-hidden shrink-0 flex items-center justify-center relative">
                  <Compass className="h-4 w-4 text-slate-600" />
                  {sport.image && (
                    <img
                      src={resolveSportImageSrc(sport.image)}
                      alt={sport.name}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">{sport.name}</p>
                    <span className="text-[10px] font-bold uppercase text-[#f87171] shrink-0">
                      {sport.category || 'Sports'}
                    </span>
                    {sport.badge && (
                      <span className="hidden sm:inline px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#dc2626] text-white uppercase">
                        {sport.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {sport.leagues ? `${sport.leagues} • ` : ''}{sport.redirect_url}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-xs text-slate-400 tabular-nums">
                  #{sport.display_order}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                    sport.is_active ? 'text-emerald-400' : 'text-slate-400'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', sport.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                  {sport.is_active ? 'Live' : 'Hidden'}
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(sport)}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#1e293b] rounded transition-colors cursor-pointer"
                  title="Edit Sport"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(sport.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#1e293b] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                  title="Delete Sport"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 auto-rows-fr">
          {displayedSports.map((sport) => (
            <div
              key={sport.id}
              className={cn(ADMIN_INTERACTIVE_CARD_CLASS, 'group h-full p-4 flex flex-col justify-between gap-3')}
            >
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="font-bold text-[#f87171] uppercase tracking-wider truncate">
                  {sport.category || 'Sports'}
                </span>
                <span className="font-medium text-slate-400 tabular-nums shrink-0">
                  #{sport.display_order}
                </span>
              </div>

              <div className="flex flex-col items-center text-center gap-2.5 py-1">
                <div className="w-20 h-20 rounded-full bg-[#060913] border-2 border-[#1e293b] group-hover:border-[#dc2626] overflow-hidden transition-colors shrink-0 flex items-center justify-center relative">
                  <Compass className="h-6 w-6 text-slate-600" />
                  {sport.image && (
                    <img
                      src={resolveSportImageSrc(sport.image)}
                      alt={sport.name}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                </div>
                <h3 className="text-white font-bold text-xs sm:text-[13px] truncate w-full">
                  {sport.name}
                </h3>
              </div>

              <div className="pt-2 border-t border-[#162033] flex items-center justify-between gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 text-[10px] font-semibold',
                    sport.is_active ? 'text-emerald-400' : 'text-slate-400'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', sport.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                  {sport.is_active ? 'Live' : 'Hidden'}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(sport)}
                    className="p-1.5 text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#23304a] rounded transition-colors cursor-pointer"
                    title="Edit Sport"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(sport.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#23304a] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                    title="Delete Sport"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0b1120] border border-[#24324d] rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_28px_72px_-12px_rgba(0,0,0,0.95)] w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-[#1b2538]">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#f87171]" />
                {editingId ? 'Edit Other Sport' : 'Add Other Sport'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Sport Title */}
              <div>
                <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Sports Title / Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="e.g. Football, Tennis, Kabaddi, Formula 1"
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-sm transition-colors"
                />
              </div>

              {/* Filter Category */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    Filter Category (Optional)
                  </label>
                  <span className="text-[11px] text-slate-400">Filter tab on homepage</span>
                </div>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Popular, International, Leagues (Leave empty for All)"
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-sm transition-colors"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Agar filter category doge to homepage par ye filter tab ban jayega. Agar khali chhodoge to ye directly &quot;All Sports&quot; mein dikhega.
                </p>
              </div>

              {/* Image Upload & Circle Preview */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-slate-300 text-xs font-semibold uppercase tracking-wider">
                    Sport Circle Image *
                  </label>
                  <span className="text-[11px] font-bold text-[#f87171] bg-[#181220] border border-[#3a1a24] px-2 py-0.5 rounded">
                    400 × 400 px (1:1 Circle)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">
                  Recommended square <span className="text-slate-200 font-semibold">400 × 400 px</span> (1:1 ratio, min 200 × 200 px) for crisp circular framing.
                </p>

                {imagePreview ? (
                  <div className="relative rounded-md border border-[#1e293b] bg-[#060913] mb-2 pt-4">
                    <div className="flex flex-col items-center gap-2 pb-3">
                      <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#dc2626]/70 bg-[#0b1120]">
                        <img
                          src={imagePreview}
                          alt="Sport Circle Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-xs font-bold text-white">
                        {form.name || 'Sport Name'}
                      </span>
                    </div>
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/80 text-[10px] font-semibold text-emerald-400 border border-emerald-500/40">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      <span>{imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height} px` : 'Ready'}</span>
                    </div>
                    <div className="p-2 bg-[#060913] border-t border-[#1b2538] flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
                        {imageFile ? imageFile.name : 'Current Image'}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 rounded bg-[#181220] text-[#f87171] hover:bg-[#dc2626] hover:text-white text-xs font-semibold cursor-pointer"
                      >
                        Change Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#23304a] hover:border-[#dc2626] bg-[#0a1120] rounded-md p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 mb-2"
                  >
                    <UploadCloud className="w-6 h-6 text-[#f87171]" />
                    <p className="text-xs text-[#f87171] font-semibold">Click to upload circle image</p>
                    <p className="text-[11px] text-slate-400">PNG, JPG, WebP • Recommended 400 × 400 px (1:1 Square)</p>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 shrink-0">OR Image URL:</span>
                  <input
                    type="url"
                    value={form.image}
                    onChange={(e) => {
                      setForm({ ...form, image: e.target.value });
                      if (!imageFile) setImagePreview(e.target.value);
                    }}
                    placeholder="https://example.com/sport-image.png"
                    className="w-full px-3 py-1.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-xs"
                  />
                </div>

                {imageError && (
                  <div className="mt-2 p-2 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{imageError}</span>
                  </div>
                )}
              </div>

              {/* Redirect URL & Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Redirect URL
                  </label>
                  <input
                    type="text"
                    value={form.redirect_url}
                    onChange={(e) => setForm({ ...form, redirect_url: e.target.value })}
                    required
                    placeholder="/sports/football or https://..."
                    className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-sm transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.display_order}
                    onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 text-sm transition-colors"
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="sport_active"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 rounded text-[#dc2626] focus:ring-[#dc2626] bg-[#070b14] border-[#1e293b] cursor-pointer"
                />
                <label htmlFor="sport_active" className="text-slate-300 text-sm font-medium cursor-pointer">
                  Display this sport on website
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#1b2538]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-[#131d31] rounded-md transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 rounded-md transition-all cursor-pointer "
                >
                  {saving ? 'Saving...' : editingId ? 'Update Sport' : 'Save Sport'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#0b1120] border border-[#24324d] rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_28px_72px_-12px_rgba(0,0,0,0.95)] w-full max-w-sm p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">Delete Sport Card?</h3>
            <p className="text-xs text-slate-400 mb-5">
              This will remove this sport card from the Other Sports section. You can re-add it at any time.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-[#131d31] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
