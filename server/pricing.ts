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
