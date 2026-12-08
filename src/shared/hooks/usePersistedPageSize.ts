import { useCallback, useState } from 'react';

/** sessionStorage keys for list page-size prefs (Back keeps the chosen size). */
export const PAGE_SIZE_STORAGE_KEYS = {
  tasks: 'pokeslide.pageSize.tasks',
  projects: 'pokeslide.pageSize.projects',
  projectTasks: 'pokeslide.pageSize.projectTasks',
  creativeAssigned: 'pokeslide.pageSize.creativeAssigned',
  users: 'pokeslide.pageSize.users',
} as const;

const readStored = (key: string, options: readonly number[], fallback: number): number => {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw == null) return fallback;
    const parsed = Number(raw);
    if (options.includes(parsed)) return parsed;
  } catch {
    // private mode / blocked storage
  }
  return fallback;
};

/**
 * Remembers Ant Table page size across in-tab navigations (e.g. list → detail → Back).
 * Uses sessionStorage so a new browser session still starts from the default.
 */
export function usePersistedPageSize(
  storageKey: string,
  options: readonly number[],
  fallback: number,
): readonly [number, (size: number) => void] {
  const [pageSize, setPageSizeState] = useState(() =>
    typeof window === 'undefined' ? fallback : readStored(storageKey, options, fallback),
  );

  const setPageSize = useCallback(
    (size: number) => {
      const parsed = Number(size);
      const next = options.includes(parsed) ? parsed : fallback;
      setPageSizeState(next);
      try {
        window.sessionStorage.setItem(storageKey, String(next));
      } catch {
        // ignore quota / private mode
      }
    },
    [fallback, options, storageKey],
  );

  return [pageSize, setPageSize] as const;
}
