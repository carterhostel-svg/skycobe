import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { SHARED_PATHS, isHostAccount } from '../../lib/roleAccess';
import { Navigation } from './Navigation';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { user, profile } = useAppContext();
  const isFullViewportMap = pathname === '/explore';

  // Host accounts only use the host portal (plus shared help/legal pages)
  if (user && isHostAccount(user, profile) && !SHARED_PATHS.some((re) => re.test(pathname))) {
    return <Navigate to="/host" replace />;
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] flex flex-col font-sans selection:bg-[var(--color-accent)] selection:text-[var(--color-on-accent)] transition-colors duration-200">
      <div className="flex flex-1 w-full">
        <Navigation />
        <main
          className={
            isFullViewportMap
              ? 'flex-1 w-full h-dvh overflow-hidden'
              : 'flex-1 w-full pb-28'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
