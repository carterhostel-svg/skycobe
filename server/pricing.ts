import { admin } from './supabaseAdmin.js';
import catalog from './catalog.json' with { type: 'json' };

const PROPERTIES = catalog as { id: number; name: string; loc: string; priceNum: number; roomTiers?: { type: string; label: string; pricePerSem: number }[] }[];

export const UTILITY_DEPOSIT = 350;
export const MAINTENANCE_FEE = 150;

/** Server-side price. Never trust an amount coming from the browser. */
export function priceBooking(propertyId: number, tierType?: string) {
  const property = PROPERTIES.find((p) => p.id === Number(propertyId));
  if (!property) return null;
  const tiers = property.roomTiers;
  const tier = tiers?.find((t) => t.type === tierType) ?? (tiers ? null : undefined);
  if (tiers && !tier) return null;
  const rent = Math.round(tier ? tier.pricePerSem : property.priceNum);
  return {
    property,
    tierLabel: tier?.label ?? 'Standard room',
    rent,
    total: rent + UTILITY_DEPOSIT + MAINTENANCE_FEE,
  };
}

/** Price a room in a hostel that a host listed in the database. The browser never supplies the price. */
export async function priceHostel(hostelId: string, roomId?: string) {
  const { data: h } = await admin.from('hostels').select('id,name,location,image_url,manager_id').eq('id', hostelId).maybeSingle();
  if (!h) return null;
  const { data: rooms } = await admin.from('rooms').select('id,room_type,price').eq('hostel_id', hostelId);
  const list = rooms || [];
  const room = list.find((r: any) => String(r.id) === String(roomId)) ?? (list.length === 1 ? list[0] : null);
  if (!room) return null;
  const rent = Math.round(Number(room.price));
  if (!(rent > 0)) return null;
  return {
    hostelId: String(h.id), managerId: (h.manager_id as string) || null, name: String(h.name),
    loc: String(h.location || ''), img: (h.image_url as string) || null,
    tierLabel: String(room.room_type), rent, total: rent + UTILITY_DEPOSIT + MAINTENANCE_FEE,
  };
}
