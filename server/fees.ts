// Pure pricing rules shared by the server (what we charge) and the app (what we display). No imports.

/** Added on top of every host's room price. Students see one price; the host sees the breakdown. */
export const PLATFORM_FEE_RATE = 0.10;

/** What a student pays for rent: the host's price plus the platform share, rounded to whole cedis. */
export const studentRent = (hostPrice: number) => Math.round(Number(hostPrice) * (1 + PLATFORM_FEE_RATE));

/** The platform's share of a rent price. */
export const platformShare = (hostPrice: number) => studentRent(hostPrice) - Math.round(Number(hostPrice));

export interface UtilityFee { label: string; amount: number }

export const MAX_FEES = 8;

/** Cleans fees coming from the database or a form: trimmed labels, whole non-negative amounts, max 8. */
export function cleanFees(raw: unknown): UtilityFee[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((f: any) => ({ label: String(f?.label ?? '').trim().slice(0, 60), amount: Math.round(Number(f?.amount)) }))
    .filter((f) => f.label && Number.isFinite(f.amount) && f.amount >= 0)
    .slice(0, MAX_FEES);
}

export const sumFees = (fees: UtilityFee[]) => fees.reduce((n, f) => n + f.amount, 0);
