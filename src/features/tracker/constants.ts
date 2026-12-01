import dayjs from 'dayjs';
import { URGENCY_STYLES } from '@/shared/constants/urgencyStyles';
import {
  TRACKER_BLOCK_LEGEND,
  TRACKER_PROJECT_STATUS_LEGEND,
} from '@/shared/constants/taskConfirmation';
import type { TrackerUrgency } from './types';

export { TRACKER_BLOCK_LEGEND, TRACKER_PROJECT_STATUS_LEGEND };

/** Figma day column ≈ 38px; zoom can widen. */
export const TRACKER_DAY_WIDTH = 38;
/** Figma project row height. */
export const TRACKER_ROW_HEIGHT = 56;
/** Figma Gantt/Bar-Progress height (project + task bars). */
export const TRACKER_BLOCK_HEIGHT = 32;
export const TRACKER_BLOCK_GAP = 4;
/** Center a 32px bar in a 56px row: (56 - 32) / 2 = 12. */
export const TRACKER_BLOCK_PADDING = 12;
export const TRACKER_OFF_ROW_HEIGHT = 36;
/** Figma Row/Workload height. */
export const TRACKER_CAPACITY_ROW_HEIGHT = 56;
/** Figma Weeks band. */
export const TRACKER_WEEK_ROW_HEIGHT = 24;
/** Figma Days band (DOW + date). */
export const TRACKER_DAY_HEAD_HEIGHT = 39;
/** Today circle center ≈ mid of date number in day-head. */
export const TRACKER_TODAY_LINE_INSET = 28;
/**
 * Week + day-head + capacity + off (when remaining-output is shown, capacity sits
 * under the day head like Figma; off stays below capacity).
 */
export const TRACKER_CAL_HEADER_HEIGHT_BASE =
  TRACKER_WEEK_ROW_HEIGHT + TRACKER_DAY_HEAD_HEIGHT + TRACKER_OFF_ROW_HEIGHT;
export const TRACKER_CAL_HEADER_HEIGHT =
  TRACKER_CAL_HEADER_HEIGHT_BASE + TRACKER_CAPACITY_ROW_HEIGHT;
/** Today line through the date circle center inside the day-head cell. */
export const TRACKER_TODAY_LINE_TOP = TRACKER_WEEK_ROW_HEIGHT + TRACKER_TODAY_LINE_INSET;

export const getTrackerCalHeaderHeight = (showRemainingOutput: boolean): number =>
  showRemainingOutput ? TRACKER_CAL_HEADER_HEIGHT : TRACKER_CAL_HEADER_HEIGHT_BASE;

/** Calendar day zoom for all roles. `fit` fills the panel; others enforce a wider day column. */
export const TRACKER_ADMIN_DAY_ZOOM = {
  fit: 'fit',
  comfortable: 'comfortable',
  wide: 'wide',
} as const;

export type TrackerAdminDayZoom =
  (typeof TRACKER_ADMIN_DAY_ZOOM)[keyof typeof TRACKER_ADMIN_DAY_ZOOM];

export const TRACKER_ADMIN_DAY_ZOOM_WIDTH: Record<TrackerAdminDayZoom, number | null> = {
  fit: null,
  comfortable: 52,
  wide: 72,
};

export const TRACKER_ADMIN_DAY_ZOOM_OPTIONS: ReadonlyArray<{
  value: TrackerAdminDayZoom;
  label: string;
}> = [
  { value: TRACKER_ADMIN_DAY_ZOOM.fit, label: 'Fit' },
  { value: TRACKER_ADMIN_DAY_ZOOM.comfortable, label: 'Comfortable' },
  { value: TRACKER_ADMIN_DAY_ZOOM.wide, label: 'Wide' },
];

/** Default zoom so task labels are readable without manual tuning. */
export const TRACKER_ADMIN_DAY_ZOOM_DEFAULT: TrackerAdminDayZoom = TRACKER_ADMIN_DAY_ZOOM.wide;

export const TRACKER_LEFT_COLS = {
  name: 192,
  team: 122,
  slides: 88,
} as const;

export const TRACKER_LEFT_WIDTH =
  TRACKER_LEFT_COLS.name + TRACKER_LEFT_COLS.team + TRACKER_LEFT_COLS.slides;

export const TRACKER_RANGE_START = '2026-05-01';
export const TRACKER_RANGE_END = '2026-12-31';

/** Days before today shown at the left edge when the tracker first opens. */
export const TRACKER_INITIAL_LOOKBACK_DAYS = 2;

/** Today column on the calendar — uses real date, clamped to tracker range. */
export const TRACKER_TODAY = (() => {
  const today = dayjs().startOf('day');
  const rangeStart = dayjs(TRACKER_RANGE_START).startOf('day');
  const rangeEnd = dayjs(TRACKER_RANGE_END).startOf('day');

  if (today.isBefore(rangeStart)) return TRACKER_RANGE_START;
  if (today.isAfter(rangeEnd)) return TRACKER_RANGE_END;
  return today.format('YYYY-MM-DD');
})();

/** Day-of-week labels indexed by `dayjs().day()` (0=Sun). Figma uses T2–CN. */
export const TRACKER_DOW_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

export const TRACKER_URGENCY_STYLES: Record<
  TrackerUrgency,
  { border: string; dot: string; label: string }
> = {
  green: URGENCY_STYLES.green,
  orange: URGENCY_STYLES.orange,
  red: URGENCY_STYLES.red,
  purple: URGENCY_STYLES.purple,
  yellow: URGENCY_STYLES.yellow,
  cyan: URGENCY_STYLES.cyan,
  gray: URGENCY_STYLES.gray,
};

/** Legend order matches the product urgency table. */
export const TRACKER_URGENCY_LEGEND: ReadonlyArray<{
  key: TrackerUrgency;
  label: string;
}> = [
  { key: 'green', label: TRACKER_URGENCY_STYLES.green.label },
  { key: 'orange', label: TRACKER_URGENCY_STYLES.orange.label },
  { key: 'red', label: TRACKER_URGENCY_STYLES.red.label },
  { key: 'purple', label: TRACKER_URGENCY_STYLES.purple.label },
  { key: 'yellow', label: TRACKER_URGENCY_STYLES.yellow.label },
  { key: 'cyan', label: TRACKER_URGENCY_STYLES.cyan.label },
  { key: 'gray', label: TRACKER_URGENCY_STYLES.gray.label },
];
