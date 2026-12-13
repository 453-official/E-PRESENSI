import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingState } from './ui';
import type { Role } from '../lib/types';
import { hasAdminAccess, homeFor } from '../lib/access';

export function ProtectedRoute({ roles, staffAccess = false }: { roles?: Role[]; staffAccess?: boolean }) {
  const { profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Memeriksa sesi…" />;
  if (!profile) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && !roles.includes(profile.role)) {
    return <Navigate to={homeFor(profile)} replace />;
  }
  // Staf kategori non-guru boleh masuk area admin; guru murni tetap di area guru.
  if (staffAccess && profile.role !== 'administrator' && !hasAdminAccess(profile)) {
    return <Navigate to="/teacher" replace />;
  }
  return <Outlet />;
}
