import React, { useEffect, useRef, useState } from 'react';
import { glassPipeline, type GlassVariant } from '../lib/glassButtons';

/**
 * Turns its parent element into a pane of liquid vapor glass. The parent must be
 * `position: relative` (or fixed/absolute) and have a border-radius; put content above it with z-10.
 */
export const GlassPane: React.FC<{ variant: GlassVariant; className?: string }> = ({ variant, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const idRef = useRef(-1);
  const pressRef = useRef(0);
  const visibleRef = useRef(true);
  const variantRef = useRef(variant);
  variantRef.current = variant;
  const [on, setOn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    const id = glassPipeline.register({
      canvas,
      getElement: () => canvas.parentElement,
      getVariant: () => variantRef.current,
      getPress: () => pressRef.current,
      isVisible: () => visibleRef.current,
      onStatus: setOn,
    });
    idRef.current = id;
    if (id < 0) return;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => glassPipeline.invalidate(id)) : null;
    ro?.observe(host);
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            visibleRef.current = entries[0]?.isIntersecting ?? true;
            if (visibleRef.current) glassPipeline.invalidate(id);
          })
        : null;
    io?.observe(host);

    const down = () => { pressRef.current = 1; glassPipeline.invalidate(id); };
    const up = () => { pressRef.current = 0; glassPipeline.invalidate(id); };
    host.addEventListener('pointerdown', down);
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) host.addEventListener(t, up);

    return () => {
      ro?.disconnect(); io?.disconnect();
      host.removeEventListener('pointerdown', down);
      for (const t of ['pointerup', 'pointerleave', 'pointercancel']) host.removeEventListener(t, up);
      glassPipeline.unregister(id);
    };
  }, []);

  useEffect(() => {
    if (idRef.current >= 0) glassPipeline.invalidate(idRef.current);
  }, [variant]);

  return <canvas ref={canvasRef} aria-hidden="true" data-gl={on ? 'on' : 'off'} className={`glass-pane ${className}`} />;
};
