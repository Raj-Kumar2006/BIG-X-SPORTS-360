import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Pencil, Trash2, X, Trophy, AlertCircle, CheckCircle2, UploadCloud, ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import {
  getAllTournaments,
  createTournament,
  updateTournament,
  deleteTournament,
  uploadImage,
  getStorageUrl,
  peekContentCache,
} from '../../services/contentService';
import type { Tournament } from '../../types';
import {
  AdminPageHero,
  AdminEmptyStage,
  AdminViewToggle,
  useAdminLayoutMode,
  ADMIN_CARD_CLASS,
  ADMIN_INTERACTIVE_CARD_CLASS,
  ADMIN_INPUT_CLASS,
  ADMIN_MODAL_PANEL_CLASS,
  ADMIN_PRIMARY_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
} from '../../components/admin/AdminPrimitives';

interface TournamentFormData {
  title?: string;
  category: string;
  custom_category?: string;
  image_path: string;
  redirect_url: string;
  display_order: number;
  is_active: boolean;
}

const CATEGORY_PRESETS = [
  'Cricket',
  'ICC Tournaments',
  'T20 Leagues',
  'Football',
  'Domestic',
  'Other / Custom',
];

const emptyForm: TournamentFormData = {
  title: '',
  category: 'Cricket',
  custom_category: '',
  image_path: '',
  redirect_url: '',
  display_order: 0,
  is_active: true,
};

