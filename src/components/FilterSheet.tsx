import React, { useEffect } from 'react';
import { Snowflake, X, Zap } from 'lucide-react';
import { GlassButton } from './GlassButton';

export type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'walk-time';

export interface FilterState {
  category: string;
  maxBudget: number;
  maxWalkingMin: number;
  requireGenerator: boolean;
  requireAc: boolean;
  sortBy: SortKey;
}

export const DEFAULT_FILTERS: FilterState = {
  category: 'all', maxBudget: 9000, maxWalkingMin: 15, requireGenerator: false, requireAc: false, sortBy: 'recommended',
};

export const countActiveFilters = (f: FilterState) =>
  [f.category !== 'all', f.maxBudget !== DEFAULT_FILTERS.maxBudget, f.maxWalkingMin !== DEFAULT_FILTERS.maxWalkingMin,
   f.requireGenerator, f.requireAc, f.sortBy !== 'recommended'].filter(Boolean).length;

const SORTS: { id: SortKey; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'walk-time', label: 'Closest to campus' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  filters: FilterState;
  onChange: (next: FilterState) => void;
  categories: { id: string; label: string }[];
  resultCount: number;
}

const Group: React.FC<{ title: string; right?: React.ReactNode; children: React.ReactNode }> = ({ title, right, children }) => (
  <section className="flex flex-col gap-3">
    <div className="flex items-baseline justify-between">
      <h3 className="text-[16px] font-semibold">{title}</h3>
      {right}
    </div>
    {children}
  </section>
);

export const FilterSheet: React.FC<Props> = ({ open, onClose, filters, onChange, categories, resultCount }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;
  const set = <K extends keyof FilterState>(k: K, v: FilterState[K]) => onChange({ ...filters, [k]: v });
  const active = countActiveFilters(filters);

  return (
    <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]" onClick={onClose} role="dialog" aria-modal="true" aria-label="Filters">
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col bg-[var(--color-modal-bg)] rounded-t-[var(--radius-xl)] sm:rounded-[var(--radius-xl)] shadow-[var(--shadow-float-val)] overflow-hidden animate-fadeIn" onClick={(e) => e.stopPropagation()}>
        <div className="grid grid-cols-[48px_1fr_48px] items-center px-3 py-2 shrink-0">
          <span />
          <h2 className="text-[18px] font-semibold text-center">Filters</h2>
          <button type="button" onClick={onClose} aria-label="Close filters" className="sk-iconbtn justify-self-end"><X size={22} /></button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 pb-5 flex flex-col gap-7">
          <Group title="Campus">
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button key={c.id} type="button" className="sk-chip" data-active={filters.category === c.id} aria-pressed={filters.category === c.id} onClick={() => set('category', c.id)}>{c.label}</button>
              ))}
            </div>
          </Group>

          <Group title="Sort by">
            <div className="flex flex-wrap gap-2">
              {SORTS.map((s) => (
                <button key={s.id} type="button" className="sk-chip" data-active={filters.sortBy === s.id} aria-pressed={filters.sortBy === s.id} onClick={() => set('sortBy', s.id)}>{s.label}</button>
              ))}
            </div>
          </Group>

          <Group title="Max budget" right={<span className="text-[15px] font-bold text-[var(--color-accent-ink)] tabular-nums">GH₵ {filters.maxBudget.toLocaleString()}</span>}>
            <input type="range" min="2000" max="12000" step="500" value={filters.maxBudget} aria-label="Max budget" className="sk-range"
              onChange={(e) => set('maxBudget', Number(e.target.value))}
              style={{ '--fill': `${((filters.maxBudget - 2000) / 10000) * 100}%` } as React.CSSProperties} />
          </Group>

          <Group title="Max walk to campus" right={<span className="text-[15px] font-bold text-[var(--color-accent-ink)] tabular-nums">{filters.maxWalkingMin} mins</span>}>
            <input type="range" min="3" max="20" step="1" value={filters.maxWalkingMin} aria-label="Max walking time" className="sk-range"
              onChange={(e) => set('maxWalkingMin', Number(e.target.value))}
              style={{ '--fill': `${((filters.maxWalkingMin - 3) / 17) * 100}%` } as React.CSSProperties} />
          </Group>

          <Group title="Must have">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="sk-chip" aria-pressed={filters.requireGenerator} data-active={filters.requireGenerator} onClick={() => set('requireGenerator', !filters.requireGenerator)}><Zap size={15} /> Standby generator</button>
              <button type="button" className="sk-chip" aria-pressed={filters.requireAc} data-active={filters.requireAc} onClick={() => set('requireAc', !filters.requireAc)}><Snowflake size={15} /> Air conditioned</button>
            </div>
          </Group>
        </div>

        <div className="shrink-0 flex items-center gap-3 p-4 sm:px-6 border-t border-[var(--color-surface-2)] bg-[var(--color-modal-bg)]">
          <GlassButton className="sk-btn sk-btn-sm sk-btn-soft" disabled={active === 0} onClick={() => onChange({ ...DEFAULT_FILTERS })}>Reset</GlassButton>
          <GlassButton className="sk-btn flex-1" onClick={onClose}>{resultCount === 0 ? 'No hostels match' : `Show ${resultCount} hostel${resultCount === 1 ? '' : 's'}`}</GlassButton>
        </div>
      </div>
    </div>
  );
};
