import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Search } from 'lucide-react';
import { StaticPage } from '../components/layout/StaticPage';

const FAQS = [
  { q: 'How do I book a room?', a: 'Open a hostel, choose a room type and tap Reserve. Fill in your details and confirm. Your booking then appears under My Bookings with a room voucher.' },
  { q: 'Are the hostels verified?', a: 'Listings are reviewed before they appear. Look for the verified badge on a hostel page.' },
  { q: 'Can I cancel a reservation?', a: 'Yes. Open My Bookings and cancel the reservation. Refund terms depend on the property, so check them before you pay.' },
  { q: 'How do price alerts work?', a: 'Turn on a price alert for a saved hostel and we will notify you when its price changes.' },
  { q: 'How do I see hostels near my campus?', a: 'Use the Explore map. Pick your campus, and the walking rings show 500 m and 1 km from campus.' },
  { q: 'I am a hostel owner. How do I list my property?', a: 'Create an owner account, then open the Manager Dashboard to add your property, rooms and photos.' },
  { q: 'How do I change my profile or password?', a: 'Go to Profile, then Edit profile. For password help, use the Support page.' },
];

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
        <button type="button" onClick={() => navigate('/support')} className="sk-btn">Contact support</button>
      </div>
    </StaticPage>
  );
};
