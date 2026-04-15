import React from 'react';
import { Navigate, Outlet } from 'react-router';
import { useSystemConfig } from '@/app/hooks/useSystemConfig';

interface FeatureGatedRouteProps {
  feature: 'enable_chat' | 'enable_analytics' | 'enable_advanced_rules';
}

export function FeatureGatedRoute({ feature }: FeatureGatedRouteProps) {
  const config = useSystemConfig();

  if (config.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050c1e] text-white">
        Loading Config...
      </div>
    );
  }

  if (!config[feature]) {
    // If feature is disabled, redirect to dashboard or unauthorized
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
