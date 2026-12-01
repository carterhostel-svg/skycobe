import { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { fetchHostBookings, type HostBooking } from '../lib/hostApi';

/** The signed-in host's listings (from app context) */
export function useHostListings() {
  const { properties, user } = useAppContext();
  return useMemo(() => properties.filter((p) => p.manager_id && p.manager_id === user?.id), [properties, user?.id]);
}

/** Reservations for the host's listings. `unavailable` is true when the bookings table isn't set up yet. */
export function useHostBookings() {
  const listings = useHostListings();
  const ids = useMemo(() => listings.map((l) => String(l.dbId || l.id)), [listings]);
  const key = ids.join(',');
  const [bookings, setBookings] = useState<HostBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchHostBookings(ids)
      .then((b) => { if (alive) { setBookings(b); setUnavailable(false); } })
      .catch(() => { if (alive) setUnavailable(true); })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  return { bookings, loading, unavailable, refresh: () => setTick((t) => t + 1) };
}
