import type { RemainingOutputDay } from '@/features/capacity/schemas/remainingOutput.schema';

/**
 * Figma Pokeslide/Heatmap/Cell levels:
 * - plenty (pale): high remaining
 * - mid (subtle): moderate remaining
 * - near (solid blue): low remaining / gần kín
 * - over (negative): quá tải
 * - empty: weekend / no data
 */
export type TrackerCapacityTone = 'plenty' | 'mid' | 'near' | 'over' | 'empty';

/** Slides below this → solid blue "Gần kín" (Figma High). */
export const TRACKER_CAPACITY_NEAR_SLIDES = 10;
/** Slides below this (and ≥ near) → subtle blue mid band. */
export const TRACKER_CAPACITY_MID_SLIDES = 20;

export const getTrackerCapacityTone = (
  remaining: Pick<RemainingOutputDay, 'projectRemainingSlides' | 'creativeRemainingDA'> | undefined,
): TrackerCapacityTone => {
  if (!remaining) return 'empty';

  const { projectRemainingSlides: slides, creativeRemainingDA: da } = remaining;
  // Overload if either stream is negative.
  if (slides < 0 || da < 0) return 'over';
  // Band by slides (design legend is slide/ngày); DA stays available for tooltips.
  if (slides < TRACKER_CAPACITY_NEAR_SLIDES) return 'near';
  if (slides < TRACKER_CAPACITY_MID_SLIDES) return 'mid';
  return 'plenty';
};
