import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Heart, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

/** Routes that bring their own fixed bottom action bar — the tab bar steps aside. */
const HIDE_NAV_ON = [/^\/details/, /^\/property\//];

export function Navigation() {
  const { savedProperties, bookings } = useAppContext();
  const { pathname } = useLocation();

  if (HIDE_NAV_ON.some((re) => re.test(pathname))) return null;

  const navItems = [
    { path: '/', label: 'Home', icon: Home, end: true },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/saved', label: 'Saved', icon: Heart, count: savedProperties.length },
    { path: '/profile', label: 'Profile', icon: User, count: bookings.length },
  ];

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 flex justify-center pointer-events-none">
      {/* Docked on phones; floats as a pill on larger screens */}
      <nav
        aria-label="Main Navigation"
        className="pointer-events-auto w-full md:w-auto md:mb-5 md:rounded-full bg-[var(--color-nav-bg)] backdrop-blur-xl border-t md:border border-[var(--color-border)] md:shadow-[var(--shadow-float-val)] px-2 md:px-3 pt-2 pb-safe"
      >
        <ul className="flex items-stretch justify-around md:gap-3 pb-1.5">
          {navItems.map((item) => (
            <li key={item.path + item.label} className="flex-1 md:flex-none">
              <NavLink
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `group flex flex-col items-center gap-1 md:px-5 py-1 text-[11px] leading-none select-none ${
                    isActive
                      ? 'text-[var(--color-accent-ink)] font-semibold'
                      : 'text-[var(--color-text-secondary)] font-medium hover:text-[var(--color-text-primary)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`relative flex items-center justify-center h-8 w-14 rounded-full transition-colors duration-200 ${
                        isActive ? 'bg-[var(--color-accent-muted)]' : 'group-hover:bg-[var(--color-surface-2)]'
                      }`}
                    >
                      <item.icon size={22} strokeWidth={isActive ? 2.3 : 1.9} />
                      {Boolean(item.count && item.count > 0) && (
                        <span className="absolute top-0 right-2.5 min-w-[16px] h-[16px] px-1 flex items-center justify-center text-[10px] font-bold tabular-nums rounded-full bg-[var(--color-accent)] text-[var(--color-on-accent)] ring-2 ring-[var(--color-nav-bg)]">
                          {item.count}
                        </span>
                      )}
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
