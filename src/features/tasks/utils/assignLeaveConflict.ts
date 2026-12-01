import type { LeaveRecord } from '@/features/leave/schemas/leave.schema';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** First 10 chars when value is YYYY-MM-DD or an ISO datetime. */
export function calendarDateKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const key = value.trim().slice(0, 10);
  return ISO_DATE.test(key) ? key : null;
}

export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && aEnd >= bStart;
}

export type LeaveWindowHit = {
  startDate: string;
  endDate: string;
  status: LeaveRecord['status'];
};

/**
 * Open leave (scheduled | active) overlapping [windowStart, windowEnd] inclusive.
 * Returns the earliest-starting hit for stable UI copy.
 */
export function findLeaveOverlappingWindow(
  leaves: readonly Pick<LeaveRecord, 'startDate' | 'endDate' | 'status'>[],
  windowStart: string,
  windowEnd: string,
): LeaveWindowHit | null {
  const start = calendarDateKey(windowStart);
  const end = calendarDateKey(windowEnd);
  if (!start || !end) return null;
  const lo = start <= end ? start : end;
  const hi = start <= end ? end : start;

  const hits: LeaveWindowHit[] = [];
  for (const leave of leaves) {
    if (leave.status !== 'scheduled' && leave.status !== 'active') continue;
    const leaveStart = calendarDateKey(leave.startDate);
    const leaveEnd = calendarDateKey(leave.endDate);
    if (!leaveStart || !leaveEnd) continue;
    if (!rangesOverlap(leaveStart, leaveEnd, lo, hi)) continue;
    hits.push({
      startDate: leaveStart,
      endDate: leaveEnd,
      status: leave.status,
    });
  }
  if (hits.length === 0) return null;
  hits.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return hits[0] ?? null;
}

export function formatLeaveRangeLabel(hit: LeaveWindowHit): string {
  if (hit.startDate === hit.endDate) {
    return hit.startDate;
  }
  return `${hit.startDate} → ${hit.endDate}`;
}

/** Compact leave chip: "Leave 06/11" or "Leave 06/11–08/11". */
export function formatLeaveChipLabel(hit: LeaveWindowHit): string {
  const short = (iso: string): string => {
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const [, month, day] = parts;
    return `${day}/${month}`;
  };
  if (hit.startDate === hit.endDate) {
    return `Leave ${short(hit.startDate)}`;
  }
  return `Leave ${short(hit.startDate)}–${short(hit.endDate)}`;
}

/**
 * Earliest open leave per user overlapping [windowStart, windowEnd], as chip labels.
 * `leaves` may already be range-filtered from the API.
 */
export function buildLeaveChipByUserId(
  leaves: readonly Pick<LeaveRecord, 'userId' | 'startDate' | 'endDate' | 'status'>[],
  windowStart: string,
  windowEnd: string,
): Map<string, string> {
  const byUser = new Map<string, LeaveWindowHit>();
  for (const leave of leaves) {
    if (!leave.userId) continue;
    const hit = findLeaveOverlappingWindow([leave], windowStart, windowEnd);
    if (!hit) continue;
    const prev = byUser.get(leave.userId);
    if (!prev || hit.startDate < prev.startDate) {
      byUser.set(leave.userId, hit);
    }
  }
  const out = new Map<string, string>();
  for (const [userId, hit] of byUser) {
    out.set(userId, formatLeaveChipLabel(hit));
  }
  return out;
}

export const SPLIT_ASSIGN_LEAVE_CONFLICT_TITLE = 'Assignee has leave days before the deadline';

export const SPLIT_ASSIGN_LEAVE_CONFLICT_HINT =
  'Do not assign this part to someone on leave. Pick someone else or add another part.';
