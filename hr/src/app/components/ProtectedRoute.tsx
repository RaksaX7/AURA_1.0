import React from 'react';
import { Navigate, Outlet } from 'react-router';
import { useAuth } from '@/app/context/AuthContext';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

/**
 * Strict RBAC route guard.
 *
 * 1. If not logged in -> redirect to /login
 * 2. If blocked by role -> redirect to /unauthorized
 * 3. Else -> render <Outlet />
 */
export function ProtectedRoute({ allowedRoles = [] }: ProtectedRouteProps) {
  const { user, token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        Loading...
      </div>
    );
  }

  // Not logged in
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Block if an allowedRoles list exists and the user's role is not in it
  // Ex: user.role is 'HR', but allowing only ['ADMIN'] -> strict deny
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role.toUpperCase())) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
