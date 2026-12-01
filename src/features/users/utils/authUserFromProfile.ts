import type { AuthUser } from '@/store/slices/authSlice';
import type { User } from '../schemas/user.schema';

/** Fields the header/session should mirror after editing your own profile. */
export function authPatchFromProfile(user: User): Partial<AuthUser> {
  return {
    name: user.name,
    avatarUrl: user.avatarUrl ?? null,
    department: user.department,
  };
}
