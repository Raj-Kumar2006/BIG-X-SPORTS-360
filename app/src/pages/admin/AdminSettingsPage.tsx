import React, { useEffect, useState, useCallback } from 'react';
import {
  Save,
  Settings,
  FileText,
  Copyright,
  Link as LinkIcon,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { AdminPageHero } from '../../components/admin/AdminPrimitives';
import { cn } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import {
  getWebsiteSettings,
  updateWebsiteSetting,
  logActivity,
  peekContentCache,
} from '../../services/contentService';

interface SettingsData {
  footer_description: string;
  copyright_text: string;
  footer_links: string;
  admin_security_pin: string;
}

const defaultSettings: SettingsData = {
  footer_description:
    'Your one-stop destination for live cricket scores, breaking sports news, match updates, fantasy points and video highlights.',
  copyright_text: '© 2026 BIG X SPORTS 360. All rights reserved.',
  footer_links: '',
  admin_security_pin: '',
};

export default function AdminSettingsPage() {
  const toast = useToast();
  const cachedSettings = peekContentCache<Record<string, string>>('website_settings');
  const hydratedSettings: SettingsData | null = cachedSettings
    ? {
        footer_description: cachedSettings.footer_description || defaultSettings.footer_description,
        copyright_text: cachedSettings.copyright_text || defaultSettings.copyright_text,
        footer_links: cachedSettings.footer_links || defaultSettings.footer_links,
        admin_security_pin: cachedSettings.admin_security_pin || defaultSettings.admin_security_pin,
      }
    : null;
  const [settings, setSettings] = useState<SettingsData>(() => hydratedSettings ?? defaultSettings);
  const [original, setOriginal] = useState<SettingsData>(() => hydratedSettings ?? defaultSettings);
  const [loading, setLoading] = useState(() => !hydratedSettings);
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [savedSection, setSavedSection] = useState<string | null>(null);

  // Dedicated PIN Management State
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);
  const [pinSuccess, setPinSuccess] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await getWebsiteSettings();
      const loaded: SettingsData = {
        footer_description: data.footer_description || defaultSettings.footer_description,
        copyright_text: data.copyright_text || defaultSettings.copyright_text,
        footer_links: data.footer_links || defaultSettings.footer_links,
        admin_security_pin: data.admin_security_pin || defaultSettings.admin_security_pin,
      };
      setSettings(loaded);
      setOriginal(loaded);
    } catch (err) {
      console.error('Failed to fetch settings', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Save general website setting section
  const handleSaveSection = async (key: keyof SettingsData) => {
    setSavingSection(key);
    try {
      await updateWebsiteSetting(key, settings[key]);
      setOriginal((prev) => ({ ...prev, [key]: settings[key] }));
      setSavedSection(key);
      toast.success('Setting Saved', `Updated ${key.replace(/_/g, ' ')} successfully.`);
      setTimeout(() => setSavedSection(null), 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save setting';
      console.error('Failed to save setting', err);
      toast.error('Save Error', message);
    } finally {
      setSavingSection(null);
    }
  };

  // Dedicated PIN Update Handler with Strict Validation
  const handleUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);

    const cleanNewPin = newPin.trim();
    const cleanConfirmPin = confirmPin.trim();

    if (!/^\d{6}$/.test(cleanNewPin)) {
      setPinError('PIN must be exactly 6 digits (numbers only).');
      toast.error('Validation Error', 'PIN must be exactly 6 digits.');
      return;
    }

    if (cleanNewPin !== cleanConfirmPin) {
      setPinError('New PIN and Confirm PIN do not match.');
      toast.error('Mismatch Error', 'New PIN and Confirm PIN do not match.');
      return;
    }

    setPinSaving(true);
    try {
      // 1. Save directly to Supabase DB website_settings table
      await updateWebsiteSetting('admin_security_pin', cleanNewPin);

      // 2. Also sync to localStorage for immediate cross-tab reactivity
      localStorage.setItem('bigx_security_pin', cleanNewPin);

      // 3. Update component state
      setSettings((prev) => ({ ...prev, admin_security_pin: cleanNewPin }));
      setOriginal((prev) => ({ ...prev, admin_security_pin: cleanNewPin }));

      // 4. Log to recent activity
      await logActivity({
        action_type: 'updated',
        entity_type: 'settings',
        entity_title: 'Security Access PIN',
        details: 'Changed 6-digit terminal access PIN',
        status: 'Active',
      });

      setPinSuccess(true);
      setNewPin('');
      setConfirmPin('');
      toast.success('PIN Updated Successfully', `New access PIN (${cleanNewPin}) is now active.`);

      setTimeout(() => setPinSuccess(false), 3000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update PIN';
      console.error('PIN update error:', err);
      toast.error('PIN Update Failed', message);
      setPinError(message);
    } finally {
      setPinSaving(false);
    }
  };

  const hasChanges = (key: keyof SettingsData) => settings[key] !== original[key];

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-44 bg-[#0d1526] border border-[#1b2538] rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  const generalSections: {
    key: keyof SettingsData;
    title: string;
    description: string;
    icon: React.ElementType;
    multiline: boolean;
    placeholder: string;
  }[] = [
      {
        key: 'footer_description',
        title: 'Footer Description',
        description: 'The description text shown in the footer below the logo.',
        icon: FileText,
        multiline: true,
        placeholder: 'Enter footer description...',
      },
      {
        key: 'copyright_text',
        title: 'Copyright Notice',
        description: 'The copyright notice displayed at the bottom of every page.',
        icon: Copyright,
        multiline: false,
        placeholder: '© 2026 BIG X SPORTS 360. All rights reserved.',
      },
      {
        key: 'footer_links',
        title: 'Footer Navigation Links',
        description:
          'Additional footer links in JSON format: [{"label":"Link","url":"/path"}]',
        icon: LinkIcon,
        multiline: true,
        placeholder: '[{"label":"Privacy","url":"/privacy"},{"label":"Terms","url":"/terms"}]',
      },
    ];

  return (
    <div className="space-y-6 pb-10 max-w-4xl">
      <AdminPageHero
        description="Manage your 6-digit admin passcode and footer website details."
      />

      {/* Clean 6-Digit Access PIN Card */}
      <div className="bg-[#0b1120] border border-[#1b2538] rounded-md p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-[#162033]">
          <div>
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 text-[#f87171]" />
              <h2 className="text-base font-bold text-white">6-Digit Access PIN</h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Active
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Required on Step 1 before signing in to the admin panel.
            </p>
          </div>

          <div className="bg-[#060913] border border-[#1e293b] rounded-lg px-3 py-1.5 flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
            <span className="text-xs text-slate-400">Current:</span>
            <span className="font-mono text-sm font-bold text-white tracking-wider">
              {showCurrentPin ? settings.admin_security_pin : '••••••'}
            </span>
            <button
              type="button"
              onClick={() => setShowCurrentPin(!showCurrentPin)}
              className="text-slate-400 hover:text-white transition-colors p-0.5 cursor-pointer"
              title={showCurrentPin ? 'Hide PIN' : 'Show PIN'}
            >
              {showCurrentPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <form onSubmit={handleUpdatePin} className="space-y-4">
          {pinError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{pinError}</span>
            </div>
          )}

          {pinSuccess && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>New 6-digit access PIN saved!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                New 6-Digit PIN
              </label>
              <div className="relative">
                <input
                  type={showNewPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6 digits"
                  className="w-full px-3.5 pr-10 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white font-mono text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-colors tracking-widest"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPin(!showNewPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                >
                  {showNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Confirm 6-Digit PIN
              </label>
              <input
                type={showNewPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Re-enter 6 digits"
                className="w-full px-3.5 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white font-mono text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-colors tracking-widest"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={newPin.length !== 6 || confirmPin.length !== 6 || pinSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              {pinSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Updating…
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" /> Update PIN
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Unified Clean Website Details Card */}
      <div className="bg-[#0b1120] border border-[#1b2538] rounded-md divide-y divide-[#162033]">
        <div className="px-5 py-4 flex items-center gap-2">
          <Settings className="h-4 w-4 text-[#f87171]" />
          <h2 className="text-sm font-bold text-white">Website & Footer Settings</h2>
        </div>

        {generalSections.map(({ key, title, description, icon: Icon, multiline, placeholder }) => (
          <div key={key} className="p-5 sm:p-6 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Icon className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-white font-semibold text-sm">{title}</h3>
                  <p className="text-slate-400 text-xs mt-0.5">{description}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSaveSection(key)}
                disabled={!hasChanges(key) || savingSection === key}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0',
                  savedSection === key
                    ? 'bg-emerald-600 text-white'
                    : hasChanges(key)
                      ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                      : 'bg-[#131d31] text-slate-500 cursor-not-allowed border border-[#1e293b]'
                )}
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {savingSection === key
                    ? 'Saving…'
                    : savedSection === key
                      ? 'Saved'
                      : 'Save'}
                </span>
              </button>
            </div>

            {multiline ? (
              <textarea
                value={settings[key]}
                onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                rows={3}
                placeholder={placeholder}
                className="w-full px-3.5 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-colors resize-none text-sm"
              />
            ) : (
              <input
                type="text"
                value={settings[key]}
                onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                placeholder={placeholder}
                className="w-full px-3.5 py-2.5 bg-[#060913] border border-[#1e293b] rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-colors text-sm"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
