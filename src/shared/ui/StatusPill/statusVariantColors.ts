import type { StatusPillVariant } from './StatusPill';

export const STATUS_VARIANT_STROKE_COLOR: Record<StatusPillVariant, string> = {
  completed: '#3a9c4c',
  'in-progress': '#0f73ff',
  pending: '#e37a02',
  overdue: '#ff5d47',
  'on-leave': '#0000007c',
  cancelled: '#000000b0',
};
