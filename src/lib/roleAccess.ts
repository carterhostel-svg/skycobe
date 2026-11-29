// Single source of truth for "is this person a student or a host, and where do they belong?"
import { isOwner, type UserRole } from '../types/roles';

/** Pages hosts may open on the student side (legal and help pages). */
export const SHARED_PATHS = [/^\/about/, /^\/terms/, /^\/privacy/, /^\/help/, /^\/support/];

/**
 * Works out the account's role. If ANY source says the account is a host
 * (saved profile, sign-up metadata, or the role saved at onboarding), it is a host.
 * Everything else is a student side account.
 */
export function resolveRole(user: any, profile: { role?: UserRole | null } | null | undefined): UserRole {
  if (!user) return 'student';
  const sources = [
    profile?.role,
    user?.user_metadata?.role,
    user?.user_metadata?.account_type,
    typeof window !== 'undefined' ? localStorage.getItem(`skycobe_role_${user.id}`) : null,
  ] as (UserRole | null | undefined)[];
  const host = sources.find((r) => isOwner(r));
  return host ?? ((sources.find(Boolean) as UserRole) || 'student');
}

export const isHostAccount = (user: any, profile: any) => isOwner(resolveRole(user, profile));

/** Where each kind of account lives. */
export const homeFor = (role: UserRole) => (isOwner(role) ? '/host' : '/');
