import type { StatusPillVariant } from '@/shared/ui/StatusPill/StatusPill';
import { OVERTIME_STATUSES, type OvertimeStatus } from './schemas/overtime.schema';

export const OT_QUERY_KEYS = {
  all: ['overtime'] as const,
  list: (filters: unknown) => ['overtime', 'list', filters] as const,
  pending: ['overtime', 'pending'] as const,
  detail: (id: string) => ['overtime', 'detail', id] as const,
  assignableTasks: (id: string) => ['overtime', 'assignable-tasks', id] as const,
  projectOptions: (fromDate: string, toDate: string) =>
    ['overtime', 'project-options', fromDate, toDate] as const,
  dashboard: (year: number, month: number) => ['overtime', 'dashboard', year, month] as const,
  settings: ['overtime', 'settings'] as const,
};

export const OT_STATUS_LABELS: Record<OvertimeStatus, string> = {
  pending: 'Pending',
  rejected: 'Rejected',
  approved: 'Approved',
  in_progress: 'In progress',
  awaiting_review: 'Awaiting review',
  completed: 'Completed',
};

export const OT_STATUS_VARIANT: Record<OvertimeStatus, StatusPillVariant> = {
  pending: 'pending',
  rejected: 'cancelled',
  approved: 'in-progress',
  in_progress: 'in-progress',
  awaiting_review: 'overdue',
  completed: 'completed',
};

export const OT_STATUS_OPTIONS = OVERTIME_STATUSES.map((value) => ({
  value,
  label: OT_STATUS_LABELS[value],
}));

export const OT_REASON_CATEGORIES = [
  'late_feedbacks',
  'urgent',
  'scope_of_works',
  'internal_dependency_delay',
  'cross_department_delay',
  'technical_issue',
  'holidays',
  'others',
] as const;

export type OtReasonCategory = (typeof OT_REASON_CATEGORIES)[number];

export const OT_REASON_CATEGORY_LABELS: Record<OtReasonCategory, string> = {
  late_feedbacks: 'Late Feedbacks',
  urgent: 'Urgent',
  scope_of_works: 'Scope of Works',
  internal_dependency_delay: 'Internal Dependency Delay',
  cross_department_delay: 'Cross-department Delay',
  technical_issue: 'Technical Issue',
  holidays: 'Holidays',
  others: 'Others',
};

export const OT_REASON_CATEGORY_OPTIONS = OT_REASON_CATEGORIES.map((value) => ({
  value,
  label: OT_REASON_CATEGORY_LABELS[value],
}));

export const formatOtReasonCategories = (
  categories: readonly string[] | null | undefined,
): string => {
  if (!categories?.length) return '';
  return categories
    .map((key) =>
      key in OT_REASON_CATEGORY_LABELS ? OT_REASON_CATEGORY_LABELS[key as OtReasonCategory] : key,
    )
    .join(', ');
};

export type OvertimeEditAccess = {
  status: OvertimeStatus;
  requestedByUserId?: string | null;
  actorUserId?: string | null;
};

/** Edit only while pending, and only by the requester who created the OT. */
export const canEditOvertimeRequest = ({
  status,
  requestedByUserId,
  actorUserId,
}: OvertimeEditAccess): boolean => {
  if (status !== 'pending') return false;
  if (!requestedByUserId || !actorUserId) return false;
  return requestedByUserId === actorUserId;
};

export const overtimeEditDisabledReason = ({
  status,
  requestedByUserId,
  actorUserId,
}: OvertimeEditAccess): string | null => {
  if (status === 'pending') {
    if (requestedByUserId && actorUserId && requestedByUserId !== actorUserId) {
      return 'Only the requester can edit this OT request';
    }
    return null;
  }
  if (status === 'rejected') {
    return 'Rejected OT requests cannot be edited';
  }
  return 'Approved OT requests cannot be edited';
};

export const OT_FILTER_LABELS = {
  search: 'Search',
  searchPlaceholder: 'Search OT staff, projects…',
  status: 'Status',
  statusPlaceholder: 'All statuses',
  project: 'Project',
  projectPlaceholder: 'All projects',
  assignee: 'OT staff',
  assigneePlaceholder: 'All OT staff',
  dateRange: 'Date range',
  export: 'Export Excel',
} as const;

/** Weekday labels for OT date cells. */
export const OT_WEEKDAY_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
