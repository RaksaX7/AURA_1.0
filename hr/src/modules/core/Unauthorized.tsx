import React from 'react';
import { Navigate } from 'react-router';
import { ShieldAlert } from 'lucide-react';

export function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900 text-slate-200">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-500/10">
          <ShieldAlert className="w-10 h-10 text-red-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-slate-400">
            You do not have permission to view this page. Your role does not grant access to this dashboard.
          </p>
        </div>
        <button
          onClick={() => window.location.href = '/'}
          className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700 mt-4"
        >
          Return to Dashboard
        </button>
      </div>
    </div>
  );
}
