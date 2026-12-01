import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BedDouble, Building2, CalendarCheck, Plus, Wallet } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { GlassButton } from '../components/GlassButton';
import { hostFromPrice } from '../lib/hostApi';
import { HostPage, Stat, Empty, money } from './ui';
import { useHostBookings, useHostListings } from './useHost';

export const HostOverview: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useAppContext();
  const listings = useHostListings();
  const { bookings, unavailable } = useHostBookings();

  const rooms = listings.flatMap((l) => (l.rooms as any[]) || []);
  const beds = rooms.reduce((n, r) => n + Number(r.quantity) * Number(r.capacity), 0);
  const potential = rooms.reduce((n, r) => n + Number(r.quantity) * Number(r.capacity) * Number(r.host_price ?? r.price), 0);
  const confirmed = bookings.filter((b) => b.status === 'Confirmed');
  const recent = bookings.filter((b) => b.status !== 'Payment Failed');
  const name = profile?.first_name || profile?.full_name?.split(' ')[0];

  return (
    <HostPage
      title={name ? `Welcome back, ${name}` : 'Welcome back'}
      subtitle="Here's how your properties are doing."
      action={<GlassButton className="sk-btn sk-btn-sm" onClick={() => navigate('/host/listings/new')}><Plus size={16} /> New listing</GlassButton>}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Listings" value={listings.length} icon={<Building2 size={18} />} />
        <Stat label="Total beds" value={beds} hint={`${rooms.reduce((n, r) => n + Number(r.quantity), 0)} rooms`} icon={<BedDouble size={18} />} />
        <Stat label="Reservations" value={unavailable ? '—' : confirmed.length} hint={unavailable ? 'Not available yet' : 'Paid and confirmed'} icon={<CalendarCheck size={18} />} />
        <Stat label="Full-occupancy value" value={money(potential)} hint="All beds booked" icon={<Wallet size={18} />} />
      </div>

      {listings.length === 0 ? (
        <Empty
          icon={<Building2 size={44} strokeWidth={1.5} />}
          title="Add your first property"
          text="List a hostel with its rooms, prices and photos, and students can start reserving."
          action={<GlassButton className="sk-btn" onClick={() => navigate('/host/listings/new')}>Create listing</GlassButton>}
        />
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="sk-section-title">Latest reservations</h2>
              <button type="button" onClick={() => navigate('/host/reservations')} className="text-[14px] font-semibold text-[var(--color-accent-ink)] cursor-pointer">View all</button>
            </div>
            <div className="sk-list">
              {recent.length === 0 && <p className="px-5 py-8 text-center text-[14px] text-[var(--color-text-secondary)]">{unavailable ? 'Reservations are not available yet.' : 'No reservations yet.'}</p>}
              {recent.slice(0, 4).map((b) => (
                <button key={b.id} type="button" onClick={() => navigate('/host/reservations')} className="sk-row">
                  <div className="flex-1 min-w-0 text-left">
                    <span className="block font-semibold truncate">{b.studentName}</span>
                    <span className="block text-[13px] text-[var(--color-text-secondary)] truncate">{b.roomType} · {b.bookingRef}</span>
                  </div>
                  <span className="shrink-0 text-[12px] font-semibold text-[var(--color-text-secondary)]">{b.status}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="sk-section-title">Your listings</h2>
              <button type="button" onClick={() => navigate('/host/listings')} className="text-[14px] font-semibold text-[var(--color-accent-ink)] cursor-pointer">Manage</button>
            </div>
            <div className="sk-list">
              {listings.slice(0, 4).map((l) => (
                <button key={l.id} type="button" onClick={() => navigate(`/host/listings/${l.id}/edit`)} className="sk-row">
                  <img src={l.img} alt="" className="w-12 h-12 rounded-[var(--radius-input)] object-cover bg-[var(--color-surface-2)] shrink-0" />
                  <div className="flex-1 min-w-0 text-left">
                    <span className="block font-semibold truncate">{l.name}</span>
                    <span className="block text-[13px] text-[var(--color-text-secondary)] truncate">From {money(hostFromPrice(l))}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </HostPage>
  );
};
