import { ROLE_LABELS, type Role } from '@/config/permissions';
import type { UserStatus } from './schemas/user.schema';

export { ROLE_LABELS };

export const STATUS_LABELS = {
  active: 'Active',
  on_leave: 'On leave',
  inactive: 'Inactive',
  invited: 'Invited',
} as const;

/** Short explanations for Status column tooltip on /users. */
export const STATUS_DESCRIPTIONS = {
  active: 'Working — can be assigned tasks',
  on_leave: 'On leave — can sign in, but cannot take new task assignments',
  inactive: 'Account deactivated',
  invited: 'Invited — not activated yet',
} as const satisfies Record<UserStatus, string>;

export const USER_DEPARTMENTS = ['creative_hcm', 'project', 'creative_ag'] as const;

export type UserDepartment = (typeof USER_DEPARTMENTS)[number];

export const DEPARTMENT_LABELS: Record<UserDepartment, string> = {
  creative_hcm: 'Creative HCM',
  project: 'Project',
  creative_ag: 'Creative AG',
};

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({
  value: value as Role,
  label,
}));

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({
  value: value as UserStatus,
  label,
}));

/**
 * Status choices for the user edit form.
 * Invited is only for newly created accounts — cannot move back to invited.
 */
export const getEditableStatusOptions = (currentStatus: UserStatus) =>
  STATUS_OPTIONS.filter((option) => option.value !== 'invited' || currentStatus === 'invited');

export const DEPARTMENT_OPTIONS = Object.entries(DEPARTMENT_LABELS).map(([value, label]) => ({
  value: value as keyof typeof DEPARTMENT_LABELS,
  label,
}));

/** Default initial password when admin leaves the invite password field blank. */
export const DEFAULT_INVITE_PASSWORD = 'ps123';
