import { describe, expect, it } from 'vitest';
import { ROLES } from '@/config/permissions';
import { getEditTaskFieldsForRole, requiresStaffOnGenericEdit } from './editTaskFields';

describe('getEditTaskFieldsForRole', () => {
  it('never puts evaluation fields in Edit modal for PM (even when cannot evaluate yet)', () => {
    const whenBlocked = getEditTaskFieldsForRole(ROLES.PM, false);
    const whenAllowed = getEditTaskFieldsForRole(ROLES.PM, true);
    expect(whenBlocked.has('completion')).toBe(false);
    expect(whenBlocked.has('evaluation')).toBe(false);
    expect(whenBlocked.has('pmNote')).toBe(false);
    expect(whenAllowed.has('completion')).toBe(false);
    expect(whenAllowed.has('quantity')).toBe(true);
  });
});

describe('requiresStaffOnGenericEdit', () => {
  it('requires staff for normal project tasks', () => {
    expect(requiresStaffOnGenericEdit({ taskCategory: 'project', department: 'project' })).toBe(
      true,
    );
  });

  it('does not require staff for creative department / handoff tasks', () => {
    expect(requiresStaffOnGenericEdit({ taskCategory: 'project', department: 'creative' })).toBe(
      false,
    );
    expect(
      requiresStaffOnGenericEdit({
        taskCategory: 'project',
        assignDirection: 'creative_department',
      }),
    ).toBe(false);
    expect(requiresStaffOnGenericEdit({ taskCategory: 'project', workflowKind: 'creative' })).toBe(
      false,
    );
  });

  it('does not require staff for non-project tasks', () => {
    expect(requiresStaffOnGenericEdit({ taskCategory: 'non_project' })).toBe(false);
  });
});
