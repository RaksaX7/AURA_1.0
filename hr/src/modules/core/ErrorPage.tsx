import React from 'react';
import { useRouteError, useNavigate, isRouteErrorResponse } from 'react-router';
import { AlertTriangle, Home, RotateCcw, ChevronLeft } from 'lucide-react';

export const ErrorPage: React.FC = () => {
  const error = useRouteError();
  const navigate = useNavigate();
  
  let errorMessage = "An unexpected error occurred.";
  let errorStatus = 500;
  let errorTitle = "Application Error";

  if (isRouteErrorResponse(error)) {
    errorMessage = error.data?.message || error.statusText;
    errorStatus = error.status;
    if (errorStatus === 404) errorTitle = "Page Not Found";
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  return (
    <div className="min-h-screen bg-[#0B1120] flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full">
        {/* Glow Effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-500/10 blur-[120px] rounded-full -z-10" />
        
        <div className="bg-[#0F172A]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl text-center relative overflow-hidden">
          {/* Top accent line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50 transition-opacity" />

          {/* Icon */}
          <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 relative group">
             <div className="absolute inset-0 bg-red-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
             <AlertTriangle className="w-10 h-10 text-red-500 relative z-10" />
          </div>

          <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight">
             {errorStatus}
          </h1>
          <h2 className="text-xl font-bold text-slate-200 mb-4">
             {errorTitle}
          </h2>
          <p className="text-slate-400 mb-8 leading-relaxed text-sm">
             {errorMessage}
             <br />
             <span className="text-[10px] mt-2 block opacity-50 font-mono">
               Ref: {Math.random().toString(36).substring(7).toUpperCase()}
             </span>
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white text-sm font-semibold transition-all active:scale-95"
            >
              <ChevronLeft className="w-4 h-4" />
              Go Back
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-cyan-500 hover:bg-cyan-400 rounded-xl text-white text-sm font-semibold transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              Reload
            </button>
          </div>

          <button
            onClick={() => navigate('/')}
            className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-3 bg-transparent hover:bg-white/5 rounded-xl text-slate-400 hover:text-white text-sm font-medium transition-all"
          >
            <Home className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>

        {/* Support footer */}
        <p className="text-center mt-8 text-slate-500 text-[12px]">
          If this problem persists, please contact <span className="text-cyan-500/80 underline cursor-pointer">System Support</span>
        </p>
      </div>
    </div>
  );
};
