import React, { useEffect, useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { fetchHostReviews, type HostReview } from '../lib/hostApi';
import { HostPage, Empty, Stat } from './ui';
import { useHostListings } from './useHost';

export const HostReviews: React.FC = () => {
  const listings = useHostListings();
  const ids = useMemo(() => listings.map((l) => String(l.dbId || l.id)), [listings]);
  const [reviews, setReviews] = useState<HostReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchHostReviews(ids).then((r) => alive && setReviews(r)).catch(() => alive && setReviews([])).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [ids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const nameOf = (id: string) => listings.find((l) => String(l.dbId || l.id) === id)?.name || 'Listing';

  return (
    <HostPage title="Reviews" subtitle="What students say about your properties.">
      <div className="grid grid-cols-2 gap-3 max-w-md">
        <Stat label="Average rating" value={reviews.length ? avg.toFixed(1) : '—'} icon={<Star size={18} />} />
        <Stat label="Total reviews" value={reviews.length} />
      </div>
      {loading ? <div className="sk-card h-32 animate-pulse" /> : reviews.length === 0 ? (
        <Empty icon={<Star size={44} strokeWidth={1.5} />} title="No reviews yet" text="Reviews from students who stayed with you will appear here." />
      ) : (
        <div className="flex flex-col gap-3">
          {reviews.map((r) => (
            <article key={r.id} className="sk-card p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-0.5 text-[var(--color-warning)]" aria-label={`${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} fill={n <= r.rating ? 'currentColor' : 'none'} />)}
                </span>
                <span className="text-[12px] text-[var(--color-text-secondary)]">{new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              <h3 className="text-[16px] font-semibold">{r.title}</h3>
              <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">{r.content}</p>
              <div className="flex items-center gap-2 text-[12px] text-[var(--color-text-secondary)]">
                <span>{nameOf(r.propertyId)}</span>{r.verified && <span className="sk-badge">Verified tenant</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </HostPage>
  );
};
