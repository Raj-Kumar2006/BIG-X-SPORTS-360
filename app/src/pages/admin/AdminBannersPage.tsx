import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Pencil,
  Trash2,
  X,
  ImageIcon,
  AlertCircle,
  CheckCircle2,
  UploadCloud,
  ArrowUpRight,
  Monitor,
  Smartphone,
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
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  uploadImage,
  getStorageUrl,
  peekContentCache,
} from '../../services/contentService';
import type { Banner } from '../../types';

interface BannerFormData {
  image_path: string;
  mobile_image_path: string;
  target_url: string;
  display_order: number;
  is_active: boolean;
}

const emptyForm: BannerFormData = {
  image_path: '',
  mobile_image_path: '',
  target_url: '',
  display_order: 0,
  is_active: true,
};

export default function AdminBannersPage() {
  const toast = useToast();
  const initialBanners = peekContentCache<Banner[]>('all_banners');
  const [banners, setBanners] = useState<Banner[]>(() => initialBanners ?? []);
  const [loading, setLoading] = useState(() => !initialBanners);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BannerFormData>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imageError, setImageError] = useState<string>('');

  const [mobileImageFile, setMobileImageFile] = useState<File | null>(null);
  const [mobileImagePreview, setMobileImagePreview] = useState<string>('');
  const [mobileDimensions, setMobileDimensions] = useState<{ width: number; height: number } | null>(null);
  const [mobileImageError, setMobileImageError] = useState<string>('');

  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewMode, setViewMode] = useAdminLayoutMode();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileFileInputRef = useRef<HTMLInputElement>(null);

  const fetchBanners = useCallback(async () => {
    try {
      const data = await getAllBanners();
      setBanners(data);
    } catch (err) {
      console.error('Failed to fetch banners', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const resolveUrl = (path?: string | null) => {
    if (!path) return '';
    if (path.startsWith('http') || path.startsWith('/') || path.startsWith('data:')) return path;
    return getStorageUrl('banners', path);
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, display_order: banners.length + 1 });
    setImageFile(null);
    setImagePreview('');
    setImageDimensions(null);
    setImageError('');
    setMobileImageFile(null);
    setMobileImagePreview('');
    setMobileDimensions(null);
    setMobileImageError('');
    setModalOpen(true);
  };

  const openEditModal = (banner: Banner) => {
    setEditingId(banner.id);
    setForm({
      image_path: banner.image_path,
      mobile_image_path: banner.mobile_image_path || '',
      target_url: banner.target_url || '',
      display_order: banner.display_order,
      is_active: banner.is_active,
    });
    setImageFile(null);
    setImagePreview(resolveUrl(banner.image_path));
    setImageDimensions(null);
    setImageError('');
    setMobileImageFile(null);
    setMobileImagePreview(resolveUrl(banner.mobile_image_path));
    setMobileDimensions(null);
    setMobileImageError('');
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

      // Desktop Hero: Recommended 1440 x 360 px (supports 1200x300 - 1600x450, ratio 2.5:1 to 4.3:1)
      const isRatioValid = w >= 900 && ratio >= 2.4 && ratio <= 4.3;

      if (!isRatioValid) {
        setImageFile(null);
        setImagePreview('');
        setImageDimensions(null);
        setImageError(`Invalid resolution (${w} × ${h} px). Recommended 1440 × 360 px (min 900px width, 2.5:1 – 4:1 ratio).`);
        toast.error('Invalid Desktop Dimensions', `Recommended 1440 × 360 px. Your image is ${w} × ${h} px.`);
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

  const handleMobileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMobileImageFile(null);
      setMobileImagePreview('');
      setMobileDimensions(null);
      setMobileImageError('Please select a valid image file (.jpg, .png, .webp).');
      toast.error('Invalid File Type', 'Please upload a valid mobile banner image.');
      e.target.value = '';
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const ratio = w / h;

      // Mobile Hero: Recommended 800 x 400 px (supports 16:9 to 2.6:1, min 400px width)
      const isValid = w >= 400 && ratio >= 1.4 && ratio <= 2.8;

      if (!isValid) {
        setMobileImageFile(null);
        setMobileImagePreview('');
        setMobileDimensions(null);
        setMobileImageError(`Invalid mobile size (${w} × ${h} px). Recommended 800 × 400 px (16:9 or 2:1 ratio, min 400px wide).`);
        toast.error('Invalid Mobile Dimensions', `Recommended 800 × 400 px (2:1). Your image is ${w} × ${h} px.`);
        e.target.value = '';
      } else {
        setMobileImageFile(file);
        setMobileImagePreview(objectUrl);
        setMobileDimensions({ width: w, height: h });
        setMobileImageError('');
      }
    };

    img.onerror = () => {
      setMobileImageFile(null);
      setMobileImagePreview('');
      setMobileDimensions(null);
      setMobileImageError('Failed to load mobile image. Please select a valid file.');
      e.target.value = '';
    };

    img.src = objectUrl;
  };

  const handleClearMobileImage = () => {
    setMobileImageFile(null);
    setMobileImagePreview('');
    setMobileDimensions(null);
    setMobileImageError('');
    setForm((prev) => ({ ...prev, mobile_image_path: '' }));
    if (mobileFileInputRef.current) mobileFileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingId && !imageFile && !form.image_path) {
      toast.error('Desktop Banner Required', 'Please upload a desktop banner image (1440 × 360 px recommended).');
      return;
    }

    if (imageError || mobileImageError) {
      toast.error('Invalid Image', imageError || mobileImageError);
      return;
    }

    setSaving(true);

    try {
      let imagePath = form.image_path;
      let mobileImagePath = form.mobile_image_path;

      if (imageFile) {
        imagePath = await uploadImage('banners', imageFile, 'banners');
      }
      if (mobileImageFile) {
        mobileImagePath = await uploadImage('banners', mobileImageFile, 'banners/mobile');
      }

      const payload = {
        title: null,
        image_path: imagePath,
        mobile_image_path: mobileImagePath || null,
        target_url: form.target_url || null,
        display_order: form.display_order,
        is_active: form.is_active,
      };

      if (editingId) {
        await updateBanner(editingId, payload);
        toast.success('Banner Updated', 'Changes saved successfully.');
      } else {
        await createBanner(payload);
        toast.success('Banner Published', 'New banner is now live on homepage.');
      }

      setModalOpen(false);
      await fetchBanners();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save banner';
      console.error('Failed to save banner', err);
      toast.error('Save Error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteBanner(deleteId);
      toast.error('Banner Deleted', 'Banner was permanently removed.');
      setDeleteId(null);
      await fetchBanners();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete banner';
      console.error('Failed to delete banner', err);
      toast.error('Delete Error', message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHero
        description="Promotional hero carousel slides shown on the homepage."
        count={banners.length}
        countLabel="banners"
        actionLabel="Add Banner"
        onAction={openAddModal}
        rightSlot={<AdminViewToggle mode={viewMode} onChange={setViewMode} />}
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 auto-rows-fr">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-[#0b1120] border border-[#1b2538] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <AdminEmptyStage
          icon={ImageIcon}
          title="No banners created yet"
          description="Upload your first homepage hero banner (1200 × 300 px) to spotlight upcoming cricket series."
          actionLabel="Add First Banner"
          onAction={openAddModal}
        />
      ) : viewMode === 'list' ? (
        <div className={cn(ADMIN_CARD_CLASS, 'divide-y divide-[#162033] overflow-hidden')}>
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0f172a] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-20 h-10 rounded bg-[#060913] border border-[#1b2538] overflow-hidden shrink-0">
                  {banner.image_path ? (
                    <img
                      src={
                        banner.image_path.startsWith('http')
                          ? banner.image_path
                          : getStorageUrl('banners', banner.image_path)
                      }
                      alt="Banner"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="h-4 w-4 text-slate-600" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#f87171]">
                      Slide #{banner.display_order}
                    </span>
                    {banner.mobile_image_path && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-400">
                        <Smartphone className="w-2.5 h-2.5" />
                        Mobile Ready
                      </span>
                    )}
                  </div>
                  {banner.target_url ? (
                    <a
                      href={banner.target_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-300 hover:text-white text-xs truncate max-w-md"
                    >
                      <span className="truncate">{banner.target_url}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-slate-500 italic text-xs">No click URL</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                    banner.is_active ? 'text-emerald-400' : 'text-slate-400'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', banner.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                  {banner.is_active ? 'Live' : 'Hidden'}
                </span>

                <button
                  type="button"
                  onClick={() => openEditModal(banner)}
                  className="p-1.5 text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#1e293b] rounded transition-colors cursor-pointer"
                  title="Edit Banner"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(banner.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#1e293b] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                  title="Delete Banner"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 auto-rows-fr">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className={cn(ADMIN_INTERACTIVE_CARD_CLASS, 'group h-full overflow-hidden flex flex-col')}
            >
              <div className="relative h-24 bg-[#060913] overflow-hidden border-b border-[#162033]">
                {banner.image_path ? (
                  <img
                    src={resolveUrl(banner.image_path)}
                    alt="Banner"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="h-6 w-6 text-slate-700" />
                  </div>
                )}
                {banner.mobile_image_path && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 border border-emerald-500/40 text-[10px] font-semibold text-emerald-400">
                    <Smartphone className="w-2.5 h-2.5" />
                    Mobile Ready
                  </span>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-[#f87171] uppercase tracking-wider">
                      Hero Slide
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                      #{banner.display_order}
                    </span>
                  </div>
                  {banner.target_url ? (
                    <a
                      href={banner.target_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-200 hover:text-white text-xs font-medium truncate max-w-full mt-1"
                    >
                      <span className="truncate">{banner.target_url}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-slate-500 italic text-xs block mt-1">No click URL</span>
                  )}
                </div>

                <div className="pt-2 border-t border-[#162033] flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 text-[11px] font-semibold',
                      banner.is_active ? 'text-emerald-400' : 'text-slate-400'
                    )}
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', banner.is_active ? 'bg-emerald-400' : 'bg-slate-500')} />
                    {banner.is_active ? 'Live' : 'Hidden'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(banner)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:text-white bg-[#131d31] hover:bg-[#1b2944] border border-[#23304a] rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(banner.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 bg-[#131d31] hover:bg-[#23121a] border border-[#23304a] hover:border-[#4c1d2b] rounded transition-colors cursor-pointer"
                      title="Delete Banner"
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
                {editingId ? 'Edit Banner' : 'Add Banner'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Desktop Banner Upload (Required) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-slate-300 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-[#f87171]" />
                    <span>Desktop Banner *</span>
                  </label>
                  <span className="text-[11px] font-bold text-[#f87171] bg-[#181220] border border-[#3a1a24] px-2 py-0.5 rounded">
                    1440 × 360 px (4:1)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  Recommended <span className="text-slate-200 font-semibold">1440 × 360 px</span> or <span className="text-slate-200 font-semibold">1200 × 300 px</span> (2.5:1 – 4:1 ratio, min 900px width).
                </p>

                {imagePreview ? (
                  <div className="relative rounded-md overflow-hidden border border-[#1e293b] bg-[#060913] shadow-inner group">
                    <img
                      src={imagePreview}
                      alt="Desktop Banner Preview"
                      className="w-full h-32 object-cover"
                    />

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-[11px] font-semibold text-emerald-400 border border-emerald-500/40 shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height} px` : 'Desktop Ready'}</span>
                    </div>

                    <div className="p-2.5 bg-[#060913] border-t border-[#1b2538] flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 truncate max-w-[210px]">
                        {imageFile ? imageFile.name : 'Current Desktop Banner'}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#181220] hover:bg-[#dc2626] text-[#f87171] hover:text-white border border-[#3a1a24] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        Change
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="group relative border-2 border-dashed border-[#23304a] hover:border-[#dc2626] bg-[#060913] hover:bg-[#0e1628] rounded-md p-5 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-1.5"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#181220] border border-[#3a1a24] text-[#f87171] flex items-center justify-center group-hover:scale-105 transition-all">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <div className="text-xs">
                      <span className="text-[#f87171] font-semibold group-hover:underline">Upload Desktop Poster</span>
                      <span className="text-slate-400"> (PNG, JPG, WebP)</span>
                    </div>
                    <p className="text-[11px] text-slate-400">1440 × 360 px or 1200 × 300 px recommended</p>
                  </div>
                )}

                {imageError && (
                  <div className="mt-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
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

              {/* Mobile Banner Upload (Optional Separate Poster) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-slate-300 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Mobile Banner (Optional)</span>
                  </label>
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                    800 × 400 px (2:1)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  Recommended <span className="text-slate-200 font-semibold">800 × 400 px</span> (or 16:9 / 2:1, min 400px wide) for mobile screens. Falls back to desktop banner if empty.
                </p>

                {mobileImagePreview ? (
                  <div className="relative rounded-md overflow-hidden border border-[#1e293b] bg-[#060913] shadow-inner group">
                    <img
                      src={mobileImagePreview}
                      alt="Mobile Banner Preview"
                      className="w-full h-32 object-cover"
                    />

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-[11px] font-semibold text-emerald-400 border border-emerald-500/40 shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{mobileDimensions ? `${mobileDimensions.width} × ${mobileDimensions.height} px` : 'Mobile Ready'}</span>
                    </div>

                    <div className="p-2.5 bg-[#060913] border-t border-[#1b2538] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 truncate max-w-[160px]">
                        {mobileImageFile ? mobileImageFile.name : 'Current Mobile Banner'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleClearMobileImage}
                          className="px-2.5 py-1 rounded-md bg-[#131d31] hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-[#23304a] text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => mobileFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#181220] hover:bg-[#dc2626] text-[#f87171] hover:text-white border border-[#3a1a24] text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          Change
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => mobileFileInputRef.current?.click()}
                    className="group relative border-2 border-dashed border-[#23304a] hover:border-emerald-500/70 bg-[#060913] hover:bg-[#0e1628] rounded-md p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-1.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-all">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div className="text-xs">
                      <span className="text-emerald-400 font-semibold group-hover:underline">Upload Mobile Poster</span>
                      <span className="text-slate-400"> (Optional)</span>
                    </div>
                    <p className="text-[11px] text-slate-400">800 × 400 px (2:1) or 720 × 405 px (16:9)</p>
                  </div>
                )}

                {mobileImageError && (
                  <div className="mt-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{mobileImageError}</span>
                  </div>
                )}

                <input
                  ref={mobileFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleMobileImageChange}
                  className="hidden"
                />
              </div>

              {/* Target URL */}
              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">
                  Click Link / Target URL (Optional)
                </label>
                <input
                  type="text"
                  value={form.target_url}
                  onChange={(e) => setForm({ ...form, target_url: e.target.value })}
                  placeholder="https://example.com or /sports/cricket"
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors"
                />
                <p className="text-slate-400 text-xs mt-1">Users will be redirected to this link when they click the banner.</p>
              </div>

              {/* Display Order */}
              <div>
                <label className="block text-slate-400 text-sm font-medium mb-1.5">
                  Display Order
                </label>
                <input
                  type="number"
                  value={form.display_order}
                  onChange={(e) =>
                    setForm({ ...form, display_order: parseInt(e.target.value) || 0 })
                  }
                  min={0}
                  className="w-full px-4 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white focus:outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/20 transition-colors"
                />
              </div>

              {/* Active Toggle */}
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

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
            <h3 className="text-lg font-bold text-white mb-2">Delete Banner</h3>
            <p className="text-slate-400 text-sm mb-6">
              Are you sure you want to delete this banner? This action cannot be undone.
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
