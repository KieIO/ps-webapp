import { describe, expect, it } from 'vitest';
import {
  TRACKER_DAY_WIDTH,
  TRACKER_INITIAL_LOOKBACK_DAYS,
  TRACKER_RANGE_END,
  TRACKER_RANGE_START,
} from '../constants';
import {
  buildCalendarDays,
  buildCalendarWeeks,
  getBlockPosition,
  getAdminZoomDayWidth,
  getFittedDayWidth,
  getInitialScrollDayIndex,
  getInitialScrollLeft,
  resolveBarClickDate,
} from './calendar';

describe('calendar initial scroll', () => {
  const days = buildCalendarDays(TRACKER_RANGE_START, TRACKER_RANGE_END, '2026-07-08');
  const dayW = TRACKER_DAY_WIDTH;

  it('anchors two days before today', () => {
    const todayIndex = days.findIndex((day) => day.date === '2026-07-08');
    expect(todayIndex).toBeGreaterThanOrEqual(TRACKER_INITIAL_LOOKBACK_DAYS);

    expect(getInitialScrollDayIndex(days, '2026-07-08', TRACKER_INITIAL_LOOKBACK_DAYS)).toBe(
      todayIndex - TRACKER_INITIAL_LOOKBACK_DAYS,
    );
    expect(getInitialScrollLeft(days, '2026-07-08', TRACKER_INITIAL_LOOKBACK_DAYS)).toBe(
      (todayIndex - TRACKER_INITIAL_LOOKBACK_DAYS) * dayW,
    );
  });

  it('clamps lookback when today is near range start', () => {
    expect(getInitialScrollDayIndex(days, '2026-05-01', TRACKER_INITIAL_LOOKBACK_DAYS)).toBe(0);
  });

  it('clips block to visible month range', () => {
    const julyDays = buildCalendarDays('2026-07-01', '2026-07-31', '2026-07-08');
    const clippedAtStart = getBlockPosition(julyDays, '2026-06-25', '2026-07-05');
    const clippedAtEnd = getBlockPosition(julyDays, '2026-07-28', '2026-08-03');

    expect(clippedAtStart).toEqual({ left: 1, width: 5 * dayW - 2 });
    expect(clippedAtEnd).toEqual({ left: 27 * dayW + 1, width: 4 * dayW - 2 });
  });

  it('maps a click on a bar clipped from the previous month', () => {
    const novemberDays = buildCalendarDays('2026-11-01', '2026-11-30', '2026-11-08');
    const width = 30 * dayW - 2;

    expect(resolveBarClickDate(novemberDays, '2026-10-23', 0, dayW, width)).toBe('2026-11-01');
    expect(resolveBarClickDate(novemberDays, '2026-10-23', 2 * dayW, dayW, width)).toBe(
      '2026-11-03',
    );
    expect(resolveBarClickDate(novemberDays, '2026-11-05', 0, dayW, 10 * dayW - 2)).toBe(
      '2026-11-05',
    );
    expect(resolveBarClickDate(novemberDays, '2026-11-05', dayW, dayW, 10 * dayW - 2)).toBe(
      '2026-11-06',
    );
  });

  it('expands day width to fill available panel width', () => {
    expect(getFittedDayWidth(31, 1240)).toBeCloseTo(1240 / 31);
    expect(getFittedDayWidth(31, 400)).toBe(dayW);
  });

  it('applies admin zoom as a minimum day width', () => {
    expect(getAdminZoomDayWidth(31, 1240, null)).toBeCloseTo(1240 / 31);
    expect(getAdminZoomDayWidth(31, 400, 52)).toBe(52);
    expect(getAdminZoomDayWidth(31, 1860, 52)).toBeCloseTo(1860 / 31);
  });

  it('builds Monday-start week bands with Tuần labels', () => {
    // Oct 2026: Thu 1 … Sat 31 → ISO weeks 40–44
    const october = buildCalendarDays('2026-10-01', '2026-10-31', '2026-10-12');
    const weeks = buildCalendarWeeks(october);
    expect(weeks[0]?.label).toMatch(/^Tuần \d+$/);
    // Same-month span: start day only, end as d/m (Figma en dash)
    expect(weeks[0]?.rangeLabel).toBe('1 – 4/10');
    expect(weeks[0]?.startDate).toBe('2026-10-01');
    expect(weeks[1]?.rangeLabel).toBe('5 – 11/10');
    expect(weeks.reduce((sum, week) => sum + week.dayCount, 0)).toBe(october.length);
    expect(weeks[0]?.dayCount).toBeLessThanOrEqual(7);
  });
});
