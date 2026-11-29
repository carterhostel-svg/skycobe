import React, { useCallback, useEffect, useRef, useState } from 'react';
import { glassPipeline, type GlassVariant } from '../lib/glassButtons';

export type { GlassVariant };

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Backdrop tint. If omitted it is inferred from the sk-btn* class names. */
  variant?: GlassVariant;
}

/** Existing class names already say what kind of button this is. */
function inferVariant(className: string): GlassVariant {
  if (/\bsk-btn-danger-soft\b/.test(className)) return 'danger';
  if (/\bsk-btn-(soft|outline)\b/.test(className)) return 'soft';
  if (/\bsk-iconbtn\b|\bsk-iconbtn-round\b/.test(className)) return 'white';
  if (/bg-\[#ccff00\]/.test(className)) return 'lime';
  return 'primary';
}

/**
 * A button drawn as liquid vapor glass: rim refraction with red/blue split, slow vapor drift,
 * looping water ripples. Falls back to the flat button underneath when WebGL is unavailable.
 */
export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  { variant, className = '', children, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, ...rest },
  forwardedRef,
) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const idRef = useRef(-1);
  const pressRef = useRef(0);
  const visibleRef = useRef(true);
  const [on, setOn] = useState(false);

  const resolved = variant ?? inferVariant(className);
  const variantRef = useRef(resolved);
  variantRef.current = resolved;

  const setRefs = useCallback(
    (node: HTMLButtonElement | null) => {
      btnRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) (forwardedRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
    },
    [forwardedRef],
  );

  useEffect(() => {
    const btn = btnRef.current;
    const canvas = canvasRef.current;
    if (!btn || !canvas) return;

    const id = glassPipeline.register({
      canvas,
      getElement: () => btnRef.current,
      getVariant: () => variantRef.current,
      getPress: () => pressRef.current,
      isVisible: () => visibleRef.current,
      onStatus: setOn,
    });
    idRef.current = id;
    if (id < 0) return;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => glassPipeline.invalidate(id)) : null;
    ro?.observe(btn);
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visibleRef.current = entries[0]?.isIntersecting ?? true;
              if (visibleRef.current) glassPipeline.invalidate(id);
            },
            { rootMargin: '80px' },
          )
        : null;
    io?.observe(btn);

    return () => {
      ro?.disconnect();
      io?.disconnect();
      glassPipeline.unregister(id);
    };
  }, []);

  useEffect(() => {
    if (idRef.current >= 0) glassPipeline.invalidate(idRef.current);
  }, [resolved]);

  const press = (v: number) => {
    pressRef.current = v;
    if (idRef.current >= 0) glassPipeline.invalidate(idRef.current);
  };

  return (
    <button
      {...rest}
      ref={setRefs}
      data-gl={on ? 'on' : 'off'}
      className={`${className} glass-btn glass-btn--${resolved}`}
      onPointerDown={(e) => { press(1); onPointerDown?.(e); }}
      onPointerUp={(e) => { press(0); onPointerUp?.(e); }}
      onPointerLeave={(e) => { press(0); onPointerLeave?.(e); }}
      onPointerCancel={(e) => { press(0); onPointerCancel?.(e); }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="glass-btn__canvas" />
      <span className="glass-btn__content">{children}</span>
    </button>
  );
});
