import React from 'react';
import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

export const ProtectedRoute = ({ children, redirectLabel }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-16">
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-5 py-4 flex items-center gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
          <span>Checking verified session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          redirectLabel,
        }}
      />
    );
  }

  return children;
};
