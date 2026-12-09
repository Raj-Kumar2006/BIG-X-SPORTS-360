import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { openCookieSettings } from '../components/common/CookieConsentBanner';
import {
  ShieldCheck,
  Calendar,
  MapPin,
  Mail,
  Lock,
  Cookie,
  FileText,
  AlertCircle,
  ChevronRight,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  EyeOff,
  Scale,
} from 'lucide-react';

interface TocSection {
  id: string;
  number: string;
  title: string;
}

const tocSections: TocSection[] = [
  { id: 'who-we-are', number: '01', title: 'Who we are' },
  { id: 'what-this-covers', number: '02', title: 'What this policy covers' },
  { id: 'information-we-collect', number: '03', title: 'The information we collect' },
  { id: 'why-we-use', number: '04', title: 'Why we use your information' },
  { id: 'cookies', number: '05', title: 'Cookies' },
  { id: 'who-we-share-with', number: '06', title: 'Who we share information with' },
  { id: 'outside-india', number: '07', title: 'Information processed outside India' },
  { id: 'data-retention', number: '08', title: 'How long we keep information' },
  { id: 'how-we-protect', number: '09', title: 'How we protect information' },
  { id: 'your-rights', number: '10', title: 'Your rights' },
  { id: 'children', number: '11', title: 'Children' },
  { id: 'advertising', number: '12', title: 'Advertising' },
  { id: 'other-websites', number: '13', title: 'Links to other websites' },
  { id: 'changes', number: '14', title: 'Changes to this policy' },
  { id: 'contact-grievances', number: '15', title: 'Contact and grievances' },
];

const purposesList = [
  {
    purpose: 'Reply to your email, correction request, copyright notice or grievance.',
    infoUsed: 'Your email address, name and message.',
    basis: 'You contacted us and asked us to act.',
  },
  {
    purpose: 'Understand which content readers find useful and improve the Site.',
    infoUsed: 'Google Analytics data.',
    basis: 'Your consent, which you can withdraw at any time.',
  },
  {
    purpose: 'Deliver the Site, keep it secure and prevent abuse.',
    infoUsed: 'Technical and security data.',
    basis: 'Necessary to provide the Site you asked to use.',
  },
  {
    purpose: 'Comply with the law and respond to lawful requests.',
    infoUsed: 'Any of the above, only as needed.',
    basis: 'Legal obligation.',
  },
];

