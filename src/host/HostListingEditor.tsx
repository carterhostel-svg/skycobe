import React, { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ImagePlus, MapPin, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { GlassButton } from '../components/GlassButton';
import {
  AMENITY_OPTIONS, PLATFORM_FEE_RATE, studentRent, emptyListing, listingFromProperty, newRoom, proximityLabel, saveListing, verifyGhanaPost,
  type ListingForm, type RoomForm,
} from '../lib/hostApi';
import { Field, money } from './ui';
import { useHostListings } from './useHost';

const STEPS = ['Basics', 'Location', 'Rooms', 'Details'] as const;

const PhotoPicker: React.FC<{ preview?: string; label: string; onPick: (f: File, url: string) => void; tall?: boolean }> = ({ preview, label, onPick, tall }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f, URL.createObjectURL(f)); e.target.value = ''; }} />
      <button type="button" onClick={() => ref.current?.click()}
        className={`relative w-full ${tall ? 'h-52' : 'h-32'} rounded-[var(--radius-input)] overflow-hidden bg-[var(--color-surface-2)] flex flex-col items-center justify-center gap-1.5 text-[var(--color-text-secondary)] cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors`}>
        {preview ? (
          <>
            <img src={preview} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <span className="absolute bottom-2 right-2 px-3 h-8 rounded-full bg-black/60 text-white text-[12px] font-semibold flex items-center">Change photo</span>
          </>
        ) : (
          <><ImagePlus size={26} /><span className="text-[14px] font-semibold">{label}</span><span className="text-[12px]">JPG, PNG or WEBP · up to 15 MB</span></>
        )}
      </button>
    </>
  );
};

