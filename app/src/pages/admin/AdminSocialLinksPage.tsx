import React, { useEffect, useState, useCallback } from 'react';
import { Save, ExternalLink } from 'lucide-react';
import { AdminPageHero, AdminEmptyStage } from '../../components/admin/AdminPrimitives';
import { cn } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import {
  getAllSocialLinks,
  updateSocialLink,
  peekContentCache,
} from '../../services/contentService';
import type { SocialLink } from '../../types';

function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
  );
}

function YoutubeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor"></polygon>
    </svg>
  );
}

function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
    </svg>
  );
}

function TwitterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path>
    </svg>
  );
}

const platformIcons: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  instagram: InstagramIcon,
  youtube: YoutubeIcon,
  facebook: FacebookIcon,
  twitter: TwitterIcon,
  x: TwitterIcon,
};

const platformColors: Record<string, string> = {
  instagram: 'from-purple-500 to-pink-500',
  youtube: 'from-red-500 to-red-600',
  facebook: 'from-blue-500 to-blue-600',
  twitter: 'from-sky-400 to-sky-500',
  x: 'from-gray-500 to-gray-600',
};

export default function AdminSocialLinksPage() {
  const toast = useToast();
  const initialLinks = peekContentCache<SocialLink[]>('all_social_links');
  const [links, setLinks] = useState<SocialLink[]>(() => initialLinks ?? []);
  const [loading, setLoading] = useState(() => !initialLinks);
  const [editValues, setEditValues] = useState<Record<string, { url: string; is_active: boolean }>>(() => {
    const map: Record<string, { url: string; is_active: boolean }> = {};
    (initialLinks ?? []).forEach((l) => {
      map[l.id] = { url: l.url, is_active: l.is_active };
    });
    return map;
  });
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const fetchLinks = useCallback(async () => {
    try {
      const data = await getAllSocialLinks();
      setLinks(data);
      const values: Record<string, { url: string; is_active: boolean }> = {};
      data.forEach((link) => {
        values[link.id] = { url: link.url, is_active: link.is_active };
      });
      setEditValues(values);
    } catch (err) {
      console.error('Failed to fetch social links', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const handleSave = async (link: SocialLink) => {
    const val = editValues[link.id];
    if (!val) return;

    setSavingId(link.id);
    try {
      await updateSocialLink(link.id, { url: val.url, is_active: val.is_active });
      setSavedId(link.id);
      setTimeout(() => setSavedId(null), 2000);
      toast.success('Social Link Updated', `${link.platform.toUpperCase()} link saved successfully.`);
      await fetchLinks();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update link';
      console.error('Failed to update social link', err);
      toast.error('Update Error', message);
    } finally {
      setSavingId(null);
    }
  };

  const updateField = (id: string, field: 'url' | 'is_active', value: string | boolean) => {
    setEditValues((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const hasChanges = (link: SocialLink) => {
    const val = editValues[link.id];
    if (!val) return false;
    return val.url !== link.url || val.is_active !== link.is_active;
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHero
        eyebrow="Social Channels"
        title="Official Social Links"
        description="Manage live channel destinations for YouTube, Instagram, Facebook, and X across the header and footer."
        count={links.length}
        countLabel="channels"
        activeCount={links.filter((l) => l.is_active).length}
        icon={ExternalLink}
      />

      {/* Links List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-[#0d1526] border border-[#1b2538] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : links.length === 0 ? (
        <AdminEmptyStage
          icon={ExternalLink}
          title="No social links configured"
          description="Configured social media channel records from Supabase will appear here for quick URL updates."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {links.map((link) => {
            const Icon = platformIcons[link.platform.toLowerCase()] || ExternalLink;
            const gradient = platformColors[link.platform.toLowerCase()] || 'from-slate-600 to-slate-700';
            const val = editValues[link.id];

            return (
              <div
                key={link.id}
                className="bg-[#0b1120] border border-[#1b2538] hover:border-[#2e3f5e] rounded-md p-5 space-y-4 transition-colors"
              >
                {/* Top Row: Platform + Status Switch */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'p-2.5 rounded-lg bg-gradient-to-br shrink-0',
                        gradient
                      )}
                    >
                      <Icon className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-sm capitalize">
                        {link.platform === 'x' ? 'X (Twitter)' : link.platform}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {val?.is_active ? 'Visible on website' : 'Hidden'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateField(link.id, 'is_active', !val?.is_active)}
                    className={cn(
                      'relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0',
                      val?.is_active ? 'bg-[#dc2626]' : 'bg-[#1e293b]'
                    )}
                    aria-label={`Toggle ${link.platform}`}
                  >
                    <span
                      className={cn(
                        'inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform',
                        val?.is_active ? 'translate-x-4.5' : 'translate-x-0.5'
                      )}
                    />
                  </button>
                </div>

                {/* URL + Save */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={val?.url || ''}
                    onChange={(e) => updateField(link.id, 'url', e.target.value)}
                    placeholder={`https://${link.platform.toLowerCase()}.com/...`}
                    className="flex-1 min-w-0 px-3 py-2 bg-[#060913] border border-[#1e293b] rounded-lg text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => handleSave(link)}
                    disabled={!hasChanges(link) || savingId === link.id}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0',
                      savedId === link.id
                        ? 'bg-emerald-600 text-white'
                        : hasChanges(link)
                          ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                          : 'bg-[#131d31] text-slate-500 cursor-not-allowed border border-[#1e293b]'
                    )}
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>
                      {savingId === link.id ? 'Saving…' : savedId === link.id ? 'Saved' : 'Save'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
