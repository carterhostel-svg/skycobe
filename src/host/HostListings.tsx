import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Eye, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { GlassButton } from '../components/GlassButton';
import { deleteListing, hostFromPrice } from '../lib/hostApi';
import { HostPage, Empty, money } from './ui';
import { useHostListings } from './useHost';

export const HostListings: React.FC = () => {
  const navigate = useNavigate();
  const { removeCustomProperty, showToast } = useAppContext();
  const listings = useHostListings();
  const [confirmId, setConfirmId] = useState<string | number | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async (id: string | number) => {
    const p = listings.find((l) => l.id === id);
    if (!p) return;
    setBusy(true);
    try {
      await deleteListing(p);
      removeCustomProperty(id);
      showToast('Listing deleted');
    } catch (e: any) {
      showToast('Could not delete: ' + (e?.message || 'unknown error'));
    } finally {
      setBusy(false);
      setConfirmId(null);
    }
  };

  return (
    <HostPage
      title="Listings"
      subtitle={`${listings.length} ${listings.length === 1 ? 'property' : 'properties'}`}
      action={<GlassButton className="sk-btn sk-btn-sm" onClick={() => navigate('/host/listings/new')}><Plus size={16} /> New listing</GlassButton>}
    >
      {listings.length === 0 ? (
        <Empty icon={<Building2 size={44} strokeWidth={1.5} />} title="No listings yet" text="Create your first listing to start receiving reservations."
          action={<GlassButton className="sk-btn" onClick={() => navigate('/host/listings/new')}>Create listing</GlassButton>} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {listings.map((l) => {
            const rooms = (l.rooms as any[]) || [];
            const beds = rooms.reduce((n, r) => n + Number(r.quantity) * Number(r.capacity), 0);
            return (
              <article key={l.id} className="sk-card overflow-hidden flex flex-col">
                <div className="relative h-44 bg-[var(--color-surface-2)]">
                  <img src={l.img} alt="" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-3 left-5 right-5 text-white">
                    <h3 className="text-[18px] font-bold truncate">{l.name}</h3>
                    <p className="flex items-center gap-1 text-[13px] text-white/85"><MapPin size={13} /><span className="truncate">{l.loc}</span></p>
                  </div>
                </div>
                <div className="grid grid-cols-3 text-center py-3.5 px-2">
                  {[['Room types', rooms.length], ['Beds', beds], ['From', money(hostFromPrice(l))]].map(([k, v]) => (
                    <div key={k as string} className="min-w-0 px-1">
                      <div className="text-[16px] font-bold tabular-nums truncate">{v}</div>
                      <div className="text-[12px] text-[var(--color-text-secondary)]">{k}</div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 p-4 pt-1">
                  {confirmId === l.id ? (
                    <>
                      <p className="flex-1 text-[14px] text-[var(--color-text-secondary)]">Delete this listing?</p>
                      <GlassButton className="sk-btn sk-btn-sm sk-btn-soft" onClick={() => setConfirmId(null)}>Keep</GlassButton>
                      <GlassButton className="sk-btn sk-btn-sm sk-btn-danger-soft" disabled={busy} onClick={() => remove(l.id)}>{busy ? 'Deleting…' : 'Delete'}</GlassButton>
                    </>
                  ) : (
                    <>
                      <button type="button" className="sk-iconbtn text-[var(--color-error)]" aria-label={`Delete ${l.name}`} onClick={() => setConfirmId(l.id)}><Trash2 size={18} /></button>
                      <button type="button" className="sk-iconbtn" aria-label={`Preview ${l.name}`} onClick={() => navigate(`/property/${l.id}`)}><Eye size={18} /></button>
                      <GlassButton className="sk-btn sk-btn-sm flex-1" onClick={() => navigate(`/host/listings/${l.id}/edit`)}><Pencil size={15} /> Edit listing</GlassButton>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </HostPage>
  );
};
