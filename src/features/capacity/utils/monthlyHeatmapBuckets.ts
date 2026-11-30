/** Figma capacity heatmap legend buckets. */
export type CapacityHeatBucket = 'zero' | 'low' | 'mid' | 'high' | 'over';

export function getCapacityHeatBucket(percent: number): CapacityHeatBucket {
  if (percent <= 0) return 'zero';
  if (percent < 20) return 'low';
  if (percent < 50) return 'mid';
  if (percent <= 100) return 'high';
  return 'over';
}

export const CAPACITY_HEAT_LEGEND = [
  { key: 'zero', label: '0%', bucket: 'zero' as const },
  { key: 'low', label: '1–19%', bucket: 'low' as const },
  { key: 'mid', label: '20–49%', bucket: 'mid' as const },
  { key: 'high', label: '50–100%', bucket: 'high' as const },
  { key: 'over', label: '> 100%', bucket: 'over' as const },
] as const;

/** Figma slides heatmap legend buckets. */
export type SlidesHeatBucket = 'zero' | 'low' | 'mid' | 'high';

export function getSlidesHeatBucket(count: number): SlidesHeatBucket {
  if (count <= 0) return 'zero';
  if (count < 10) return 'low';
  if (count < 20) return 'mid';
  return 'high';
}

export const SLIDES_HEAT_LEGEND = [
  { key: 'zero', label: '0', bucket: 'zero' as const },
  { key: 'low', label: '1–9', bucket: 'low' as const },
  { key: 'mid', label: '10–19', bucket: 'mid' as const },
  { key: 'high', label: '20+', bucket: 'high' as const },
] as const;
