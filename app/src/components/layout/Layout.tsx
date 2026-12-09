import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import ErrorBoundary from '../common/ErrorBoundary';
import CookieConsentBanner from '../common/CookieConsentBanner';

export default function Layout() {
  const location = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-white text-gray-900 overflow-x-clip">
      <Header />
      <main className="flex-1">
        <ErrorBoundary key={location.pathname}>
          <div key={location.pathname} className="animate-page-in">
            <Outlet />
          </div>
        </ErrorBoundary>
      </main>
      <Footer />
      <CookieConsentBanner />
    </div>
  );
}
