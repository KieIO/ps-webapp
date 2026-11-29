/** Soft pastel tones for initials avatars (legacy hash palette). */
const AVATAR_TONES = [
  '#6366F1',
  '#3B82F6',
  '#06B6D4',
  '#14B8A6',
  '#22C55E',
  '#EAB308',
  '#F97316',
  '#EC4899',
  '#A855F7',
  '#64748B',
] as const;

export function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

/** Tracker / Projects role chips — shared so PM & members stay consistent. */
export type AvatarRoleTone = 'pm' | 'cm' | 'member';

export const AVATAR_ROLE_STYLE: Record<AvatarRoleTone, { backgroundColor: string; color: string }> =
  {
    pm: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
    cm: { backgroundColor: '#dcfce7', color: '#15803d' },
    // Members use the same soft green as CM on Tracker.
    member: { backgroundColor: '#dcfce7', color: '#15803d' },
  };

export function getAvatarRoleStyle(role: AvatarRoleTone): {
  backgroundColor: string;
  color: string;
} {
  return AVATAR_ROLE_STYLE[role];
}
