import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { validateSession } from '../../services/securityService';

export default function ProtectedRoute() {
  const { isAdmin, loading, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f19]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  // Check both React state and physical session expiry (15m inactivity & 8h max lifetime)
  if (!isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  const { isValid, reason } = validateSession();
  if (!isValid) {
    signOut(reason || 'expired');
    return <Navigate to="/admin/login" state={{ from: location, reason }} replace />;
  }

  return <Outlet />;
}