export default function AdminTournamentsPage() {
  const toast = useToast();
  const initialTournaments = peekContentCache<Tournament[]>('all_tournaments');
  const [tournaments, setTournaments] = useState<Tournament[]>(() => initialTournaments ?? []);
  const [loading, setLoading] = useState(() => !initialTournaments);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TournamentFormData>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imageError, setImageError] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewMode, setViewMode] = useAdminLayoutMode();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTournaments = useCallback(async () => {
    try {
      const data = await getAllTournaments();
      setTournaments(data);
    } catch (err) {
      console.error('Failed to fetch tournaments', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTournaments();
  }, [fetchTournaments]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, display_order: tournaments.length + 1 });
    setImageFile(null);
    setImagePreview('');
    setImageDimensions(null);
    setImageError('');
    setModalOpen(true);
  };

  const openEditModal = (t: Tournament) => {
    setEditingId(t.id);
    const cat = t.category || 'Cricket';
    const isPreset = CATEGORY_PRESETS.includes(cat);
    setForm({
      title: t.title || '',
      category: isPreset ? cat : 'Other / Custom',
      custom_category: isPreset ? '' : cat,
      image_path: t.image_path,
      redirect_url: t.redirect_url,
      display_order: t.display_order,
      is_active: t.is_active,
    });
    setImageFile(null);
    setImagePreview(
      t.image_path
        ? t.image_path.startsWith('http')
          ? t.image_path
          : getStorageUrl('tournaments', t.image_path)
        : ''
    );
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
      const ratio = w / h;

      const isExact = (w === 400 && h === 200) || (w === 420 && h === 210) || (w === 195 && h === 95);
      const isRatioValid = w >= 190 && ratio >= 1.8 && ratio <= 2.35;

      if (!isExact && !isRatioValid) {
        setImageFile(null);
        setImagePreview('');
        setImageDimensions(null);
        setImageError(`Invalid resolution (${w} × ${h} px). Recommended 420 × 210 px or 400 × 200 px (2:1 ratio).`);
        toast.error('Invalid Dimensions', `Tournament card needs 2:1 landscape ratio (e.g. 420 × 210 px). Your image is ${w} × ${h} px.`);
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

    if (!editingId && !imageFile && !form.image_path) {
      toast.error('Image Required', 'Please upload a 400 × 200 px tournament image.');
      return;
    }

    if (imageError) {
      toast.error('Invalid Image', imageError);
      return;
    }

    setSaving(true);

    try {
      let imagePath = form.image_path;

      if (imageFile) {
        imagePath = await uploadImage('tournaments', imageFile, 'tournaments');
      }

      const categoryToSave = form.category === 'Other / Custom'
        ? (form.custom_category?.trim() || 'Cricket')
        : form.category;

      const payload = {
        title: form.title?.trim() || 'Tournament',
        category: categoryToSave,
        image_path: imagePath,
        redirect_url: form.redirect_url,
        display_order: form.display_order,
        is_active: form.is_active,
      };

      if (editingId) {
        await updateTournament(editingId, payload);
        toast.success('Tournament Updated', 'Changes saved successfully.');
      } else {
        await createTournament(payload);
        toast.success('Tournament Created', 'New tournament league published.');
      }

      setModalOpen(false);
      await fetchTournaments();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save tournament';
      console.error('Failed to save tournament', err);
      toast.error('Save Error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteTournament(deleteId);
      toast.error('Tournament Deleted', 'Tournament removed from database.');
      setDeleteId(null);
      await fetchTournaments();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete tournament';
      console.error('Failed to delete tournament', err);
      toast.error('Delete Error', message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <AdminPageHero
        description="Featured cricket league posters shown on the homepage."
        count={tournaments.length}
        countLabel="tournaments"
        actionLabel="Add Tournament"
        onAction={openAddModal}
        rightSlot={<AdminViewToggle mode={viewMode} onChange={setViewMode} />}
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-[#0b1120] border border-[#1b2538] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : tournaments.length === 0 ? (
        <AdminEmptyStage
          icon={Trophy}
          title="No tournaments yet"
          description="Add your first 400 × 200 px tournament card to display on the homepage."
          actionLabel="Add Tournament"
          onAction={openAddModal}
        />
      ) : viewMode === 'list' ? (
        <div className={cn(ADMIN_CARD_CLASS, 'divide-y divide-[#162033] overflow-hidden')}>
          {tournaments.map((t) => (
            <div
              key={t.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0f172a] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-16 h-10 rounded bg-[#060913] border border-[#1b2538] overflow-hidden shrink-0">
                  {t.image_path ? (
                    <img
                      src={
                        t.image_path.startsWith('http')
                          ? t.image_path
                          : getStorageUrl('tournaments', t.image_path)
                      }
                      alt={t.title || 'Tournament'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Trophy className="h-4 w-4 text-slate-600" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {t.title || 'Tournament'}
                    </p>
                    <span className="text-[10px] font-bold uppercase text-[#f87171] shrink-0">
                      {t.category || 'Cricket'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{t.redirect_url}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-xs text-slate-400 tabular-nums">
                  #{t.display_order}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                    t.is_active ? 'text-emerald-400' : 'text-slate-400'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', t.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                  {t.is_active ? 'Live' : 'Hidden'}
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(t)}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#1e293b] rounded transition-colors cursor-pointer"
                  title="Edit Tournament"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(t.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#1e293b] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                  title="Delete Tournament"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
          {tournaments.map((t) => (
            <div
              key={t.id}
              className={cn(ADMIN_INTERACTIVE_CARD_CLASS, 'group h-full overflow-hidden flex flex-col')}
            >
              <div className="relative h-28 bg-[#060913] overflow-hidden border-b border-[#162033]">
                {t.image_path ? (
                  <img
                    src={
                      t.image_path.startsWith('http')
                        ? t.image_path
                        : getStorageUrl('tournaments', t.image_path)
                    }
                    alt={t.title || 'Tournament'}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Trophy className="h-6 w-6 text-slate-700" />
                  </div>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-[#f87171] uppercase tracking-wider truncate">
                      {t.category || 'Cricket'}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
                      #{t.display_order}
                    </span>
                  </div>
                  <h3 className="text-white font-bold text-[13px] truncate">
                    {t.title || 'Tournament'}
                  </h3>
                  <a
                    href={t.redirect_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-white text-[11px] truncate max-w-full transition-colors"
                  >
                    <span className="truncate">{t.redirect_url}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" />
                  </a>
                </div>

                <div className="pt-2 border-t border-[#162033] flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                      t.is_active ? 'text-emerald-400' : 'text-slate-400'
                    )}
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', t.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                    {t.is_active ? 'Live' : 'Hidden'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#23304a] rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(t.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#23304a] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                      title="Delete Tournament"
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
          <div className={cn(ADMIN_MODAL_PANEL_CLASS, 'w-full max-w-lg max-h-[90vh] overflow-y-auto')}>
            <div className="flex items-center justify-between p-6 border-b border-[#1b2538]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-red-400">
                  Tournament Series
                </p>
                <h2 className="text-lg font-extrabold text-white mt-0.5">
                  {editingId ? 'Edit Tournament' : 'Add New Tournament'}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-[#162238] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 text-xs font-bold uppercase tracking-wider">
                    Tournament Image
                  </label>
                  <span className="text-[11px] font-bold text-red-400 bg-red-600/12 border border-red-500/30 px-2.5 py-0.5 rounded">
                    420 × 210 px (2:1)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  Recommended <span className="text-slate-200 font-semibold">420 × 210 px</span> or <span className="text-slate-200 font-semibold">400 × 200 px</span> (2:1 landscape ratio, min 190px wide).
                </p>

                {imagePreview ? (
                  <div className="relative rounded-md overflow-hidden border border-[#1e293b] bg-[#060913] shadow-inner group">
                    <img
                      src={imagePreview}
                      alt="Tournament Preview"
                      className="w-full h-36 object-cover"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/80 backdrop-blur-md text-[11px] font-semibold text-emerald-400 border border-emerald-500/40">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height} px` : '400 × 200 px'}</span>
                    </div>
                    <div className="p-2.5 bg-[#060913] border-t border-[#1b2538] flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 truncate max-w-[220px]">
                        {imageFile ? imageFile.name : 'Current Card Image'}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-600/15 hover:bg-red-600/25 text-red-400 border border-red-500/30 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        Change Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="group border-2 border-dashed border-[#23304a] hover:border-[#dc2626] bg-[#060913] hover:bg-[#0e1628] rounded-md p-6 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-2"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#181220] border border-[#3a1a24] text-[#f87171] flex items-center justify-center transition-colors">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <div className="text-xs">
                      <span className="text-[#f87171] font-semibold group-hover:underline">Click to upload</span>
                      <span className="text-slate-400"> or drag and drop</span>
                    </div>
                    <p className="text-[11px] text-slate-400">PNG, JPG, or WebP • 420 × 210 px / 400 × 200 px (2:1)</p>
                  </div>
                )}

                {imageError && (
                  <div className="mt-2.5 p-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{imageError}</span>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-1.5">
                  Tournament Name / Title
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  placeholder="e.g. IPL 2026, ICC Champions Trophy"
                  className={ADMIN_INPUT_CLASS}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider">
                    Filter Category (Homepage Tab)
                  </label>
                  <span className="text-[11px] text-slate-400">Where this poster appears</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CATEGORY_PRESETS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setForm({ ...form, category: cat })}
                      className={cn(
                        'px-3 py-2 rounded-md text-xs font-semibold border text-center transition-all cursor-pointer',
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
                      placeholder="Enter custom category name (e.g. Women's Cricket, Asia Cup)"
                      required={form.category === 'Other / Custom'}
                      className={cn(ADMIN_INPUT_CLASS, 'text-xs border-red-500/45')}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-1.5">
                  Redirect URL
                </label>
                <input
                  type="url"
                  value={form.redirect_url}
                  onChange={(e) => setForm({ ...form, redirect_url: e.target.value })}
                  required
                  placeholder="https://..."
                  className={ADMIN_INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-1.5">
                  Display Order
                </label>
                <input
                  type="number"
                  value={form.display_order}
                  onChange={(e) =>
                    setForm({ ...form, display_order: parseInt(e.target.value) || 0 })
                  }
                  min={0}
                  className={ADMIN_INPUT_CLASS}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="text-slate-300 text-sm font-semibold">Active on Website</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, is_active: !form.is_active })}
                  className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer',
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
                  onClick={() => setModalOpen(false)}
                  className={cn(ADMIN_SECONDARY_BTN_CLASS, 'flex-1')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={cn(ADMIN_PRIMARY_BTN_CLASS, 'flex-1')}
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
          <div className={cn(ADMIN_MODAL_PANEL_CLASS, 'w-full max-w-sm p-6')}>
            <h3 className="text-lg font-extrabold text-white mb-2">Delete Tournament</h3>
            <p className="text-slate-400 text-sm mb-6">
              Are you sure you want to delete this tournament? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className={cn(ADMIN_SECONDARY_BTN_CLASS, 'flex-1')}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md transition-colors font-bold text-xs sm:text-sm disabled:opacity-50 cursor-pointer"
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
