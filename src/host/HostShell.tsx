import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Building2, CalendarCheck, LayoutDashboard, Star, UserCircle, ArrowLeft } from 'lucide-react';

const NAV = [
  { to: '/host', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/host/listings', label: 'Listings', icon: Building2 },
  { to: '/host/reservations', label: 'Reservations', icon: CalendarCheck },
  { to: '/host/reviews', label: 'Reviews', icon: Star },
  { to: '/host/account', label: 'Account', icon: UserCircle },
];

export const HostShell: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh w-full bg-[var(--color-bg)] text-[var(--color-text-primary)] lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col sticky top-0 h-dvh p-5 gap-6 bg-[var(--color-surface)]">
        <div className="flex items-center gap-3 px-2 pt-1">
          <span className="w-10 h-10 rounded-full bg-[var(--color-button)] text-[var(--color-button-text)] flex items-center justify-center font-bold">S</span>
          <div className="leading-tight">
            <span className="block text-[17px] font-bold">Skycobe</span>
            <span className="block text-[12px] text-[var(--color-text-secondary)]">Host portal</span>
          </div>
        </div>
        <nav className="flex flex-col gap-1" aria-label="Host navigation">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 h-12 px-4 rounded-full text-[15px] font-semibold transition-colors ${
                  isActive ? 'bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)]'
                }`}
            >
              <Icon size={19} /> {label}
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={() => navigate('/')} className="mt-auto flex items-center gap-2 h-11 px-4 rounded-full text-[14px] font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] cursor-pointer">
          <ArrowLeft size={16} /> Student view
        </button>
      </aside>

      <main className="min-w-0"><Outlet /></main>

      {/* Mobile tab bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--color-surface)]/92 backdrop-blur-md shadow-[0_-6px_24px_rgba(17,19,21,0.08)] pb-[env(safe-area-inset-bottom)]" aria-label="Host navigation">
        <div className="grid grid-cols-5 px-2 py-1.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-1.5 rounded-2xl text-[11px] font-semibold ${isActive ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-text-secondary)]'}`}
            >
              <Icon size={21} /> {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
