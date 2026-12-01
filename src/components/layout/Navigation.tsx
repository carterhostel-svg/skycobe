import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, Compass, Heart, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { attachLumenRefraction, type LumenHandle, type LumenOptions } from '../../lib/lumenGlass';
import { haptic } from '../../lib/haptics';
import { MORE_LINK_GROUPS } from '../../lib/moreLinks';

/** Routes that bring their own fixed bottom action bar — the dock steps aside. */
const HIDE_NAV_ON = [/^\/details/, /^\/property\//];

const LONG_PRESS_MS = 420;
const MOVE_TOLERANCE_PX = 10;

/** One refraction filter. Renders the SVG and keeps its displacement map sized to `targetRef`. */
function LumenFilter({
  id,
  targetRef,
  opts,
  active = true,
}: {
  id: string;
  targetRef: React.RefObject<HTMLElement | null>;
  opts?: LumenOptions;
  /** water ripples only move while this is true (the sheet only needs them while it is open) */
  active?: boolean;
}) {
  const handleRef = useRef<LumenHandle | null>(null);
  const filterRef = useRef<SVGFilterElement>(null);
  const mapRef = useRef<SVGFEImageElement>(null);
  const redRef = useRef<SVGFEDisplacementMapElement>(null);
  const greenRef = useRef<SVGFEDisplacementMapElement>(null);
  const blueRef = useRef<SVGFEDisplacementMapElement>(null);

  useEffect(() => {
    const target = targetRef.current;
    const filter = filterRef.current;
    const map = mapRef.current;
    const red = redRef.current;
    const green = greenRef.current;
    const blue = blueRef.current;
    if (!target || !filter || !map || !red || !green || !blue) return;
    const handle = attachLumenRefraction(target, { filter, map, red, green, blue }, { ...opts, active });
    handleRef.current = handle;
    return () => {
      handle();
      handleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetRef]);

  useEffect(() => {
    handleRef.current?.setActive(active);
  }, [active]);

  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <filter ref={filterRef} id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="240" height="64" colorInterpolationFilters="sRGB">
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
  );
}

// Same refraction strength as the dock (shift, colour split and dome are the defaults);
// only the rim width is pinned to the dock's, so a tall panel curves at its edges like the pill does.
const SHEET_OPTS: LumenOptions = { bezel: 32 };

export function Navigation() {
  const { savedProperties, bookings } = useAppContext();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const hidden = HIDE_NAV_ON.some((re) => re.test(pathname));

  const dockRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [settled, setSettled] = useState(false); // sheet has finished opening
  const timerRef = useRef(0);
  const startRef = useRef({ x: 0, y: 0 });
  const swallowClickRef = useRef(false);

  const cancelPress = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
    setPressing(false);
  }, []);

  const closeSheet = useCallback(() => {
    setOpen((was) => {
      if (was) haptic('light');
      return false;
    });
  }, []);

  // Long press on the dock opens the sheet.
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    setPressing(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0;
      setPressing(false);
      swallowClickRef.current = true; // the release after a long press must not also navigate
      haptic('heavy');
      setOpen(true);
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!timerRef.current) return;
    if (Math.hypot(e.clientX - startRef.current.x, e.clientY - startRef.current.y) > MOVE_TOLERANCE_PX) cancelPress();
  };

  const onPointerEnd = () => {
    cancelPress();
    // a click, if any, arrives right after pointerup: clear the flag once it has had its chance
    window.setTimeout(() => {
      swallowClickRef.current = false;
    }, 80);
  };

  const onClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (swallowClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      swallowClickRef.current = false;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      haptic('medium');
      setOpen(true);
    }
  };

  // Water only moves while it is seen being used: it waits until the sheet has finished opening
  // (so the opening animation gets the whole frame budget) and rests when it closes.
  useEffect(() => {
    if (!open) {
      setSettled(false);
      return;
    }
    const t = window.setTimeout(() => setSettled(true), 650);
    return () => window.clearTimeout(t);
  }, [open]);

  // Close on route change, Escape, and when the dock hides.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeSheet]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  if (hidden) return null;

  const navItems = [
    { path: '/', label: 'Home', icon: Home, end: true },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/saved', label: 'Saved', icon: Heart, count: savedProperties.length },
    { path: '/profile', label: 'Profile', icon: User, count: bookings.length },
  ];

  let linkIndex = 0;

  return (
    <>
      {/* Lumen refraction filters (must stay rendered, not display:none). Maps are generated in lib/lumenGlass.ts */}
      <LumenFilter id="lumen-refract" targetRef={dockRef} active={pressing || (open && settled)} />
      <LumenFilter id="lumen-refract-sheet" targetRef={sheetRef} opts={SHEET_OPTS} active={open && settled} />

      {/* Tap anywhere outside to close */}
      {open && <div className="fixed inset-0 z-40" onPointerDown={closeSheet} aria-hidden="true" />}

      <div className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
        {/* ── Long-press sheet: grows upward out of the dock ── */}
        <div
          ref={sheetRef}
          id="more-nav"
          role="dialog"
          aria-label="More navigation"
          aria-hidden={!open}
          data-open={open}
          className="nav-sheet glass-dock glass-sheet absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 w-[min(92vw,340px)]"
        >
          {MORE_LINK_GROUPS.map((group) => (
            <div key={group.title} className="mb-3 last:mb-0">
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{group.title}</p>
              <div className="grid grid-cols-2 gap-1">
                {group.items.map(({ icon: Icon, label, to }) => {
                  const i = linkIndex++;
                  return (
                    <button
                      key={to}
                      type="button"
                      tabIndex={open ? 0 : -1}
                      onClick={() => {
                        haptic('light');
                        setOpen(false);
                        navigate(to);
                      }}
                      style={{ ['--i' as string]: i }}
                      className="nav-sheet-item flex items-center gap-2.5 rounded-2xl px-2.5 py-2.5 text-left text-[13.5px] font-medium text-slate-100 hover:bg-white/10 active:bg-white/15 outline-none"
                    >
                      <Icon size={18} className="text-[var(--color-accent)] shrink-0" />
                      <span className="leading-tight">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* ── Lumen Glass Capsule Dock: tints, blurs and bends whatever passes behind it ── */}
        <nav
          ref={dockRef}
          aria-label="Main Navigation"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="more-nav"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
          onClickCapture={onClickCapture}
          onKeyDown={onKeyDown}
          onContextMenu={(e) => e.preventDefault()}
          className={`glass-dock flex items-center gap-3 sm:gap-4 px-3.5 py-2.5 rounded-full select-none touch-none [-webkit-touch-callout:none] transition-transform duration-300 ease-out ${
            pressing ? 'scale-[1.04]' : ''
          }`}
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
