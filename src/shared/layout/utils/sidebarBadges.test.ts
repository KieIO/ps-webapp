import { describe, expect, it } from 'vitest';
import { ROLES } from '@/config/permissions';
import type { Project } from '@/features/projects/schemas/project.schema';
import type { MyTask } from '@/features/tasks/schemas/task.schema';
import {
  SIDEBAR_BADGE_TOOLTIPS,
  countCreativeQueueBadge,
  countProjectsNeedingEvaluation,
  countUnconfirmedProjects,
  countUnconfirmedStaffTasks,
  creativeQueueBadgeTooltip,
} from './sidebarBadges';

const project = (overrides: Partial<Project>): Project =>
  ({
    id: 'p1',
    status: 'in_progress',
    evaluation: '',
    archivedAt: undefined,
    ...overrides,
  }) as Project;

const task = (overrides: Partial<MyTask>): MyTask =>
  ({
    id: 't1',
    taskCategory: 'project',
    staffConfirmation: 'not_updated',
    staff: [{ userId: 'u-staff', name: 'Staff', code: 'ST01' }],
    creativeManager: null,
    pipelineStage: undefined,
    department: 'project',
    ...overrides,
  }) as MyTask;

describe('sidebarBadges', () => {
  it('counts finished projects missing evaluation', () => {
    expect(
      countProjectsNeedingEvaluation([
        project({ id: '1', status: 'finish', evaluation: '' }),
        project({ id: '2', status: 'finish', evaluation: '4' }),
        project({ id: '3', status: 'finish', evaluation: '  ', archivedAt: '2026-01-01' }),
        project({ id: '4', status: 'in_progress', evaluation: '' }),
      ]),
    ).toBe(1);
  });

  it('counts not_updated active projects', () => {
    expect(
      countUnconfirmedProjects([
        project({ id: '1', status: 'not_updated' }),
        project({ id: '2', status: 'not_updated', archivedAt: '2026-01-01' }),
        project({ id: '3', status: 'in_progress' }),
      ]),
    ).toBe(1);
  });

  it('counts staff unconfirmed assigned tasks only', () => {
    expect(
      countUnconfirmedStaffTasks(
        [
          task({ id: 'a', staffConfirmation: 'not_updated' }),
          task({ id: 'b', staffConfirmation: 'confirmed' }),
          task({
            id: 'c',
            staffConfirmation: 'not_updated',
            staff: [{ userId: 'other', name: 'Other', code: 'OT01' }],
          }),
        ],
        ROLES.EMPLOYEE,
        'u-staff',
      ),
    ).toBe(1);
  });

  it('counts CH/CM creative queue actionable items via pipeline helpers', () => {
    const awaitingCh = task({
      id: 'ch',
      department: 'creative',
      pipelineStage: 'awaiting_ch',
      staff: [],
    });
    const awaitingCm = task({
      id: 'cm',
      department: 'creative',
      pipelineStage: 'awaiting_cm',
      staff: [{ userId: 'u-cm', name: 'CM', code: 'CM01' }],
      creativeManager: { userId: 'u-cm', name: 'CM', code: 'CM01' },
    });

    expect(countCreativeQueueBadge([awaitingCh, awaitingCm], ROLES.CREATIVE_HEAD, 'u-ch')).toBe(1);
    expect(countCreativeQueueBadge([awaitingCh, awaitingCm], ROLES.CREATIVE_MANAGER, 'u-cm')).toBe(
      1,
    );
    expect(countCreativeQueueBadge([awaitingCh, awaitingCm], ROLES.PM, 'u-pm')).toBe(0);
  });

  it('resolves creative queue tooltip by role', () => {
    expect(creativeQueueBadgeTooltip(ROLES.CREATIVE_HEAD)).toBe(
      SIDEBAR_BADGE_TOOLTIPS.creativeQueueCh,
    );
    expect(creativeQueueBadgeTooltip(ROLES.CREATIVE_MANAGER)).toBe(
      SIDEBAR_BADGE_TOOLTIPS.creativeQueueCm,
    );
  });
});
