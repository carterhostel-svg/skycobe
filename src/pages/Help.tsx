import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Search } from 'lucide-react';
import { StaticPage } from '../components/layout/StaticPage';
import { GlassButton } from '../components/GlassButton';
import { FAQS } from '../lib/faqs';

export const Help: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const t = query.trim().toLowerCase();
    return t ? FAQS.filter((f) => (f.q + f.a).toLowerCase().includes(t)) : FAQS;
  }, [query]);

  return (
    <StaticPage title="Help center" intro="Quick answers to common questions.">
      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
        <input
          className="sk-input pl-11"
          placeholder="Search help"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search help"
        />
      </div>

      <div className="sk-list">
        {results.length === 0 && (
          <p className="px-4 py-6 text-center text-[15px] text-[var(--color-text-secondary)]">No answers found. Try different words or contact support.</p>
        )}
        {results.map((f) => (
          <details key={f.q} className="group px-4 py-3.5">
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-[16px] font-semibold">
              {f.q}
              <ChevronDown size={18} className="shrink-0 text-[var(--color-text-secondary)] transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">{f.a}</p>
          </details>
        ))}
      </div>

      <div className="sk-card p-5 flex flex-col items-center text-center gap-3">
        <h2 className="sk-section-title">Still need help?</h2>
        <p className="text-[14px] text-[var(--color-text-secondary)]">Our support team can help with bookings, payments and account issues.</p>
        <GlassButton type="button" onClick={() => navigate('/support')} className="sk-btn">Contact support</GlassButton>
      </div>
    </StaticPage>
  );
};
