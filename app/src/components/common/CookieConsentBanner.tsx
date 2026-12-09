import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';

interface ConsentPreferences {
  necessary: boolean;
  analytics: boolean;
  updatedAt: string;
}

const COOKIE_NAME = 'bxs_preferences';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function readPreferences(): ConsentPreferences | null {
  try {
    const cookieMatch = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${COOKIE_NAME}=`));
    if (cookieMatch) {
      const raw = decodeURIComponent(cookieMatch.split('=')[1]);
      const parsed = JSON.parse(raw);
      if (typeof parsed?.analytics === 'boolean') return parsed;
    }

    const lsRaw = localStorage.getItem(COOKIE_NAME);
    if (lsRaw) {
      const parsed = JSON.parse(lsRaw);
      if (typeof parsed?.analytics === 'boolean') return parsed;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

function savePreferences(analyticsAccepted: boolean): ConsentPreferences {
  const prefs: ConsentPreferences = {
    necessary: true,
    analytics: analyticsAccepted,
    updatedAt: new Date().toISOString(),
  };

  const encoded = encodeURIComponent(JSON.stringify(prefs));
  const hostname = window.location.hostname;
  const domainAttr = hostname.endsWith('bigxsports360.com')
    ? '; domain=.bigxsports360.com'
    : '';
  const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';

  document.cookie = `${COOKIE_NAME}=${encoded}; max-age=${ONE_YEAR_SECONDS}; path=/${domainAttr}; SameSite=Lax${secureAttr}`;
  try {
    localStorage.setItem(COOKIE_NAME, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }

  // Google Consent Mode v2 integration
  const w = window as any;
  if (typeof w.gtag === 'function') {
    w.gtag('consent', 'update', {
      analytics_storage: analyticsAccepted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }

  return prefs;
}

export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent('bigx_open_cookie_settings'));
}

export default function CookieConsentBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    // Google Consent Mode v2 default denied state
    const w = window as any;
    w.dataLayer = w.dataLayer || [];
    if (typeof w.gtag !== 'function') {
      w.gtag = function gtag(...args: any[]) {
        w.dataLayer.push(args);
      };
      w.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }

    const saved = readPreferences();
    if (saved) {
      setAnalyticsEnabled(saved.analytics);
      w.gtag('consent', 'update', {
        analytics_storage: saved.analytics ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      setShowBanner(false);
    } else {
      setShowBanner(true);
    }

    const handleOpenSettings = () => {
      const latest = readPreferences();
      setAnalyticsEnabled(latest ? latest.analytics : false);
      setShowBanner(false);
      setShowSettingsModal(true);
    };

    window.addEventListener('bigx_open_cookie_settings', handleOpenSettings);
    return () => window.removeEventListener('bigx_open_cookie_settings', handleOpenSettings);
  }, []);

  const handleAcceptAll = () => {
    savePreferences(true);
    setAnalyticsEnabled(true);
    setShowBanner(false);
    setShowSettingsModal(false);
  };

  const handleRejectAll = () => {
    savePreferences(false);
    setAnalyticsEnabled(false);
    setShowBanner(false);
    setShowSettingsModal(false);
  };

  const handleSaveSettings = () => {
    savePreferences(analyticsEnabled);
    setShowBanner(false);
    setShowSettingsModal(false);
  };

  return (
    <>
      {/* First-Visit Cookie Banner (Equal prominence Accept & Reject + Settings) */}
      {showBanner && !showSettingsModal && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-[#0f172b] text-white border border-slate-700/90 rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0 mt-0.5">
                <Cookie className="w-4 h-4" />
              </div>
              <div className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                <p className="font-extrabold text-white text-sm mb-0.5">
                  Cookie Preferences
                </p>
                <p>
                  We use strictly necessary cookies to keep the Site working and secure. Analytics cookies (Google Analytics 4) run only if you accept them. Read our{' '}
                  <Link to="/cookie-policy" className="text-red-400 hover:underline font-semibold">
                    Cookie Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowBanner(false);
                  setShowSettingsModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>

              {/* Equal size and prominence Reject & Accept buttons */}
              <button
                type="button"
                onClick={handleRejectAll}
                className="min-w-[92px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-extrabold transition cursor-pointer"
              >
                Reject
              </button>

              <button
                type="button"
                onClick={handleAcceptAll}
                className="min-w-[92px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 border border-red-500 text-white text-xs font-extrabold transition cursor-pointer shadow-sm shadow-red-600/25"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cookie Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
            <div className="bg-[#0f172b] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-red-400" />
                <h3 className="text-base font-black tracking-tight">Cookie Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                aria-label="Close Cookie Settings"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-600 leading-relaxed">
                Manage your cookie choices for bigxsports360.com and news.bigxsports360.com. See our{' '}
                <Link
                  to="/cookie-policy"
                  onClick={() => setShowSettingsModal(false)}
                  className="text-red-600 font-bold hover:underline"
                >
                  Cookie Policy
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy-policy"
                  onClick={() => setShowSettingsModal(false)}
                  className="text-red-600 font-bold hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>

              {/* Strictly Necessary / Functional */}
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-xs font-extrabold text-gray-900">
                    Strictly Necessary &amp; Functional
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                    Keeps the Site working and secure, and saves your preferences (`bxs_preferences`). Always active.
                  </p>
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  Always On
                </span>
              </div>

              {/* Analytics Toggle */}
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-xs font-extrabold text-gray-900">
                    Analytics (Google Analytics 4)
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                    Helps us understand which sports articles and features readers find useful (`_ga`, `_ga_&lt;ID&gt;`).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={analyticsEnabled}
                  onClick={() => setAnalyticsEnabled((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                    analyticsEnabled ? 'bg-red-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                      analyticsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleRejectAll}
                className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 text-xs font-extrabold transition cursor-pointer"
              >
                Reject All
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-4 py-2 rounded-xl bg-[#0f172b] hover:bg-slate-800 text-white text-xs font-extrabold transition cursor-pointer"
              >
                Save Preferences
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer"
              >
                Accept All
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
