import { describe, expect, it } from 'vitest';
import { ROLES } from '@/config/permissions';
import { projectNamesForCreateTask } from './createTaskProjectOptions';

const catalog = [{ name: 'Christmas' }, { name: 'BPI Strategie' }, { name: 'Income Flight' }];

describe('projectNamesForCreateTask', () => {
  it('keeps catalog + historic names for admin', () => {
    expect(
      projectNamesForCreateTask({
        user: { id: 'admin-1', role: ROLES.ADMIN },
        catalogProjects: catalog,
        historicNames: ['Legacy Free Text', 'Christmas'],
      }),
    ).toEqual(['BPI Strategie', 'Christmas', 'Income Flight', 'Legacy Free Text']);
  });

  it('uses catalog only for PM and ignores historic names from other PMs', () => {
    expect(
      projectNamesForCreateTask({
        user: { id: 'pm-cuong', name: 'Le Minh Cuong', role: ROLES.PM },
        // Projects list API already returns only this PM's projects.
        catalogProjects: [{ name: 'Christmas' }],
        historicNames: ['BPI Strategie', 'Christmas', 'Income Flight', 'Legacy Free Text'],
      }),
    ).toEqual(['Christmas']);
  });
});
