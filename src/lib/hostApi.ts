// Host-side data layer: listings, reservations, reviews. All Supabase access for hosts lives here.
import { supabase } from './supabase';
import { uploadHostelMedia } from './storage';
import { distanceLabel, findNearestCampus, type NearestCampus } from './campuses';
import type { HostelBooking, Property } from '../types';

export const AMENITY_OPTIONS = ['WiFi', 'Generator', 'Water', 'AC', 'Kitchen', 'Study Room', 'Security'] as const;
const PLACEHOLDER_IMG = 'https://loremflickr.com/600/400/bedroom?lock=305';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ─── Listing form ─────────────────────────────────────────────────────────────
export interface RoomForm {
  id: string;
  name: string;
  quantity: number;
  capacity: number;
  price: number;
  imageFile?: File;
  imagePreview?: string;
}

export interface ListingForm {
  title: string;
  description: string;
  ghanaPostGPS: string;
  location: string;
  lat?: number;
  lng?: number;
  resolvedAddress?: string;
  nearestCampus?: NearestCampus;
  coverFile?: File;
  coverPreview?: string;
  rooms: RoomForm[];
  amenities: string[];
  policies: string;
  videoTour: string;
}

export const newRoom = (): RoomForm => ({ id: crypto.randomUUID(), name: '', quantity: 1, capacity: 1, price: 0 });

export const emptyListing = (): ListingForm => ({
  title: '', description: '', ghanaPostGPS: '', location: '',
  rooms: [newRoom()], amenities: [], policies: '', videoTour: '',
});

export function listingFromProperty(p: Property): ListingForm {
  return {
    title: p.name,
    description: p.desc || '',
    ghanaPostGPS: '',
    location: p.loc,
    lat: p.lat || undefined,
    lng: p.lng || undefined,
    coverPreview: p.img,
    amenities: p.amenities || [],
    policies: p.policies || '',
    videoTour: p.videoTour || '',
    rooms: p.rooms?.length
      ? p.rooms.map((r: any, i: number) => ({
          id: String(r.id ?? i),
          name: r.room_type,
          quantity: Number(r.quantity),
          capacity: Number(r.capacity),
          price: Number(r.price),
          imagePreview: r.image_url,
        }))
      : [newRoom()],
  };
}

// ─── GhanaPost GPS verification ───────────────────────────────────────────────
export interface GpsResult {
  ghanaPostGPS: string;
  lat?: number;
  lng?: number;
  resolvedAddress: string;
  nearestCampus?: NearestCampus;
  approximate?: boolean;
}

