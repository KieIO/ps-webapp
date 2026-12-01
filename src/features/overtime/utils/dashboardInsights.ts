import dayjs from 'dayjs';
import { OT_REASON_CATEGORY_LABELS, type OtReasonCategory } from '../constants';
import type { OvertimeRecord, OvertimeStatus } from '../schemas/overtime.schema';

const APPROVED_STATUSES = new Set<OvertimeStatus>([
  'approved',
  'in_progress',
  'awaiting_review',
  'completed',
]);

export type OtWeekBucket = {
  key: string;
  label: string;
  approvedHours: number;
  pendingHours: number;
};

export type OtReasonBreakdown = {
  key: string;
  label: string;
  hours: number;
  percent: number;
};

function reasonLabel(key: string): string {
  return key in OT_REASON_CATEGORY_LABELS
    ? OT_REASON_CATEGORY_LABELS[key as OtReasonCategory]
    : key;
}

/** Calendar weeks (Mon–Sun) that intersect the month, labeled Week 1…N. */
export function buildMonthWeekBuckets(year: number, month: number): OtWeekBucket[] {
  const monthStart = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
  const monthEnd = monthStart.endOf('month');
  const mondayOffset = (monthStart.day() + 6) % 7;
  let cursor = monthStart.subtract(mondayOffset, 'day').startOf('day');

  const buckets: OtWeekBucket[] = [];
  let index = 1;
  while (cursor.isBefore(monthEnd) || cursor.isSame(monthEnd, 'day')) {
    const weekEnd = cursor.add(6, 'day');
    if (!weekEnd.isBefore(monthStart, 'day') && !cursor.isAfter(monthEnd, 'day')) {
      buckets.push({
        key: cursor.format('YYYY-MM-DD'),
        label: `Week ${index}`,
        approvedHours: 0,
        pendingHours: 0,
      });
      index += 1;
    }
    cursor = cursor.add(7, 'day');
    if (index > 6) break;
  }
  return buckets;
}

export function aggregateWeeklyHours(
  records: OvertimeRecord[],
  year: number,
  month: number,
): OtWeekBucket[] {
  const buckets = buildMonthWeekBuckets(year, month);
  if (buckets.length === 0) return buckets;

  for (const record of records) {
    if (record.status === 'rejected') continue;
    const otDate = dayjs(record.otDate);
    if (otDate.year() !== year || otDate.month() + 1 !== month) continue;

    const mondayOffset = (otDate.day() + 6) % 7;
    const weekStart = otDate.subtract(mondayOffset, 'day').format('YYYY-MM-DD');
    const bucket = buckets.find((item) => item.key === weekStart);
    if (!bucket) continue;

    const hours = record.estimatedHours ?? 0;
    if (record.status === 'pending') {
      bucket.pendingHours += hours;
    } else if (APPROVED_STATUSES.has(record.status)) {
      bucket.approvedHours += hours;
    }
  }

  return buckets;
}

export function aggregateHoursByReason(records: OvertimeRecord[]): {
  rows: OtReasonBreakdown[];
  totalHours: number;
} {
  const totals = new Map<string, number>();

  for (const record of records) {
    if (record.status === 'rejected') continue;
    const categories = record.reasonCategories?.filter(Boolean) ?? [];
    if (categories.length === 0) continue;
    const share = (record.estimatedHours ?? 0) / categories.length;
    for (const key of categories) {
      totals.set(key, (totals.get(key) ?? 0) + share);
    }
  }

  const totalHours = [...totals.values()].reduce((sum, value) => sum + value, 0);
  const rows = [...totals.entries()]
    .map(([key, hours]) => ({
      key,
      label: reasonLabel(key),
      hours,
      percent: totalHours > 0 ? Math.round((hours / totalHours) * 100) : 0,
    }))
    .sort((a, b) => b.hours - a.hours);

  return { rows, totalHours };
}

export function formatWeeklyChartSubtitle(
  year: number,
  month: number,
  approvedHours: number,
  pendingHours: number,
): string {
  const monthLabel = dayjs()
    .year(year)
    .month(month - 1)
    .format('MMM YYYY');
  const approvedPart =
    approvedHours > 0 ? `${formatHours(approvedHours)}h approved` : 'no approved hours';
  const pendingPart =
    pendingHours > 0 ? `${formatHours(pendingHours)}h pending` : 'no pending hours';
  return `${monthLabel} · ${approvedPart}, ${pendingPart}`;
}

export function formatHours(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export type OtTopPerson = {
  userId: string;
  name: string;
  hours: number;
  requestCount: number;
};

/** Top OT people from month list (includes pending), ranked by estimated hours. */
export function aggregateTopPeople(records: OvertimeRecord[], limit = 8): OtTopPerson[] {
  const byUser = new Map<string, OtTopPerson>();

  for (const record of records) {
    if (record.status === 'rejected') continue;
    const userId = record.assignee.userId;
    if (!userId) continue;
    const current = byUser.get(userId) ?? {
      userId,
      name: record.assignee.name || record.assignee.code || '—',
      hours: 0,
      requestCount: 0,
    };
    current.hours += record.estimatedHours ?? 0;
    current.requestCount += 1;
    if (!current.name || current.name === '—') {
      current.name = record.assignee.name || record.assignee.code || '—';
    }
    byUser.set(userId, current);
  }

  return [...byUser.values()].sort((a, b) => b.hours - a.hours).slice(0, limit);
}
