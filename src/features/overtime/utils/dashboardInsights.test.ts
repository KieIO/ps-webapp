import { describe, expect, it } from 'vitest';
import type { OvertimeRecord } from '../schemas/overtime.schema';
import {
  aggregateHoursByReason,
  aggregateTopPeople,
  aggregateWeeklyHours,
  formatWeeklyChartSubtitle,
} from './dashboardInsights';

const baseRecord = {
  id: '1',
  project: { id: 'p1', code: 'P1', name: 'Project' },
  assignee: { userId: 'u1', code: 'E1', name: 'Dev' },
  requestedBy: { userId: 'u2', code: 'A1', name: 'Admin' },
  startTime: '01:00',
  endTime: '03:00',
  reason: '',
  reasonCategories: [] as string[],
  actualHours: null,
  createdAt: '2026-10-01T00:00:00Z',
  updatedAt: '2026-10-01T00:00:00Z',
} as unknown as OvertimeRecord;

describe('dashboardInsights', () => {
  it('aggregates weekly pending and approved hours', () => {
    const records: OvertimeRecord[] = [
      {
        ...baseRecord,
        id: 'a',
        otDate: '2026-10-06',
        status: 'pending',
        estimatedHours: 2,
      },
      {
        ...baseRecord,
        id: 'b',
        otDate: '2026-10-07',
        status: 'approved',
        estimatedHours: 1,
      },
    ];

    const weeks = aggregateWeeklyHours(records, 2026, 10);
    expect(weeks.length).toBeGreaterThan(0);
    const totalPending = weeks.reduce((sum, week) => sum + week.pendingHours, 0);
    const totalApproved = weeks.reduce((sum, week) => sum + week.approvedHours, 0);
    expect(totalPending).toBe(2);
    expect(totalApproved).toBe(1);
  });

  it('aggregates reason hours with percentage', () => {
    const records: OvertimeRecord[] = [
      {
        ...baseRecord,
        id: 'a',
        otDate: '2026-10-01',
        status: 'pending',
        estimatedHours: 2,
        reasonCategories: ['internal_dependency_delay'],
      },
      {
        ...baseRecord,
        id: 'b',
        otDate: '2026-10-02',
        status: 'pending',
        estimatedHours: 2,
        reasonCategories: ['urgent', 'scope_of_works'],
      },
    ];

    const { rows, totalHours } = aggregateHoursByReason(records);
    expect(totalHours).toBe(4);
    expect(rows[0]?.percent).toBe(50);
    expect(rows).toHaveLength(3);
  });

  it('formats weekly chart subtitle', () => {
    expect(formatWeeklyChartSubtitle(2026, 10, 0, 4)).toContain('chưa có giờ được duyệt');
    expect(formatWeeklyChartSubtitle(2026, 10, 0, 4)).toContain('4 giờ đang chờ duyệt');
  });

  it('ranks top people including pending OT', () => {
    const records: OvertimeRecord[] = [
      {
        ...baseRecord,
        id: 'a',
        otDate: '2026-10-01',
        status: 'pending',
        estimatedHours: 2,
        assignee: { userId: 'u1', code: 'E1', name: 'Dev Employee' },
      },
      {
        ...baseRecord,
        id: 'b',
        otDate: '2026-10-02',
        status: 'pending',
        estimatedHours: 1,
        assignee: { userId: 'u2', code: 'E2', name: 'Thanh Vinh' },
      },
    ];

    const top = aggregateTopPeople(records, 8);
    expect(top[0]?.name).toBe('Dev Employee');
    expect(top[0]?.hours).toBe(2);
    expect(top).toHaveLength(2);
  });
});
