import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Cookie,
  Copyright,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  Megaphone,
  Newspaper,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { openCookieSettings } from '../components/common/CookieConsentBanner';

interface PolicyCard {
  id: string;
  tag: string;
  title: string;
  description: string;
  to: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const legalPolicies: PolicyCard[] = [
  {
    id: 'privacy-policy',
    tag: 'Privacy',
    title: 'Privacy Policy',
    description:
      'What personal data we collect, consent-based GA4 analytics, retention timelines, security, and your privacy rights.',
    to: '/privacy-policy',
    badge: '10 Dec 2026',
    icon: ShieldCheck,
  },
  {
    id: 'terms-of-use',
    tag: 'Terms',
    title: 'Terms of Use',
    description:
      'Rules of use, content ownership, live score and prediction limits, no betting policy, liability, and New Delhi jurisdiction.',
    to: '/terms-of-use',
    icon: FileText,
  },
  {
    id: 'cookie-policy',
    tag: 'Cookies',
    title: 'Cookie Policy',
    description:
      'Confirmed cookies (bxs_admin_session, bxs_preferences), optional Google Analytics cookies, embeds, and consent choices.',
    to: '/cookie-policy',
    icon: Cookie,
  },
  {
    id: 'disclaimer',
    tag: 'Disclaimer',
    title: 'Disclaimer',
    description:
      'Live data accuracy limits, editorial predictions, AI-assisted content checks, no betting, and independence notice.',
    to: '/disclaimer',
    icon: ShieldAlert,
  },
  {
    id: 'copyright-policy',
    tag: 'Copyright',
    title: 'Copyright & Takedown Policy',
    description:
      'BIGX SPORTS 360 IP ownership, fair dealing, third-party media attribution, and copyright takedown procedure.',
    to: '/copyright-policy',
    icon: Copyright,
  },
  {
    id: 'grievance-redressal',
    tag: 'Grievance',
    title: 'Grievance Redressal',
    description:
      'Grievance Officer Vikram Singh, 24-hour acknowledgement & 15-day timelines, escalation, and monthly report.',
    to: '/grievance-redressal',
    icon: Scale,
  },
  {
    id: 'editorial-policy',
    tag: 'Standards',
    title: 'Editorial Policy',
    description:
      'Includes Fact-Checking steps, source verification, Toss vs Playing XI labels, AI rules, and editorial independence.',
    to: '/editorial-policy',
    icon: Newspaper,
  },
  {
    id: 'corrections-policy',
    tag: 'Accuracy',
    title: 'Corrections & Updates Policy',
    description:
      'How to report errors, correction notice standards, live story updates in IST, and content removal principles.',
    to: '/corrections-policy',
    icon: FileCheck2,
  },
  {
    id: 'advertising-policy',
    tag: 'Ads & Sponsors',
    title: 'Advertising & Sponsorship Policy',
    description:
      'Current ad-free status, future sponsorship labels, and permanent ban on betting, surrogate, or misleading promotions.',
    to: '/advertising-policy',
    icon: Megaphone,
  },
];

const companyPages = [
  {
    title: 'About Us',
    description:
      'Who runs BIGX SPORTS 360, our independent New Delhi newsroom, WordPress coverage, and official channels.',
    to: '/about-us',
    icon: Building2,
  },
  {
    title: 'Contact Us',
    description:
      'Direct email support@bigxsports360.com with dedicated subject lines for feedback, corrections, and grievances.',
    to: '/contact-us',
    icon: PhoneCall,
  },
];

export default function PoliciesPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-16">
      {/* ============================================================ */}
      {/* DARK NAVY HERO BANNER                                        */}
      {/* ============================================================ */}
      <div className="bg-gradient-to-br from-[#0a1120] via-[#0f172b] to-[#16223d] text-white border-b border-slate-800 relative overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-red-600 via-red-500 to-transparent" />
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 rounded-full group"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-red-400 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Home</span>
            </Link>

