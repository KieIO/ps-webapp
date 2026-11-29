export type {
  TrackerBlock,
  TrackerOffDay,
  TrackerProject,
  TrackerUrgency,
} from './schemas/tracker.schema';

export interface CalendarDay {
  key: string;
  date: string;
  dayOfMonth: number;
  /** 0 = Sunday … 6 = Saturday */
  dayOfWeek: number;
  monthKey: string;
  monthLabel: string;
  isWeekend: boolean;
  isToday: boolean;
}

export interface CalendarMonth {
  key: string;
  label: string;
  year: number;
  dayCount: number;
}

/** Monday-start week band for the Figma calendar header ("Tuần 40"). */
export interface CalendarWeek {
  key: string;
  label: string;
  /** Visible span within the calendar, e.g. "28/9–4/10". */
  rangeLabel: string;
  weekNumber: number;
  dayCount: number;
  startDate: string;
  endDate: string;
}
