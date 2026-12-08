import { useAuth } from '@/lib/auth-context';
import type { InstituteRole, Membership } from '@/lib/types';

/**
 * The membership that got this signed-in user into the current stack.
 * v1 assumes one teacher institute and one parent institute per
 * account — the same simplification the web app makes by always
 * landing on the first matching membership. A teacher or parent at
 * more than one institute sees only the first until a switcher is
 * built.
 */
export function useMembership(role: InstituteRole): Membership | null {
  const { viewer } = useAuth();
  return viewer?.memberships.find((m) => m.role === role) ?? null;
}