            <button
              type="button"
              onClick={openCookieSettings}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              <Cookie className="w-3.5 h-3.5 text-red-400" />
              <span>Cookie Settings</span>
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                <Scale className="w-3.5 h-3.5 text-red-400" />
                <span>Legal &amp; Governance</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-white leading-tight">
                Policies &amp; Legal Center
              </h1>

              <p className="text-slate-300 text-sm sm:text-base mt-2.5 leading-relaxed max-w-2xl">
                Official legal, privacy, editorial, and compliance pages covering{' '}
                <span className="text-white font-semibold">www.bigxsports360.com</span> and{' '}
                <span className="text-white font-semibold">news.bigxsports360.com</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 shrink-0 lg:pb-1">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-red-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                    Location
                  </span>
                  <span className="text-sm font-extrabold text-white mt-0.5 block">
                    New Delhi, India
                  </span>
                </div>
              </div>

              <div className="hidden sm:block h-7 w-px bg-white/15" />

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                    Support Desk
                  </span>
                  <a
                    href="mailto:support@bigxsports360.com"
                    className="text-sm font-extrabold text-white hover:text-red-300 mt-0.5 block"
                  >
                    support@bigxsports360.com
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CLEAN CLICKABLE 11-PAGE DIRECTORY GRID                       */}
      {/* ============================================================ */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10 space-y-10">
        {/* Legal, Standards & Governance Pages (9) */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-red-600" />
              <h2 className="text-xl sm:text-2xl font-black text-[#0f172b] tracking-tight">
                Legal Pages &amp; Policies
              </h2>
            </div>
            <span className="text-xs font-bold text-gray-400">
              {legalPolicies.length} Policies
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {legalPolicies.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group bg-white rounded-2xl border border-gray-200/85 hover:border-red-300 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-[#0f172b] group-hover:bg-red-600 text-white flex items-center justify-center transition-colors duration-200 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>

                      {item.badge ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100 text-[10px] font-extrabold uppercase tracking-wide">
                          {item.badge}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          {item.tag}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-black text-[#0f172b] group-hover:text-red-600 transition-colors mb-1.5">
                      {item.title}
                    </h3>

                    <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold text-[#0f172b] group-hover:text-red-600 transition-colors">
                    <span>Read Document</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Company & Support (Aligned 3-Column Row) */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-red-600" />
              <h2 className="text-xl sm:text-2xl font-black text-[#0f172b] tracking-tight">
                Company &amp; Support
              </h2>
            </div>
            <span className="text-xs font-bold text-gray-400">About &amp; Help</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {companyPages.map((page) => {
              const Icon = page.icon;
              const tagLabel = page.to === '/about-us' ? 'Company' : 'Support';
              return (
                <Link
                  key={page.to}
                  to={page.to}
                  className="group bg-white rounded-2xl border border-gray-200/85 hover:border-red-300 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-[#0f172b] group-hover:bg-red-600 text-white flex items-center justify-center transition-colors duration-200 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        {tagLabel}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-[#0f172b] group-hover:text-red-600 transition-colors mb-1.5">
                      {page.title}
                    </h3>

                    <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                      {page.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold text-[#0f172b] group-hover:text-red-600 transition-colors">
                    <span>Open Page</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}

            {/* 3rd Balanced Card: Direct Compliance & Email Desk */}
            <a
              href="mailto:support@bigxsports360.com"
              className="group bg-gradient-to-br from-[#0a1120] via-[#0f172b] to-[#16223d] rounded-2xl border border-slate-800 hover:border-red-500/60 p-5 sm:p-6 text-white shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col justify-between relative overflow-hidden"
            >
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-red-600/20 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-red-600/30">
                    <Mail className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                    Direct Desk
                  </span>
                </div>

                <h3 className="text-base font-black text-white group-hover:text-red-400 transition-colors mb-1.5">
                  Email Privacy &amp; Editorial
                </h3>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Grievance Officer: Vikram Singh • Replies within 2 working days, grievances acknowledged in 24h.
                </p>
              </div>

              <div className="relative z-10 mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs font-extrabold text-red-400 group-hover:text-red-300 transition-colors">
                <span className="truncate">support@bigxsports360.com</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
