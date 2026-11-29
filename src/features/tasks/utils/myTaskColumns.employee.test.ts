import { describe, expect, it } from 'vitest';
import { ROLES } from '@/config/permissions';
import { getMyTaskColumnKeysForRole, getMyTaskListColumnKeysForRole } from './myTaskColumns';

describe('Employee Project Tasks columns', () => {
  it('uses Assigned by instead of PM Name (edit / full keys)', () => {
    const keys = getMyTaskColumnKeysForRole(ROLES.EMPLOYEE);
    expect(keys).toContain('assignedBy');
    expect(keys).not.toContain('projectManager');
  });

  it('keeps PM Name for PM / CM on full operational keys', () => {
    expect(getMyTaskColumnKeysForRole(ROLES.PM)).toContain('projectManager');
    expect(getMyTaskColumnKeysForRole(ROLES.PM)).not.toContain('assignedBy');
    expect(getMyTaskColumnKeysForRole(ROLES.CREATIVE_MANAGER)).toContain('projectManager');
  });

  it('uses Figma compact list columns with task identity (no separate project/PM cols)', () => {
    const pmList = getMyTaskListColumnKeysForRole(ROLES.PM);
    expect(pmList[0]).toBe('taskName');
    expect(pmList).toContain('staffName');
    expect(pmList).toContain('completion');
    expect(pmList).not.toContain('projectName');
    expect(pmList).not.toContain('projectManager');
    expect(pmList).not.toContain('description');

    const employeeList = getMyTaskListColumnKeysForRole(ROLES.EMPLOYEE);
    expect(employeeList).toContain('assignedBy');
    expect(employeeList).not.toContain('staffName');
  });
});
