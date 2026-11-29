import React, { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Heart, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { attachLumenRefraction } from '../../lib/lumenGlass';

/** Routes that bring their own fixed bottom action bar — the dock steps aside. */
const HIDE_NAV_ON = [/^\/details/, /^\/property\//];

export function Navigation() {
  const { savedProperties, bookings } = useAppContext();
  const { pathname } = useLocation();
  const hidden = HIDE_NAV_ON.some((re) => re.test(pathname));

  const dockRef = useRef<HTMLElement>(null);
  const filterRef = useRef<SVGFilterElement>(null);
  const mapRef = useRef<SVGFEImageElement>(null);
  const redRef = useRef<SVGFEDisplacementMapElement>(null);
  const greenRef = useRef<SVGFEDisplacementMapElement>(null);
  const blueRef = useRef<SVGFEDisplacementMapElement>(null);

  useEffect(() => {
    const dock = dockRef.current;
    const filter = filterRef.current;
    const map = mapRef.current;
    const red = redRef.current;
    const green = greenRef.current;
    const blue = blueRef.current;
    if (hidden || !dock || !filter || !map || !red || !green || !blue) return;
    return attachLumenRefraction(dock, { filter, map, red, green, blue });
  }, [hidden]);

  if (hidden) return null;

  const navItems = [
    { path: '/', label: 'Home', icon: Home, end: true },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/saved', label: 'Saved', icon: Heart, count: savedProperties.length },
    { path: '/profile', label: 'Profile', icon: User, count: bookings.length },
  ];

  return (
    <>
      {/* Lumen refraction filter: must stay rendered (not display:none). Map is generated in lib/lumenGlass.ts */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <filter
          ref={filterRef}
          id="lumen-refract"
          filterUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="240"
          height="64"
          colorInterpolationFilters="sRGB"
        >
          <feImage ref={mapRef} x="0" y="0" width="240" height="64" preserveAspectRatio="none" result="map" />

          <feDisplacementMap ref={redRef} in="SourceGraphic" in2="map" scale="30" xChannelSelector="R" yChannelSelector="G" result="dr" />
          <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />

          <feDisplacementMap ref={greenRef} in="SourceGraphic" in2="map" scale="28" xChannelSelector="R" yChannelSelector="G" result="dg" />
          <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />

          <feDisplacementMap ref={blueRef} in="SourceGraphic" in2="map" scale="26" xChannelSelector="R" yChannelSelector="G" result="db" />
          <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />

          <feBlend in="r" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b" mode="screen" />
        </filter>
      </svg>

      <div className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
        {/* ── Lumen Glass Capsule Dock: tints, blurs and bends whatever passes behind it ── */}
        <nav
          ref={dockRef}
          aria-label="Main Navigation"
          className="glass-dock flex items-center gap-3 sm:gap-4 px-3.5 py-2.5 rounded-full"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.path + item.label}
              to={item.path}
              end={item.end}
              aria-label={item.label}
              className={({ isActive }) =>
                `relative transition-all duration-300 flex items-center justify-center cursor-pointer ${
                  isActive
                    ? 'w-11 h-11 rounded-full bg-[var(--color-accent)] text-[var(--color-on-accent)] shadow-md scale-105'
                    : 'w-10 h-10 rounded-full text-slate-300 hover:text-white hover:bg-white/10'
                }`
              }
            >
              {({ isActive }) => (
                <div className="relative flex items-center justify-center">
                  <item.icon
                    size={isActive ? 20 : 19}
                    strokeWidth={isActive ? 2.5 : 2}
                    className={isActive ? 'text-[var(--color-on-accent)]' : 'text-slate-300 group-hover:text-white'}
                  />

                  {Boolean(!isActive && item.count && item.count > 0) && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 flex items-center justify-center text-[10px] font-semibold tabular-nums rounded-full bg-[var(--color-accent)] text-[var(--color-on-accent)] shadow-sm">
                      {item.count}
                    </span>
                  )}
                </div>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
}
