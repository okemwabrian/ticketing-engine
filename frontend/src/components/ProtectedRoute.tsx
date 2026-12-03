import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/api';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: UserRole;
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm text-slate-600 shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#1041F0]" strokeWidth={1.75} />
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <span className="inline-block rounded-md border border-rose-200 bg-[#FFF1F2] px-2.5 py-1 font-mono text-xs font-semibold text-[#E11D48]">
          403 FORBIDDEN
        </span>
        <h2 className="mt-4 text-xl font-bold text-[#0F172A]">Organizer Access Required</h2>
        <p className="mt-2 text-sm text-[#475569]">
          Your account role is <span className="font-mono font-semibold text-[#0F172A]">{user?.role}</span>. Sign in
          with an <span className="font-mono font-semibold text-[#1041F0]">ORGANIZER</span> account to manage events,
          venues, seats, and customer analytics.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
