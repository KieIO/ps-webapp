import { describe, expect, it } from 'vitest';
import { PERMISSIONS, ROLES } from '@/config/permissions';
import {
  canEditProjectMeta,
  isPmLimitedProjectFieldEditor,
  requiresProjectStatusChangeReason,
} from './projectEditAuth';

describe('isPmLimitedProjectFieldEditor', () => {
  it('is true only for PM', () => {
    expect(isPmLimitedProjectFieldEditor(ROLES.PM)).toBe(true);
    expect(isPmLimitedProjectFieldEditor(ROLES.HEAD)).toBe(false);
    expect(isPmLimitedProjectFieldEditor(ROLES.ADMIN)).toBe(false);
    expect(isPmLimitedProjectFieldEditor(undefined)).toBe(false);
  });
});

describe('EVALUATE_PROJECT defaults', () => {
  it('grants Head and Admin only', () => {
    expect(PERMISSIONS.EVALUATE_PROJECT).toEqual([ROLES.HEAD, ROLES.ADMIN]);
  });
});

describe('canEditProjectMeta', () => {
  const base = {
    status: 'in_progress' as const,
    archivedAt: undefined as string | undefined,
    createdById: 'usr-creator',
  };

  it('allows Admin and PM on finish/cancel; locks Head', () => {
    expect(canEditProjectMeta({ ...base, status: 'finish' }, ROLES.ADMIN, 'anyone')).toBe(true);
    expect(canEditProjectMeta({ ...base, status: 'cancel' }, ROLES.ADMIN, 'anyone')).toBe(true);
    expect(canEditProjectMeta({ ...base, status: 'finish' }, ROLES.PM, 'anyone')).toBe(true);
    expect(canEditProjectMeta({ ...base, status: 'cancel' }, ROLES.PM, 'anyone')).toBe(true);
    expect(canEditProjectMeta({ ...base, status: 'finish' }, ROLES.HEAD, 'anyone')).toBe(false);
    expect(canEditProjectMeta({ ...base, status: 'finish' }, ROLES.EMPLOYEE, 'usr-creator')).toBe(
      false,
    );
  });

  it('keeps archived locked even for Admin', () => {
    expect(
      canEditProjectMeta({ ...base, archivedAt: '2026-01-01T00:00:00Z' }, ROLES.ADMIN, 'anyone'),
    ).toBe(false);
  });

  it('allows PM and Head on active projects (PM field-limited in Update/UI)', () => {
    expect(canEditProjectMeta(base, ROLES.PM, 'anyone')).toBe(true);
    expect(canEditProjectMeta(base, ROLES.HEAD, 'anyone')).toBe(true);
    expect(canEditProjectMeta(base, ROLES.EMPLOYEE, 'usr-creator')).toBe(true);
    expect(canEditProjectMeta(base, ROLES.EMPLOYEE, 'other')).toBe(false);
  });
});

describe('requiresProjectStatusChangeReason', () => {
  it('requires reason when cancelling a project from any other status', () => {
    expect(requiresProjectStatusChangeReason('not_updated', 'cancel')).toBe(true);
    expect(requiresProjectStatusChangeReason('in_progress', 'cancel')).toBe(true);
    expect(requiresProjectStatusChangeReason('finish', 'cancel')).toBe(true);
    expect(requiresProjectStatusChangeReason('cancel', 'cancel')).toBe(false);
  });

  it('requires reason when reopening finish → in_progress', () => {
    expect(requiresProjectStatusChangeReason('finish', 'in_progress')).toBe(true);
  });

  it('does not require reason for other transitions or unchanged status', () => {
    expect(requiresProjectStatusChangeReason('not_updated', 'in_progress')).toBe(false);
    expect(requiresProjectStatusChangeReason('in_progress', 'finish')).toBe(false);
    expect(requiresProjectStatusChangeReason('in_progress', 'in_progress')).toBe(false);
    expect(requiresProjectStatusChangeReason('cancel', 'in_progress')).toBe(false);
  });
});
