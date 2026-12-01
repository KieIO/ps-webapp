import { env } from '@/config/env';

/**
 * Resolve API-hosted media paths (e.g. `/api/v1/uploads/avatars/…`) for <img src>.
 * Works with absolute `VITE_API_URL` (local) and relative `/api/v1` (Vercel proxy).
 */
export function resolveMediaUrl(path: string | null | undefined): string | undefined {
  const trimmed = path?.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  try {
    const apiBase = new URL(env.apiUrl, window.location.origin);
    return new URL(trimmed, apiBase.origin).toString();
  } catch {
    return trimmed;
  }
}