export default function PrivacyPolicyPage() {
  const [activeSection, setActiveSection] = useState<string>('who-we-are');
  const [readProgress, setReadProgress] = useState<number>(0);

  const isProgrammaticScrollRef = useRef<boolean>(false);
  const scrollLockTimerRef = useRef<number | null>(null);
  const mobilePillRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    return () => {
      if (scrollLockTimerRef.current) window.clearTimeout(scrollLockTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;

    const updateOnScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        docHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollY / docHeight) * 100))) : 0;
      setReadProgress(progress);

      if (isProgrammaticScrollRef.current) return;

      const scrollPos = scrollY + 150;
      let currentId = tocSections[0].id;
      for (let i = tocSections.length - 1; i >= 0; i--) {
        const el = document.getElementById(tocSections[i].id);
        if (el && el.offsetTop <= scrollPos) {
          currentId = tocSections[i].id;
          break;
        }
      }

      setActiveSection((prev) => (prev === currentId ? prev : currentId));
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        updateOnScroll();
        rafId = 0;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateOnScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const activePill = mobilePillRefs.current[activeSection];
    if (activePill && activePill.parentElement) {
      const parent = activePill.parentElement;
      const targetLeft =
        activePill.offsetLeft - parent.clientWidth / 2 + activePill.clientWidth / 2;
      parent.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [activeSection]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    isProgrammaticScrollRef.current = true;
    if (scrollLockTimerRef.current) window.clearTimeout(scrollLockTimerRef.current);

    setActiveSection(id);

    const yOffset = -96;
    const y = el.getBoundingClientRect().top + window.scrollY + yOffset;
    window.scrollTo({ top: y, behavior: 'smooth' });

    scrollLockTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 750);
  };

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-16">
      {/* ============================================================ */}
      {/* TOP DARK LUXURY HEADER BANNER                                */}
      {/* ============================================================ */}
      <div className="bg-gradient-to-br from-[#0a1120] via-[#0f172b] to-[#16223d] text-white border-b border-slate-800 relative overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-red-600 via-red-500 to-transparent" />
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 relative z-10">
          <div className="mb-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 rounded-full group"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-red-400 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Home</span>
            </Link>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
                <span>Legal &amp; Transparency</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-white leading-tight">
                Privacy Policy
              </h1>

              <p className="text-slate-300 text-sm sm:text-base mt-2.5 leading-relaxed max-w-2xl">
                How BIGX SPORTS 360 collects, uses, and protects your information across{' '}
                <span className="text-white font-semibold">www.bigxsports360.com</span> and{' '}
                <span className="text-white font-semibold">news.bigxsports360.com</span>.
              </p>
            </div>

            {/* Clean Inline Metadata Strip (No clunky boxes) */}
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 shrink-0 lg:pb-1">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-red-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                    Last Updated
                  </span>
                  <span className="text-sm font-extrabold text-white mt-0.5 block">
                    10 December 2026
                  </span>
                </div>
              </div>

              <div className="hidden sm:block h-7 w-px bg-white/15" />

              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
                    Jurisdiction
                  </span>
                  <span className="text-sm font-extrabold text-white mt-0.5 block">
                    New Delhi, India
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Clean Inline Highlights Row (No inner cards) */}
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5 mt-7 pt-5 border-t border-white/10 text-xs text-slate-300">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              No user accounts or payments
            </span>
            <span className="flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-emerald-400 shrink-0" />
              We never sell personal data
            </span>
            <span className="flex items-center gap-2">
              <Cookie className="w-4 h-4 text-emerald-400 shrink-0" />
              Consent-only analytics
            </span>
            <span className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              HTTPS &amp; Firewall protected
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MOBILE STICKY QUICK SECTION STRIP                            */}
      {/* ============================================================ */}
      <div className="lg:hidden sticky top-15 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 px-3 py-2.5 shadow-2xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tocSections.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                ref={(el) => {
                  mobilePillRefs.current[sec.id] = el;
                }}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[#0f172b] text-white border-[#0f172b]'
                    : 'bg-gray-100 text-gray-600 border-transparent hover:bg-gray-200'
                }`}
              >
                <span className={isActive ? 'text-red-400 mr-1' : 'text-gray-400 mr-1'}>
                  {sec.number}.
                </span>
                {sec.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* MAIN CONTENT: STICKY INDEX + ONE CLEAN DOCUMENT SHEET        */}
      {/* ============================================================ */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Minimalist Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
              <div className="h-[3px] bg-gray-100 w-full">
                <div
                  className="h-full bg-red-600 transition-[width] duration-200 ease-out"
                  style={{ width: `${readProgress}%` }}
                />
              </div>

              <div className="p-3.5">
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-gray-100 px-1.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-gray-900">
                    Contents
                  </span>
                  <span className="text-[10px] font-bold text-red-600">{readProgress}%</span>
                </div>

                <nav className="space-y-0.5 max-h-[calc(100vh-250px)] overflow-y-auto no-scrollbar">
                  {tocSections.map((sec) => {
                    const isActive = activeSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => scrollToSection(sec.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors duration-200 flex items-center gap-2 cursor-pointer ${
                          isActive
                            ? 'bg-red-50/90 text-red-700 border-red-200/70'
                            : 'bg-transparent text-gray-600 border-transparent hover:bg-gray-50 hover:text-gray-900'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-black w-4 shrink-0 ${
                            isActive ? 'text-red-600' : 'text-gray-400'
                          }`}
                        >
                          {sec.number}
                        </span>
                        <span className="truncate flex-1">{sec.title}</span>
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 transition-opacity duration-200 ${
                            isActive ? 'text-red-600 opacity-100' : 'opacity-0'
                          }`}
                        />
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </aside>

          {/* Right Side: ONE Single Clean Editorial Document + Final Contact Card */}
          <div className="lg:col-span-9 space-y-6">
            {/* SINGLE UNIFIED CLEAN POLICY SHEET (Sections 1 to 14) */}
            <article className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-2xs divide-y divide-gray-100">
              {/* 1. Who we are */}
              <section id="who-we-are" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="01" title="Who we are" />
                <div className="space-y-3.5 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  <p>
                    <strong className="text-gray-900 font-bold">BIGX SPORTS 360</strong> (“BIGX”, “we”, “us”, “our”) is an independent digital sports media platform based in New Delhi, India. We publish cricket and other sports news, live scores, statistics, match analysis and videos on{' '}
                    <span className="text-gray-900 font-semibold">www.bigxsports360.com</span> and its subdomains, including{' '}
                    <span className="text-gray-900 font-semibold">news.bigxsports360.com</span> (together, the “Site”).
                  </p>
                  <p>
                    Articles in our news section are researched, written and edited by our own team and published through WordPress.
                  </p>
                  <p>
                    This Privacy Policy explains what personal data we collect through the Site, why we collect it, who we share it with and the choices you have. You can contact us about it at{' '}
                    <a
                      href="mailto:support@bigxsports360.com"
                      className="text-red-600 hover:text-red-700 font-bold hover:underline"
                    >
                      support@bigxsports360.com
                    </a>
                    .
                  </p>
                </div>
              </section>

              {/* 2. What this policy covers */}
              <section id="what-this-covers" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="02" title="What this policy covers" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  This policy covers the Site only. Our pages on Instagram, Facebook, YouTube, Telegram and X are run on those platforms, and your use of them is governed by each platform’s own privacy policy.
                </p>
              </section>

              {/* 3. The information we collect (Clean left-accent rows, NO nested card boxes) */}
              <section id="information-we-collect" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="03" title="The information we collect" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75] mb-6">
                  We collect as little personal data as we can. The Site has no user accounts, no comments and no payments, and we do not collect email addresses for marketing.
                </p>

                <div className="space-y-5 mb-6">
                  <div className="border-l-2 border-red-500 pl-4 sm:pl-5">
                    <h3 className="text-sm sm:text-[15px] font-extrabold text-gray-900 mb-1">
                      a) Information you give us
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      If you email us, we receive your email address, your name if you include it, the content of your message and any attachments.
                    </p>
                  </div>

                  <div className="border-l-2 border-red-500 pl-4 sm:pl-5">
                    <h3 className="text-sm sm:text-[15px] font-extrabold text-gray-900 mb-1">
                      b) Analytics information, only with your consent
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      If you accept analytics cookies, we use Google Analytics 4 to understand how the Site is used. It records which pages you visit, how long you stay, the website or search that brought you here, your device and browser type, and your approximate location (country and city level). It uses a random identifier stored in a cookie, not your name or email. Google states that Google Analytics 4 does not log or store IP addresses. If you reject analytics cookies, Google Analytics does not run on your visit.
                    </p>
                  </div>

                  <div className="border-l-2 border-red-500 pl-4 sm:pl-5">
                    <h3 className="text-sm sm:text-[15px] font-extrabold text-gray-900 mb-1">
                      c) Technical and security information
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      When you load any page, our hosting and security providers automatically process technical data such as your IP address, browser type, the page requested and the time of the request. This is needed to deliver the Site and protect it against attacks and misuse.
                    </p>
                  </div>

                  <div className="border-l-2 border-red-500 pl-4 sm:pl-5">
                    <h3 className="text-sm sm:text-[15px] font-extrabold text-gray-900 mb-1">
                      d) Embedded content
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      Some articles include posts or videos from YouTube, Instagram or X. When that content loads, the platform that provides it may collect data about your visit, set its own cookies and link the visit to your account with them if you are logged in. Their own privacy policies apply.
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50/70 border-l-4 border-amber-500 rounded-r-xl p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-amber-950 text-xs sm:text-sm leading-relaxed font-medium">
                    We do not ask for, and do not want, sensitive personal data such as financial details, passwords, health information, biometric data or government ID numbers. Please do not send these to us.
                  </p>
                </div>
              </section>

              {/* 4. Why we use your information */}
              <section id="why-we-use" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="04" title="Why we use your information" />

                <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 mb-5">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0f172b] text-white text-xs uppercase tracking-wider">
                        <th className="py-3 px-4 font-extrabold">Purpose</th>
                        <th className="py-3 px-4 font-extrabold">Information used</th>
                        <th className="py-3 px-4 font-extrabold">Basis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-sm text-gray-600">
                      {purposesList.map((row, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-gray-900 align-top w-2/5">
                            {row.purpose}
                          </td>
                          <td className="py-3.5 px-4 align-top w-[30%]">{row.infoUsed}</td>
                          <td className="py-3.5 px-4 align-top w-[30%] text-gray-700 font-medium">
                            {row.basis}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Clean Stacked List */}
                <div className="md:hidden divide-y divide-gray-200 border-y border-gray-200 mb-5">
                  {purposesList.map((row, idx) => (
                    <div key={idx} className="py-3.5 space-y-1.5 text-xs">
                      <p className="font-bold text-gray-900 text-[13px]">{row.purpose}</p>
                      <p className="text-gray-600">
                        <strong className="text-gray-800">Information used:</strong> {row.infoUsed}
                      </p>
                      <p className="text-gray-600">
                        <strong className="text-gray-800">Basis:</strong> {row.basis}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-l-4 border-emerald-600 bg-emerald-50/50 rounded-r-xl p-3.5 flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <p className="text-emerald-950 text-xs sm:text-sm font-bold">
                    We do not use your personal data for advertising, profiling or automated decisions, and we do not sell it.
                  </p>
                </div>
              </section>

              {/* 5. Cookies */}
              <section id="cookies" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="05" title="Cookies" />
                <div className="space-y-3 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  <p>
                    We use a small number of cookies and similar technologies. Strictly necessary cookies keep the Site working and secure. Analytics cookies are set only if you accept them.
                  </p>
                  <p>
                    You can change your choice at any time through the{' '}
                    <button
                      type="button"
                      onClick={openCookieSettings}
                      className="text-red-600 hover:underline font-bold cursor-pointer"
                    >
                      “Cookie Settings”
                    </button>{' '}
                    link in the footer. Full details are in our{' '}
                    <Link to="/cookie-policy" className="text-red-600 hover:underline font-bold">
                      Cookie Policy
                    </Link>
                    .
                  </p>
                </div>
              </section>

              {/* 6. Who we share information with (Clean bullet list) */}
              <section id="who-we-share-with" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="06" title="Who we share information with" />
                <div className="space-y-3.5 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  <p>
                    We share personal data only with service providers that help us run the Site, and only for that purpose:
                  </p>

                  <ul className="space-y-2.5 pl-1 my-3">
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-2.5 shrink-0" />
                      <span>
                        <strong className="text-gray-900">Google (Google Analytics)</strong>, for website analytics, if you consent.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-2.5 shrink-0" />
                      <span>
                        Our hosting provider (<strong className="text-gray-900">Hostinger</strong>) and security and delivery network provider (<strong className="text-gray-900">Cloudflare</strong>), which host the Site and protect it.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-2.5 shrink-0" />
                      <span>
                        Our email service provider, which stores emails sent to{' '}
                        <a
                          href="mailto:support@bigxsports360.com"
                          className="text-red-600 hover:underline font-semibold"
                        >
                          support@bigxsports360.com
                        </a>
                        .
                      </span>
                    </li>
                  </ul>

                  <p>
                    We also obtain live sports data from a third-party data provider. We do not share your personal data with that provider.
                  </p>
                  <p>
                    We may disclose information if required by law, by a court order or by a lawful request from a government authority, or where needed to protect the rights, safety or property of BIGX, our readers or others.
                  </p>
                  <p>
                    If BIGX is reorganised, registered as a company or transferred to a new owner, the information may pass to that entity, which will remain bound by this policy.
                  </p>
                </div>
              </section>

              {/* 7. Information processed outside India */}
              <section id="outside-india" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="07" title="Information processed outside India" />
                <div className="space-y-3 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  <p>
                    Some of our service providers, including Google and Cloudflare, process data on servers outside India. We use established providers that apply recognised security measures.
                  </p>
                  <p>
                    We will not transfer personal data to any country to which the Government of India restricts transfers.
                  </p>
                </div>
              </section>

              {/* 8. How long we keep information (Clean bulleted retention summary) */}
              <section id="data-retention" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="08" title="How long we keep information" />
                <ul className="space-y-3.5 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  <li className="flex items-start gap-3">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-red-50 text-red-600 font-extrabold text-[11px] shrink-0 mt-1 whitespace-nowrap">
                      24 Months
                    </span>
                    <span>
                      Emails are kept for as long as we need them to deal with your request, then for up to 24 months after the matter is closed, unless we need them longer to handle a legal claim.
                    </span>
                  </li>

                  <li className="flex items-start gap-3">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-extrabold text-[11px] shrink-0 mt-1 whitespace-nowrap">
                      14 Months
                    </span>
                    <span>
                      Google Analytics data linked to the random identifier is kept for 14 months. After that, only aggregated reports that do not identify anyone remain.
                    </span>
                  </li>

                  <li className="flex items-start gap-3">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-extrabold text-[11px] shrink-0 mt-1 whitespace-nowrap">
                      Limited
                    </span>
                    <span>
                      Server and security logs are kept by our providers for the limited periods set by their own policies.
                    </span>
                  </li>
                </ul>
              </section>

              {/* 9. How we protect information */}
              <section id="how-we-protect" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="09" title="How we protect information" />
                <div className="space-y-3 text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  <p>
                    The Site is served only over encrypted HTTPS connections and protected by a web application firewall.
                  </p>
                  <p>
                    Admin access is limited to authorised people and protected by strong passwords and two-factor authentication.
                  </p>
                  <p>
                    No website can be completely secure. If a personal data breach occurs, we will act promptly and notify affected people and authorities where the law requires.
                  </p>
                </div>
              </section>

              {/* 10. Your rights */}
              <section id="your-rights" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="10" title="Your rights" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75] mb-4">
                  Subject to applicable law, you can ask us to:
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-gray-700 text-sm mb-5">
                  {[
                    'Tell you what personal data we hold about you and how we use it.',
                    'Correct, complete or update it.',
                    'Erase it, where we no longer need it or you withdraw consent.',
                    'Stop analytics processing by withdrawing consent through Cookie Settings.',
                    'Deal with a grievance about how we handled your data.',
                    'Accept a nominee who can exercise these rights for you in the event of your death or incapacity.',
                  ].map((right, i) => (
                    <li key={i} className="flex items-start gap-2.5 py-1">
                      <Check className="w-4 h-4 text-red-600 mt-0.5 shrink-0 stroke-[2.8]" />
                      <span className="leading-relaxed">{right}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  To make a request, email{' '}
                  <a
                    href="mailto:support@bigxsports360.com?subject=Privacy%20Request"
                    className="text-red-600 hover:underline font-bold"
                  >
                    support@bigxsports360.com
                  </a>{' '}
                  with the subject “Privacy Request”. We may ask for information to confirm your identity. We aim to respond within 30 days. If you are in the European Union, the United Kingdom or Switzerland, you also have the rights given by the data protection laws there, including the right to complain to your local data protection authority.
                </p>
              </section>

              {/* 11. Children */}
              <section id="children" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="11" title="Children" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  The Site is for a general audience and is not directed at children under 18. We do not knowingly collect personal data from children. We do not use tracking for targeted advertising, and Google Analytics advertising features are switched off. If you are a parent or guardian and believe your child has sent us personal data, email us and we will delete it.
                </p>
              </section>

              {/* 12. Advertising */}
              <section id="advertising" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="12" title="Advertising" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  The Site does not show third-party advertisements at present. If that changes, we will update this policy before any advertising technology is added and ask for consent where the law requires it.
                </p>
              </section>

              {/* 13. Links to other websites */}
              <section id="other-websites" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="13" title="Links to other websites" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  The Site links to other websites, such as official cricket boards, tournaments and social media platforms. We are not responsible for their privacy practices. Please read their policies.
                </p>
              </section>

              {/* 14. Changes to this policy */}
              <section id="changes" className="p-6 sm:p-9 scroll-mt-24">
                <SectionHeading number="14" title="Changes to this policy" />
                <p className="text-gray-600 text-sm sm:text-[15px] leading-[1.75]">
                  We may update this policy when our Site, our services or the law changes. The “Last updated” date above shows the latest version. For significant changes, we will place a notice on the Site.
                </p>
              </section>
            </article>

            {/* 15. CLEAN EXECUTIVE SPLIT CONTACT & GRIEVANCE CARD */}
            <section
              id="contact-grievances"
              className="bg-gradient-to-br from-[#080f1e] via-[#0f172b] to-[#162340] rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-800 relative overflow-hidden scroll-mt-24"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-red-500 to-transparent" />
              <div className="absolute -top-20 -right-20 w-64 h-64 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                {/* Left Column: Title, Officer Identity & Redressal Note */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/15 border border-red-500/30 text-red-300 text-[10px] font-black uppercase tracking-widest mb-3">
                      <span>15</span>
                      <span className="w-1 h-1 rounded-full bg-red-400" />
                      <span>Grievance Redressal</span>
                    </div>

                    <h2 className="text-2xl sm:text-[26px] font-black text-white tracking-tight flex items-center gap-2.5 leading-snug">
                      <span>Contact and grievances</span>
                      <Scale className="w-5 h-5 text-red-400 shrink-0" />
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-300/90 mt-2.5 leading-relaxed">
                      For timelines and escalation, see our{' '}
                      <Link
                        to="/grievance-redressal"
                        className="text-red-400 hover:text-red-300 font-bold underline"
                      >
                        Grievance Redressal
                      </Link>{' '}
                      page.
                    </p>
                  </div>

                  {/* Clean Officer Signature Block */}
                  <div className="flex items-center gap-3.5 pt-4 border-t border-white/10">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-red-600 to-red-700 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-md shadow-red-600/25">
                      VS
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Grievance Officer
                      </span>
                      <p className="text-sm sm:text-base font-extrabold text-white leading-tight mt-0.5">
                        Vikram Singh, BIGX SPORTS 360
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Clean Borderless Key-Value Rows & CTAs */}
                <div className="lg:col-span-7 bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4">
                  <div className="divide-y divide-white/10">
                    <div className="py-2.5 first:pt-0.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 shrink-0">
                        <Mail className="w-3.5 h-3.5 text-red-400" />
                        Email
                      </span>
                      <a
                        href="mailto:support@bigxsports360.com"
                        className="text-sm font-extrabold text-red-400 hover:text-red-300 hover:underline whitespace-nowrap"
                      >
                        support@bigxsports360.com
                      </a>
                    </div>

                    <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 shrink-0">
                        <FileText className="w-3.5 h-3.5 text-blue-400" />
                        Subject
                      </span>
                      <span className="text-sm font-bold text-white">
                        “Grievance” or “Privacy Request”
                      </span>
                    </div>

                    <div className="py-2.5 last:pb-0.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 shrink-0">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        Location
                      </span>
                      <span className="text-sm font-bold text-white">
                        New Delhi, India
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href="mailto:support@bigxsports360.com?subject=Privacy%20Request"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold transition-all shadow-md shadow-red-600/30 whitespace-nowrap"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Email Privacy Team</span>
                      </a>
                      <a
                        href="mailto:support@bigxsports360.com?subject=Grievance"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold transition-all border border-white/15 whitespace-nowrap"
                      >
                        <span>File Grievance</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer border border-white/10"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>Top</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="w-1 h-5 rounded-full bg-red-600 shrink-0" />
      <span className="text-xs font-black text-red-600 tracking-wider">{number}.</span>
      <h2 className="text-lg sm:text-xl font-black text-[#0f172b] tracking-tight leading-snug">
        {title}
      </h2>
    </div>
  );
}
