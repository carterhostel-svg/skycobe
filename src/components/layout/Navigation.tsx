import React, { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Heart, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { GlassPane } from '../GlassPane';
import { attachRefraction } from '../../lib/glassRefraction';

/** Routes that bring their own fixed bottom action bar — the dock steps aside. */
const HIDE_NAV_ON = [/^\/details/, /^\/property\//];

export function Navigation() {
  const { savedProperties, bookings } = useAppContext();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement | null>(null);
  const hidden = HIDE_NAV_ON.some((re) => re.test(pathname));

  // The capsule bends whatever scrolls behind it (Chromium); other browsers keep plain frosted glass.
  useEffect(() => {
    if (hidden || !navRef.current) return;
    return attachRefraction(navRef.current, { depth: 22, bevel: 26, after: 'blur(1.5px) saturate(1.7) brightness(0.78)' });
  }, [hidden]);

  if (hidden) return null;

  const navItems = [
    { path: '/', label: 'Home', icon: Home, end: true },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/saved', label: 'Saved', icon: Heart, count: savedProperties.length },
    { path: '/profile', label: 'Profile', icon: User, count: bookings.length },
  ];

  return (
    <div className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
      {/* ── Liquid vapor glass capsule ── */}
      <nav
        ref={navRef}
        aria-label="Main Navigation"
        className="glass-nav relative flex items-center gap-3 sm:gap-4 px-3.5 py-2.5 rounded-full"
      >
        <GlassPane variant="clear" />

        {navItems.map((item) => (
          <NavLink
            key={item.path + item.label}
            to={item.path}
            end={item.end}
            aria-label={item.label}
            className={({ isActive }) =>
              `relative z-10 transition-all duration-300 flex items-center justify-center cursor-pointer rounded-full ${
                isActive ? 'w-11 h-11 scale-105 text-[#111315]' : 'w-10 h-10 text-white/90 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {/* every tab is its own lens; the current one is a lime glass bead */}
                <GlassPane variant={isActive ? 'bead' : 'clear'} />
                <span className="relative z-10 flex items-center justify-center">
                  <item.icon
                    size={isActive ? 20 : 19}
                    strokeWidth={isActive ? 2.5 : 2}
                    className={isActive ? '' : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]'}
                  />
                  {Boolean(!isActive && item.count && item.count > 0) && (
                    <span className="absolute -top-2 -right-2.5 min-w-[16px] h-[16px] px-1 flex items-center justify-center text-[10px] font-semibold tabular-nums rounded-full bg-[#ccff00] text-[#111315] shadow-sm">
                      {item.count}
                    </span>
                  )}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
