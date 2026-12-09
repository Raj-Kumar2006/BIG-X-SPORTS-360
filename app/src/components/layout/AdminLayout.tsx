import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Image,
  Trophy,
  FileText,
  Video,
  Share2,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  Compass,
  Mail,
  History,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { prefetchAdminContent } from '../../services/contentService';
import {
  ADMIN_MODAL_PANEL_CLASS,
  ADMIN_PRIMARY_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
} from '../admin/AdminPrimitives';

const navLinks = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Banners', href: '/admin/banners', icon: Image },
  { label: 'Tournaments', href: '/admin/tournaments', icon: Trophy },
  { label: 'Other Sports', href: '/admin/other-sports', icon: Compass },
  { label: 'Blogs & News', href: '/admin/blogs', icon: FileText },
  { label: 'Videos', href: '/admin/videos', icon: Video },
  { label: 'Social Links', href: '/admin/social-links', icon: Share2 },
  { label: 'Email', href: '/admin/email', icon: Mail },
  { label: 'History', href: '/admin/history', icon: History },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

function getPageTitle(pathname: string): string {
  if (pathname === '/admin') return 'Dashboard';
  if (pathname.startsWith('/admin/banners')) return 'Hero Banners';
  if (pathname.startsWith('/admin/tournaments')) return 'Tournaments';
  if (pathname.startsWith('/admin/other-sports')) return 'Other Sports';
  if (pathname.startsWith('/admin/blogs')) return 'Blogs & News';
  if (pathname.startsWith('/admin/videos')) return 'Videos';
  if (pathname.startsWith('/admin/social-links')) return 'Social Links';
  if (pathname.startsWith('/admin/email')) return 'Email Dispatch';
  if (pathname.startsWith('/admin/history')) return 'Activity History';
  if (pathname.startsWith('/admin/settings')) return 'Settings';
  return 'Admin';
}

function maskAdminEmail(email?: string | null): string {
  if (!email || !email.includes('@')) return 'Protected Session';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] ?? 'a'}••@${domain}`;
  return `${local.slice(0, 2)}•••@${domain}`;
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();

  const pageTitle = getPageTitle(location.pathname);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    prefetchAdminContent();
  }, []);

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loggingOut) setConfirmLogoutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLogoutOpen, loggingOut]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
    } finally {
      setLoggingOut(false);
      setConfirmLogoutOpen(false);
      navigate('/admin/login');
    }
  };

  const isActive = (href: string) =>
    href === '/admin'
      ? location.pathname === '/admin'
      : location.pathname.startsWith(href);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0b1120] border-r border-[#162033] select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-[#162033] flex items-center shrink-0">
        <Link to="/admin" className="flex items-center">
          <img
            src="/logo.png"
            alt="BIG X SPORTS 360"
            className="h-8 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Clean Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin Navigation">
        {navLinks.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              to={href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13px] transition-colors border',
                active
                  ? 'bg-[#17111b] border-[#521e28] text-white font-semibold'
                  : 'border-transparent text-slate-400 font-medium hover:text-white hover:bg-[#11192b]'
              )}
            >
              <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-[#f87171]' : 'text-slate-400')} />
              <span className="truncate flex-1">{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Refined Admin Account Card */}
      <div className="p-3 border-t border-[#162033] bg-[#080d1a]">
        <div className="rounded-md bg-[#060913] border border-[#1b2538] p-3 space-y-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-8 h-8 rounded-md bg-[#181220] border border-[#3a1a24] flex items-center justify-center text-[#f87171] shrink-0">
              <ShieldCheck className="w-4 h-4" />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#060913]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <p className="text-xs font-bold text-white truncate">Administrator</p>
                <span className="text-[10px] font-semibold text-emerald-400 shrink-0">Live</span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {maskAdminEmail(user?.email)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold text-rose-400 hover:text-white bg-[#131d31] hover:bg-[#dc2626] border border-[#1e293b] hover:border-[#dc2626] transition-colors cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#060913] text-slate-100 overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 z-20">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/75 transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={cn(
          'lg:hidden fixed inset-y-0 left-0 z-50 w-64 max-w-[82vw] transform transition-transform duration-300 ease-in-out shadow-2xl',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="relative h-full">
          {SidebarContent}
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="absolute top-4 right-3 p-1.5 text-slate-400 hover:text-white bg-[#131d31] border border-[#23304a] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Minimal Topbar */}
        <header className="h-16 px-4 sm:px-6 lg:px-8 bg-[#0b1120] border-b border-[#162033] flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-2 text-slate-300 hover:text-white hover:bg-[#131d31] border border-[#1e293b] rounded-lg transition-colors shrink-0"
              aria-label="Open sidebar menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>

            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
              {pageTitle}
            </h1>
          </div>

          <Link
            to="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#131d31] hover:bg-[#dc2626] text-slate-200 hover:text-white border border-[#1e293b] hover:border-[#dc2626] transition-colors shrink-0"
          >
            <span>Visit Site</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 bg-[#060913]">
          <div key={location.pathname} className="max-w-7xl mx-auto w-full animate-step-in">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Sign Out Confirmation Modal */}
      {confirmLogoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => !loggingOut && setConfirmLogoutOpen(false)}
        >
          <div
            className={cn(ADMIN_MODAL_PANEL_CLASS, 'w-full max-w-[360px] p-6 text-center animate-step-in')}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 mx-auto rounded-md bg-[#181220] border border-[#3a1a24] text-[#f87171] flex items-center justify-center mb-4">
              <LogOut className="w-4 h-4" />
            </div>

            <h2 className="text-base font-bold text-white tracking-tight">
              Sign out?
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm mt-1.5 leading-relaxed">
              Are you sure you want to sign out of your admin session?
            </p>

            <div className="grid grid-cols-2 gap-3 mt-6">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setConfirmLogoutOpen(false)}
                className={cn(ADMIN_SECONDARY_BTN_CLASS, 'py-2 text-xs')}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleConfirmLogout}
                className={cn(ADMIN_PRIMARY_BTN_CLASS, 'py-2 text-xs')}
              >
                {loggingOut ? 'Signing out…' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
