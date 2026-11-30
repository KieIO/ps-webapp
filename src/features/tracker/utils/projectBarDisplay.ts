import dayjs from 'dayjs';
import type { TrackerProject } from '../schemas/tracker.schema';

const clampPercent = (value: number): number => Math.min(100, Math.max(0, Math.round(value)));

/** Figma-style project bar copy: `12/83 slides · 14%` or `14 slides · 50%`. */
export const formatProjectBarLabel = (
  project: Pick<TrackerProject, 'totalSlides' | 'plannedSlides' | 'name'>,
  /** Bar fill 0–100 (slides ratio when planned, else elapsed). */
  fillPercent?: number,
): string => {
  const calculated = Math.round(project.totalSlides);
  const hasPlanned = project.plannedSlides != null && project.plannedSlides > 0;
  const pct =
    fillPercent != null
      ? clampPercent(fillPercent)
      : hasPlanned
        ? clampPercent((calculated / project.plannedSlides!) * 100)
        : null;

  if (hasPlanned) {
    return `${calculated}/${project.plannedSlides} slides · ${pct}%`;
  }
  if (calculated > 0) {
    return pct != null ? `${calculated} slides · ${pct}%` : `${calculated} slides`;
  }
  return project.name;
};

/** Elapsed share of a bar span through `today` (0–100). */
export const getBarElapsedFillPercent = (start: string, end: string, today: string): number => {
  const startDay = dayjs(start).startOf('day');
  const endDay = dayjs(end).startOf('day');
  const todayDay = dayjs(today).startOf('day');
  const span = endDay.diff(startDay, 'day');
  if (span <= 0) {
    return todayDay.isBefore(startDay) ? 0 : 100;
  }
  if (todayDay.isBefore(startDay)) return 0;
  if (todayDay.isAfter(endDay) || todayDay.isSame(endDay, 'day')) return 100;
  return Math.min(100, Math.max(0, (todayDay.diff(startDay, 'day') / span) * 100));
};

/**
 * Fill width for the Figma project track.
 * Prefer slides progress when planned exists; otherwise elapsed time through today.
 */
export const getProjectBarFillPercent = (
  project: Pick<TrackerProject, 'totalSlides' | 'plannedSlides'>,
  start: string,
  end: string,
  today: string,
): number => {
  if (project.plannedSlides != null && project.plannedSlides > 0) {
    return Math.min(100, Math.max(0, (project.totalSlides / project.plannedSlides) * 100));
  }
  return getBarElapsedFillPercent(start, end, today);
};
