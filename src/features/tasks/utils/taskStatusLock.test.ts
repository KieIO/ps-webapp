import { describe, expect, it } from 'vitest';
import { ROLES } from '@/config/permissions';
import {
  canCancelTask,
  canChangeTaskStatus,
  canDeleteTask,
  canEditTask,
  canEditTaskMeta,
  canOpenTaskMetaEdit,
  TASK_META_EDIT_STATUS_LOCKED_MESSAGE,
} from './taskStatusLock';

describe('canChangeTaskStatus', () => {
  const assigned = {
    staffConfirmation: 'not_updated' as const,
    staff: [{ code: 'E1', name: 'Emp', userId: 'usr-emp' }],
  };
  const unassigned = {
    staffConfirmation: 'not_updated' as const,
    staff: [] as { code: string; name: string; userId?: string }[],
  };
  const splitParentOwnedByCm = {
    staffConfirmation: 'finished' as const,
    // Split parents often display child staff while CM remains the parked assignee.
    staff: [{ code: 'E1', name: 'Emp', userId: 'usr-emp' }],
    creativeManager: { code: 'CM', name: 'Hoan Thong', userId: 'usr-cm' },
    pipelineStage: 'split' as const,
  };
  const splitChildOwnedByCm = {
    ...splitParentOwnedByCm,
    parentTaskId: 'parent-1',
    taskKind: 'split' as const,
    pipelineStage: 'assigned_staff' as const,
  };

  it('allows assignee staff; blocks PM/Head when staff is assigned', () => {
    expect(canChangeTaskStatus(assigned, ROLES.EMPLOYEE, 'usr-emp')).toBe(true);
    expect(canChangeTaskStatus(assigned, ROLES.PM, 'usr-pm')).toBe(false);
    expect(canChangeTaskStatus(assigned, ROLES.HEAD, 'usr-head')).toBe(false);
    expect(canChangeTaskStatus(assigned, ROLES.ADMIN, 'usr-admin')).toBe(true);
  });

  it('allows owning CM on Creative parent/handoff; blocks on split children', () => {
    expect(canChangeTaskStatus(splitParentOwnedByCm, ROLES.CREATIVE_MANAGER, 'usr-cm')).toBe(true);
    expect(canChangeTaskStatus(splitParentOwnedByCm, ROLES.CREATIVE_MANAGER, 'other-cm')).toBe(
      false,
    );
    expect(canChangeTaskStatus(splitChildOwnedByCm, ROLES.CREATIVE_MANAGER, 'usr-cm')).toBe(false);
    expect(canChangeTaskStatus(splitChildOwnedByCm, ROLES.EMPLOYEE, 'usr-emp')).toBe(true);
  });

  it('allows status change when no assignee yet', () => {
    expect(canChangeTaskStatus(unassigned, ROLES.PM, 'usr-pm')).toBe(true);
  });

  it('locks cancelled for non-admin', () => {
    const cancelled = { ...assigned, staffConfirmation: 'cancelled' as const };
    expect(canChangeTaskStatus(cancelled, ROLES.EMPLOYEE, 'usr-emp')).toBe(false);
    expect(canChangeTaskStatus(cancelled, ROLES.CREATIVE_MANAGER, 'usr-cm')).toBe(false);
    expect(canChangeTaskStatus(cancelled, ROLES.ADMIN, 'usr-admin')).toBe(true);
  });
});

describe('canEditTaskMeta', () => {
  const base = {
    staffConfirmation: 'confirmed' as const,
    createdById: 'usr-creator',
  };

  it('allows Admin, Head, PM, and creator after confirm', () => {
    expect(canEditTaskMeta(base, ROLES.ADMIN, 'anyone')).toBe(true);
    expect(canEditTaskMeta(base, ROLES.HEAD, 'anyone')).toBe(true);
    expect(canEditTaskMeta(base, ROLES.PM, 'usr-creator')).toBe(true);
    expect(canEditTaskMeta(base, ROLES.PM, 'other')).toBe(true);
  });

  it('allows Admin on finished/cancelled; locks other roles', () => {
    expect(canEditTaskMeta({ ...base, staffConfirmation: 'finished' }, ROLES.ADMIN, 'anyone')).toBe(
      true,
    );
    expect(
      canEditTaskMeta({ ...base, staffConfirmation: 'cancelled' }, ROLES.ADMIN, 'anyone'),
    ).toBe(true);
    expect(
      canEditTaskMeta({ ...base, staffConfirmation: 'finished' }, ROLES.PM, 'usr-creator'),
    ).toBe(false);
  });

  it('allows creator CH when not Admin/Head/PM', () => {
    expect(canEditTaskMeta(base, ROLES.CREATIVE_HEAD, 'usr-creator')).toBe(true);
    expect(canEditTaskMeta(base, ROLES.CREATIVE_HEAD, 'other')).toBe(false);
  });
});

describe('canOpenTaskMetaEdit', () => {
  const base = {
    staffConfirmation: 'confirmed' as const,
    createdById: 'usr-creator',
  };

  it('still opens for PM/Head/creator when finished (read-only)', () => {
    const finished = { ...base, staffConfirmation: 'finished' as const };
    expect(canOpenTaskMetaEdit(finished, ROLES.PM, 'other')).toBe(true);
    expect(canOpenTaskMetaEdit(finished, ROLES.HEAD, 'anyone')).toBe(true);
    expect(canOpenTaskMetaEdit(finished, ROLES.CREATIVE_HEAD, 'usr-creator')).toBe(true);
    expect(canOpenTaskMetaEdit(finished, ROLES.CREATIVE_HEAD, 'other')).toBe(false);
    expect(canOpenTaskMetaEdit(finished, ROLES.EMPLOYEE, 'usr-creator')).toBe(true);
  });

  it('describes status lock for banners', () => {
    expect(TASK_META_EDIT_STATUS_LOCKED_MESSAGE('finished')).toContain('Completed');
    expect(TASK_META_EDIT_STATUS_LOCKED_MESSAGE('cancelled')).toContain('Cancelled');
  });
});

describe('canEditTask (legacy role-only)', () => {
  it('denies employees and creative managers', () => {
    expect(canEditTask(ROLES.EMPLOYEE)).toBe(false);
    expect(canEditTask(ROLES.CREATIVE_MANAGER)).toBe(false);
  });

  it('allows PM and above (except CM)', () => {
    expect(canEditTask(ROLES.PM)).toBe(true);
    expect(canEditTask(ROLES.CREATIVE_HEAD)).toBe(true);
    expect(canEditTask(ROLES.HEAD)).toBe(true);
    expect(canEditTask(ROLES.ADMIN)).toBe(true);
  });
});

describe('canDeleteTask', () => {
  it('denies employees and creative managers', () => {
    expect(canDeleteTask(ROLES.EMPLOYEE)).toBe(false);
    expect(canDeleteTask(ROLES.CREATIVE_MANAGER)).toBe(false);
  });

  it('allows PM and above (except CM)', () => {
    expect(canDeleteTask(ROLES.PM)).toBe(true);
    expect(canDeleteTask(ROLES.CREATIVE_HEAD)).toBe(true);
    expect(canDeleteTask(ROLES.ADMIN)).toBe(true);
  });
});

describe('canCancelTask', () => {
  it('denies employees', () => {
    expect(canCancelTask(ROLES.EMPLOYEE)).toBe(false);
  });
});
