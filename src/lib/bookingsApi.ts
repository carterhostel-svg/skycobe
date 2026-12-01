import { supabase } from './supabase';
import type { HostelBooking, Property } from '../types';

const VISIBLE = ['Confirmed', 'Pending Review', 'Checked In', 'Cancelled'];

/** The signed-in student's real bookings from the database (never someone else's). */
export async function fetchMyBookings(userId: string, properties: Property[]): Promise<HostelBooking[]> {
  const { data, error } = await supabase.from('bookings').select('*')
    .eq('user_id', userId).in('status', VISIBLE).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((r: any): HostelBooking => {
    const key = String(r.hostel_id || r.property_id);
    const prop = properties.find((p) => String(p.dbId || p.id) === key);
    const total = Number(r.total_amount);
    return {
      id: r.id, propertyId: r.hostel_id || r.property_id, propertyName: r.property_name || prop?.name || 'Hostel',
      propertyLoc: r.property_loc || prop?.loc || '', propertyImg: r.property_img || prop?.img || '',
      roomType: r.room_type || '', semester: r.semester || '', totalPrice: total, depositPaid: total,
      studentName: r.student_name || '', studentId: r.student_id || '', studentPhone: r.student_phone || '',
      bookedAt: String(r.created_at || '').slice(0, 10), status: r.status, bookingRef: r.booking_ref || '',
      checkInDate: r.check_in_date || '',
    };
  });
}

export async function cancelBookingOnServer(bookingId: string): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Please sign in again.');
  const r = await fetch('/api/bookings/cancel', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ bookingId }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Could not cancel the reservation.');
}
