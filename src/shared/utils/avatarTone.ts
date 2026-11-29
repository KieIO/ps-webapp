/** Soft pastel tones for initials avatars (Figma members / PM cells). */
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
