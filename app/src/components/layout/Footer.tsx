import { Link } from 'react-router-dom';
import { openCookieSettings } from '../common/CookieConsentBanner';

function YoutubeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function XIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TelegramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

const legalLinks = [
  { label: 'Policies & Legal Hub', href: '/policies' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms of Use', href: '/terms-of-use' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Copyright Policy', href: '/copyright-policy' },
];

const socialLinks = [
  { name: 'X (Twitter)', href: 'https://x.com/bigxsports360', icon: XIcon },
  { name: 'YouTube', href: 'https://www.youtube.com/@BigXSports360', icon: YoutubeIcon },
  { name: 'Instagram', href: 'https://www.instagram.com/bigxsports360', icon: InstagramIcon },
  { name: 'Telegram', href: 'https://t.me/bigxsports360', icon: TelegramIcon },
  { name: 'Facebook', href: 'https://www.facebook.com/bigxsports360', icon: FacebookIcon },
];

export default function Footer() {
  return (
    <footer className="bg-[#0b101b] text-slate-400 border-t border-slate-800/80 select-none">
      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 pt-10 pb-6">
        {/* Main 4-Column Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 pb-8">
          {/* Left: Brand Identity */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3.5">
            <Link to="/" className="inline-block">
              <img
                src="/logo-sm.png"
                alt="BIG X SPORTS 360"
                width={124}
                height={40}
                loading="lazy"
                decoding="async"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            </Link>

            <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed max-w-xs">
              Independent digital sports media covering live cricket scores, breaking news, match analysis, statistics, and official highlights.
            </p>

            <p className="text-[11px] text-slate-500 font-medium">
              New Delhi, India · Digital Sports Desk
            </p>
          </div>

          {/* Column 2: Policies & Legal */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold text-white tracking-tight">Policies &amp; Legal</h3>
            <div className="w-7 h-[2px] bg-red-600 mt-1.5 mb-4 rounded-full" />
            <ul className="space-y-2.5 text-xs sm:text-[13px]">
              {legalLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-slate-300/90 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Support */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold text-white tracking-tight">Support</h3>
            <div className="w-7 h-[2px] bg-red-600 mt-1.5 mb-4 rounded-full" />
            <ul className="space-y-2.5 text-xs sm:text-[13px]">
              <li>
                <Link
                  to="/contact-us"
                  className="text-slate-300/90 hover:text-white transition-colors"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  to="/grievance-redressal"
                  className="text-slate-300/90 hover:text-white transition-colors"
                >
                  Grievance Redressal
                </Link>
              </li>
              <li>
                <Link
                  to="/cookie-policy"
                  className="text-slate-300/90 hover:text-white transition-colors"
                >
                  Cookie Policy
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="text-slate-300/90 hover:text-white transition-colors cursor-pointer text-left"
                >
                  Cookie Settings
                </button>
              </li>
              <li>
                <a
                  href="mailto:support@bigxsports360.com"
                  className="text-slate-300/90 hover:text-white transition-colors break-all"
                >
                  support@bigxsports360.com
                </a>
              </li>
            </ul>
          </div>

          {/* Right Column: Follow Us (Social Icons) */}
          <div className="sm:col-span-2 lg:col-span-3">
            <h3 className="text-sm font-bold text-white tracking-tight">Follow Us</h3>
            <div className="w-7 h-[2px] bg-red-600 mt-1.5 mb-4 rounded-full" />
            <p className="text-xs text-slate-400 leading-relaxed mb-3.5 max-w-xs">
              Catch breaking updates, match clips &amp; live score alerts on our official channels.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={social.name}
                    aria-label={social.name}
                    className="w-9 h-9 rounded-lg border border-slate-700/80 hover:border-red-500/70 bg-slate-900/40 hover:bg-slate-800/80 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clean Bottom Legal Row */}
        <div className="border-t border-slate-800/80 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} BIG X SPORTS 360. All Rights Reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-slate-400">
            <span className="text-slate-300 font-medium">Made for Sports Fans</span>
            <span className="text-slate-700">|</span>
            <span>Live</span>
            <span className="text-slate-600">•</span>
            <span>Fast</span>
            <span className="text-slate-600">•</span>
            <span>Reliable</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