export const HostListingEditor: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addCustomProperty, updateCustomProperty, showToast } = useAppContext();
  const listings = useHostListings();
  const existing = useMemo(() => (id ? listings.find((l) => String(l.id) === id) : undefined), [id, listings]);

  const [form, setForm] = useState<ListingForm>(() => (existing ? listingFromProperty(existing) : emptyListing()));
  const [step, setStep] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Direct link to /edit for a listing that isn't loaded / isn't yours
  if (id && !existing) {
    return (
      <div className="max-w-md mx-auto px-[var(--page-gutter)] pt-16 text-center flex flex-col gap-3 items-center">
        <h1 className="text-[22px] font-bold">Listing not found</h1>
        <p className="text-[15px] text-[var(--color-text-secondary)]">It may have been deleted, or it belongs to another account.</p>
        <GlassButton className="sk-btn" onClick={() => navigate('/host/listings')}>Back to listings</GlassButton>
      </div>
    );
  }

  const set = <K extends keyof ListingForm>(k: K, v: ListingForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setRoom = (rid: string, patch: Partial<RoomForm>) => set('rooms', form.rooms.map((r) => (r.id === rid ? { ...r, ...patch } : r)));

  const errors: Record<number, string | null> = {
    0: form.title.trim().length < 3 ? 'Give your property a name.' : !form.coverPreview ? 'Add a cover photo.' : null,
    1: !form.location.trim() ? 'Add a location or verify your GhanaPost code.' : null,
    2: form.rooms.length === 0 ? 'Add at least one room type.'
      : form.rooms.some((r) => !r.name.trim() || r.price <= 0 || r.quantity < 1 || r.capacity < 1) ? 'Each room needs a name, a price, a quantity and a capacity.' : null,
    3: null,
  };

  const verify = async () => {
    setVerifying(true); setGpsNote(null);
    try {
      const r = await verifyGhanaPost(form.ghanaPostGPS);
      setForm((f) => ({
        ...f, ghanaPostGPS: r.ghanaPostGPS, lat: r.lat ?? f.lat, lng: r.lng ?? f.lng,
        resolvedAddress: r.resolvedAddress, nearestCampus: r.nearestCampus ?? f.nearestCampus,
        location: f.location.trim() ? f.location : proximityLabel(r.nearestCampus) || r.resolvedAddress,
      }));
      if (r.approximate) setGpsNote('Exact address not found. We matched the area from your code prefix.');
    } catch (e: any) {
      setGpsNote(e.message);
    } finally { setVerifying(false); }
  };

  const next = () => {
    if (errors[step]) return showToast(errors[step]!);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const publish = async () => {
    const bad = [0, 1, 2].find((i) => errors[i]);
    if (bad !== undefined) { setStep(bad); return showToast(errors[bad]!); }
    setSaving(true);
    try {
      const saved = await saveListing(form, existing);
      if (existing) updateCustomProperty(existing.id, saved); else addCustomProperty(saved);
      showToast(existing ? 'Listing updated' : 'Listing published');
      navigate('/host/listings');
    } catch (e: any) {
      showToast(e?.message?.includes('Failed to fetch') ? 'Network error. Please check your connection.' : 'Could not save: ' + (e?.message || 'unknown error'));
    } finally { setSaving(false); }
  };

  const last = step === STEPS.length - 1;
  const input = 'sk-input';

  return (
    <div className="w-full max-w-2xl mx-auto px-[var(--page-gutter)] pt-5 pb-40 flex flex-col gap-6 animate-fadeIn">
      <header className="flex items-center gap-3">
        <button type="button" className="sk-iconbtn" aria-label="Back" onClick={() => (step === 0 ? navigate('/host/listings') : setStep(step - 1))}><ArrowLeft size={22} /></button>
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight truncate">{existing ? 'Edit listing' : 'New listing'}</h1>
          <p className="text-[13px] text-[var(--color-text-secondary)]">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
        </div>
      </header>

      <div className="grid grid-cols-4 gap-2" aria-hidden="true">
        {STEPS.map((s, i) => <div key={s} className={`h-1.5 rounded-full transition-colors ${i <= step ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-surface-hover)]'}`} />)}
      </div>

      {step === 0 && (
        <section className="sk-card p-5 sm:p-6 flex flex-col gap-5">
          <Field label="Property name"><input className={input} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. The Haven Hostel" /></Field>
          <Field label="Description" hint="Tell students what makes your place a good home.">
            <textarea className="sk-input min-h-32 py-3" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Nearby landmarks, atmosphere, who it's best for…" />
          </Field>
          <div className="flex flex-col gap-1.5"><span className="text-[14px] font-semibold">Cover photo</span>
            <PhotoPicker tall label="Add a cover photo" preview={form.coverPreview} onPick={(f, url) => setForm((p) => ({ ...p, coverFile: f, coverPreview: url }))} />
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="sk-card p-5 sm:p-6 flex flex-col gap-5">
          <Field label="GhanaPost GPS code" hint="We use it to pin your property and find the nearest campus.">
            <div className="flex gap-2">
              <input className={input} value={form.ghanaPostGPS} onChange={(e) => set('ghanaPostGPS', e.target.value)} placeholder="GA-123-4567" autoCapitalize="characters" />
              <GlassButton className="sk-btn sk-btn-sm shrink-0 !h-12" disabled={verifying || form.ghanaPostGPS.trim().length < 6} onClick={verify}>{verifying ? 'Checking…' : 'Verify'}</GlassButton>
            </div>
          </Field>
          {gpsNote && <p className="text-[14px] text-[var(--color-warning)]">{gpsNote}</p>}
          {form.resolvedAddress && (
            <div className="rounded-[var(--radius-input)] bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] p-4 flex gap-3">
              <ShieldCheck size={20} className="shrink-0 mt-0.5" />
              <div className="text-[14px] min-w-0"><div className="font-semibold">Address found</div><div className="opacity-90">{form.resolvedAddress}</div>
                {form.nearestCampus && <div className="mt-1 font-medium">{proximityLabel(form.nearestCampus)}</div>}</div>
            </div>
          )}
          <Field label="How students will see the location" hint="Shown on your listing, e.g. “5 min walk to UG Legon main gate”.">
            <div className="relative"><MapPin size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <input className={`${input} pl-11`} value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Near campus, area, landmark" /></div>
          </Field>
        </section>
      )}

      {step === 2 && (
        <section className="flex flex-col gap-4">
          <div className="rounded-[var(--radius-card)] bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] p-4 text-[14px] leading-relaxed">
            <strong>How pricing works.</strong> Castige adds a {Math.round(PLATFORM_FEE_RATE * 100)}% service fee on top of the price you set. Students see one combined price, and you receive your full listed price.
          </div>
          {form.rooms.map((r, i) => (
            <div key={r.id} className="sk-card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between"><h2 className="sk-section-title">Room type {i + 1}</h2>
                {form.rooms.length > 1 && <button type="button" className="sk-iconbtn text-[var(--color-error)]" aria-label="Remove room type" onClick={() => set('rooms', form.rooms.filter((x) => x.id !== r.id))}><Trash2 size={18} /></button>}</div>
              <Field label="Name"><input className={input} value={r.name} onChange={(e) => setRoom(r.id, { name: e.target.value })} placeholder="e.g. 2-in-a-Room En-suite" /></Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Your price (GH₵)"><input className={input} type="number" min={0} inputMode="numeric" value={r.price || ''} onChange={(e) => setRoom(r.id, { price: Number(e.target.value) })} /></Field>
                <Field label="Beds / room"><input className={input} type="number" min={1} max={12} inputMode="numeric" value={r.capacity || ''} onChange={(e) => setRoom(r.id, { capacity: Number(e.target.value) })} /></Field>
                <Field label="Rooms"><input className={input} type="number" min={1} inputMode="numeric" value={r.quantity || ''} onChange={(e) => setRoom(r.id, { quantity: Number(e.target.value) })} /></Field>
              </div>
              {r.price > 0 && (
                <p className="text-[13px] text-[var(--color-text-secondary)] -mt-1">
                  You receive <strong className="text-[var(--color-text-primary)]">{money(r.price)}</strong> · students pay <strong className="text-[var(--color-text-primary)]">{money(studentRent(r.price))}</strong>
                </p>
              )}
              <PhotoPicker label="Add a room photo" preview={r.imagePreview} onPick={(f, url) => setRoom(r.id, { imageFile: f, imagePreview: url })} />
            </div>
          ))}
          <GlassButton className="sk-btn sk-btn-soft sk-btn-block" onClick={() => set('rooms', [...form.rooms, newRoom()])}><Plus size={17} /> Add another room type</GlassButton>
        </section>
      )}

      {step === 3 && (
        <>
          <section className="sk-card p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-2.5"><span className="text-[14px] font-semibold">Amenities</span>
              <div className="flex flex-wrap gap-2">
                {AMENITY_OPTIONS.map((a) => {
                  const on = form.amenities.includes(a);
                  return <button key={a} type="button" className="sk-chip" data-active={on} aria-pressed={on} onClick={() => set('amenities', on ? form.amenities.filter((x) => x !== a) : [...form.amenities, a])}>{on && <Check size={14} />} {a}</button>;
                })}
              </div></div>
            <div className="flex flex-col gap-3">
              <div>
                <span className="text-[14px] font-semibold">Extra fees</span>
                <p className="text-[12px] text-[var(--color-text-secondary)] mt-0.5">Charged once per semester on top of rent, and shown to students at checkout. For example: Generator &amp; water deposit, Security levy.</p>
              </div>
              {form.utilityFees.map((f, i) => (
                <div key={i} className="grid grid-cols-[1fr_120px_44px] gap-2 items-center">
                  <input className={input} placeholder="e.g. Generator & water deposit" aria-label="Fee name" value={f.label}
                    onChange={(e) => set('utilityFees', form.utilityFees.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input className={input} type="number" min={0} inputMode="numeric" placeholder="GH₵" aria-label="Fee amount" value={f.amount || ''}
                    onChange={(e) => set('utilityFees', form.utilityFees.map((x, j) => (j === i ? { ...x, amount: Number(e.target.value) } : x)))} />
                  <button type="button" className="sk-iconbtn text-[var(--color-error)]" aria-label="Remove fee" onClick={() => set('utilityFees', form.utilityFees.filter((_, j) => j !== i))}><Trash2 size={18} /></button>
                </div>
              ))}
              {form.utilityFees.length < 8 && (
                <GlassButton className="sk-btn sk-btn-sm sk-btn-soft self-start" onClick={() => set('utilityFees', [...form.utilityFees, { label: '', amount: 0 }])}><Plus size={16} /> Add a fee</GlassButton>
              )}
            </div>
            <Field label="House rules & policies" hint="Visitors, curfew, deposits, cancellations…"><textarea className="sk-input min-h-28 py-3" value={form.policies} onChange={(e) => set('policies', e.target.value)} /></Field>
            <Field label="Video tour link (optional)"><input className={input} type="url" value={form.videoTour} onChange={(e) => set('videoTour', e.target.value)} placeholder="https://" /></Field>
          </section>
          <section className="sk-card p-5 flex gap-4 items-center">
            {form.coverPreview && <img src={form.coverPreview} alt="" className="w-20 h-20 rounded-[var(--radius-input)] object-cover shrink-0" />}
            <div className="min-w-0"><h2 className="text-[17px] font-bold truncate">{form.title || 'Untitled'}</h2>
              <p className="text-[14px] text-[var(--color-text-secondary)] truncate">{form.location}</p>
              <p className="text-[14px] font-semibold mt-1">{form.rooms.length} room type{form.rooms.length === 1 ? '' : 's'} · you receive from {money(Math.min(...form.rooms.map((r) => r.price || 0)))}</p></div>
          </section>
        </>
      )}

      {/* Sticky action bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[var(--color-bg)]/92 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:pl-[264px]">
        <div className="max-w-2xl mx-auto px-[var(--page-gutter)] py-3 flex gap-3">
          {step > 0 && <GlassButton className="sk-btn sk-btn-soft" onClick={() => setStep(step - 1)}>Back</GlassButton>}
          <GlassButton className="sk-btn flex-1" disabled={saving} onClick={last ? publish : next}>{last ? (saving ? 'Saving…' : existing ? 'Save changes' : 'Publish listing') : 'Continue'}</GlassButton>
        </div>
      </div>
    </div>
  );
};