export async function verifyGhanaPost(input: string): Promise<GpsResult> {
  let raw = input.trim().toUpperCase();
  if (!raw.includes('-')) {
    const m = raw.match(/^([A-Z]{2,3})(\d+)$/);
    if (m) {
      const cut = Math.max(3, Math.floor(m[2].length / 2));
      raw = `${m[1]}-${m[2].slice(0, cut)}-${m[2].slice(cut)}`;
    }
  }
  const parts = raw.split('-');
  if (parts.length < 3) throw new Error('Enter the full code with hyphens, e.g. GA-123-4567.');
  const code = parts.join('-');

  const prefixFallback = async (): Promise<GpsResult | null> => {
    try {
      const { prefixToDistrictMap } = await import('./ghanaPostGpsPrefixes');
      const match = (prefixToDistrictMap as any)[parts[0]];
      if (match) return { ghanaPostGPS: code, resolvedAddress: `${match.district}, ${match.region}`, approximate: true };
    } catch { /* no prefix map */ }
    return null;
  };

  try {
    const base = (import.meta as any).env?.VITE_GHANAPOST_API_URL?.replace(/\/$/, '') || 'https://ghanapostgps.sperixlabs.org';
    const body = new URLSearchParams({ address: code });
    const res = await fetch(`${base}/get-location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const rec = json?.found && json?.data?.Table?.[0];
    if (!rec) {
      const fb = await prefixFallback();
      if (fb) return fb;
      throw new Error('That GhanaPost code was not found. Please double-check it.');
    }
    const lat = parseFloat(rec.CenterLatitude);
    const lng = parseFloat(rec.CenterLongitude);
    if (isNaN(lat) || isNaN(lng)) throw new Error('The address service returned invalid coordinates.');
    return {
      ghanaPostGPS: code, lat, lng,
      resolvedAddress: [rec.Area, rec.Street, rec.District, rec.Region].filter(Boolean).join(', '),
      nearestCampus: findNearestCampus(lat, lng),
    };
  } catch (e: any) {
    if (e?.message?.includes('not found')) throw e;
    const fb = await prefixFallback();
    if (fb) return fb;
    throw new Error('Could not reach the address service. Check your connection and try again.');
  }
}

export const proximityLabel = (c?: NearestCampus) =>
  c ? `${distanceLabel(c.distanceM)} from ${c.shortName} (${c.walkLabel})` : '';

// ─── Listings ─────────────────────────────────────────────────────────────────
export async function saveListing(form: ListingForm, existing?: Property): Promise<Property> {
  const { data: auth, error: authErr } = await supabase.auth.getUser();
  if (authErr || !auth?.user) throw new Error('You must be signed in as a host to save a listing.');
  const hostId = auth.user.id;
  const hostelId = existing?.dbId || crypto.randomUUID();

  let coverUrl = existing?.img || PLACEHOLDER_IMG;
  if (form.coverFile) coverUrl = (await uploadHostelMedia(hostId, hostelId, form.coverFile)).publicUrl;

  const location = proximityLabel(form.nearestCampus) || form.location;
  const payload: any = {
    manager_id: hostId,
    name: form.title,
    description: form.description,
    digital_address: form.ghanaPostGPS,
    location: form.location || location,
    amenities: form.amenities,
    policies: form.policies,
    video_url: form.videoTour,
    lat: form.lat ?? null,
    lng: form.lng ?? null,
    image_url: coverUrl,
  };

  let row: any;
  if (existing?.dbId) {
    const { data, error } = await supabase.from('hostels').update(payload).eq('id', existing.dbId).select().single();
    if (error) throw error;
    row = data;
  } else {
    const { data, error } = await supabase.from('hostels').insert({ ...payload, id: hostelId }).select().single();
    if (error) throw error;
    row = data;
  }

  const roomRows: any[] = [];
  const roomImages: string[] = [];
  for (const r of form.rooms) {
    let img = r.imagePreview && !r.imageFile ? r.imagePreview : PLACEHOLDER_IMG;
    if (r.imageFile) img = (await uploadHostelMedia(hostId, hostelId, r.imageFile)).publicUrl;
    roomImages.push(img);
    roomRows.push({
      hostel_id: row.id, room_type: r.name, price: Number(r.price),
      capacity: Number(r.capacity), quantity: Number(r.quantity), image_url: img,
    });
  }
  if (existing?.dbId) await supabase.from('rooms').delete().eq('hostel_id', row.id);
  if (roomRows.length) {
    const { error } = await supabase.from('rooms').insert(roomRows);
    if (error) throw error;
  }

  const from = Math.min(...form.rooms.map((r) => Number(r.price) || 0)) || 0;
  return {
    ...(existing || {}),
    id: row.id,
    dbId: row.id,
    manager_id: hostId,
    name: form.title,
    loc: form.location || location || 'Accra',
    lat: form.lat ?? 0,
    lng: form.lng ?? 0,
    price: `GH₵${from}`,
    priceNum: from,
    rating: existing?.rating ?? 0,
    reviews: existing?.reviews ?? 0,
    tags: form.amenities.slice(0, 3),
    category: existing?.category ?? ('standard' as const),
    avail: existing?.avail ?? ('Available' as const),
    img: coverUrl,
    desc: form.description,
    amenities: form.amenities,
    policies: form.policies,
    rooms: roomRows,
    videoTour: form.videoTour,
    images: [coverUrl, ...roomImages].filter(Boolean),
  } as Property;
}

export async function deleteListing(p: Property) {
  if (p.dbId) {
    const { error } = await supabase.from('hostels').delete().eq('id', p.dbId);
    if (error) throw error;
  }
}

// ─── Reservations (table: public.bookings — see supabase/migrations/20261129000100_create_bookings.sql) ──
export interface HostBooking {
  id: string;
  hostelId: string;
  bookingRef: string;
  roomType: string;
  semester: string;
  checkInDate: string;
  totalPrice: number;
  depositPaid: number;
  studentName: string;
  studentIdNumber: string;
  studentPhone: string;
  status: HostelBooking['status'];
  createdAt: string;
}

const mapBooking = (r: any): HostBooking => ({
  id: r.id, hostelId: r.hostel_id, bookingRef: r.booking_ref, roomType: r.room_type, semester: r.semester,
  checkInDate: r.check_in_date, totalPrice: Number(r.total_price), depositPaid: Number(r.deposit_paid),
  studentName: r.student_name, studentIdNumber: r.student_id_number, studentPhone: r.student_phone,
  status: r.status, createdAt: r.created_at,
});

export async function fetchHostBookings(hostelIds: string[]): Promise<HostBooking[]> {
  if (!hostelIds.length) return [];
  const { data, error } = await supabase.from('bookings').select('*').in('hostel_id', hostelIds).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapBooking);
}

export async function setBookingStatus(id: string, status: HostelBooking['status']) {
  const { error } = await supabase.from('bookings').update({ status }).eq('id', id);
  if (error) throw error;
}

/** Student side: best-effort copy of a reservation to the database so the host can see it. Never throws. */
export async function pushBooking(b: HostelBooking) {
  try {
    if (!UUID_RE.test(String(b.propertyId))) return;
    const { data } = await supabase.auth.getUser();
    if (!data?.user) return;
    await supabase.from('bookings').insert({
      hostel_id: b.propertyId, student_id: data.user.id, booking_ref: b.bookingRef, room_type: b.roomType,
      semester: b.semester, check_in_date: b.checkInDate, total_price: b.totalPrice, deposit_paid: b.depositPaid,
      student_name: b.studentName, student_id_number: b.studentId, student_phone: b.studentPhone, status: b.status,
    });
  } catch { /* offline or table missing — local booking still works */ }
}

export async function removeRemoteBooking(bookingRef: string) {
  try { await supabase.from('bookings').delete().eq('booking_ref', bookingRef); } catch { /* ignore */ }
}

// ─── Reviews ──────────────────────────────────────────────────────────────────
export interface HostReview {
  id: string; propertyId: string; rating: number; title: string; content: string; verified: boolean; createdAt: string;
}

export async function fetchHostReviews(propertyIds: string[]): Promise<HostReview[]> {
  if (!propertyIds.length) return [];
  const { data, error } = await supabase.from('property_reviews').select('*').in('property_id', propertyIds).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((r: any) => ({
    id: r.id, propertyId: r.property_id, rating: r.rating, title: r.title, content: r.content,
    verified: !!r.is_verified_tenant, createdAt: r.created_at,
  }));
}
