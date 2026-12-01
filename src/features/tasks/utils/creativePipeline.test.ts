import { describe, expect, it } from 'vitest';
import { ROLES } from '@/config/permissions';
import type { CreateMyTaskRequest, MyTask, TaskAssignee } from '../schemas/task.schema';
import {
  applyCreativeDeclineRollback,
  applyCreativeRehandToCH,
  canChangeCreativeLevelRole,
  canChRefuseCreativeHandoff,
  canCmRefuseCreativeAssignment,
  canEditCreativePipelineTask,
  canEditSplitChildQuantities,
  canEditSplitParentTotal,
  canOpenCreativePipelineEdit,
  canReassignCreativeManager,
  canReassignCreativeStaff,
  canRehandCreativeToCH,
  canStaffConfirmOrDeclineCreative,
  countActionableQueueItems,
  countsTowardQuantityAggregates,
  filterCreativeManagers,
  filterCreativeQueue,
  filterAssignableExecutorsForDepartmentPool,
  filterCreativeStaff,
  filterProjectAssignableExecutors,
  getAssigneeWorkload,
  isCreativeLevelLockedByStaffConfirm,
  needsChBrief,
  pipelineAssigneeLabel,
  queueActionLabel,
  resolveCreateBriefOwner,
  resolveCreatePipelineStage,
  resolveCreativeAssignMode,
  getCreativeSplitSubtasks,
  inferParentTaskCodeFromSplit,
  isSplitChildQuantityLocked,
  pickPrimaryEditableSplitChild,
  resolveWholeAssignStaff,
  parseCreativeCmQueueFrame,
  parseCreativeQueueView,
  resolveCreativeDetailPipelineAction,
  resolveCreativeQueueStatusDisplay,
  shouldUseCreativePipelineEditDrawer,
} from './creativePipeline';

describe('creative queue URL tab params', () => {
  it('parses CM frame from query (default intake)', () => {
    expect(parseCreativeCmQueueFrame(null)).toBe('intake');
    expect(parseCreativeCmQueueFrame('intake')).toBe('intake');
    expect(parseCreativeCmQueueFrame('execution')).toBe('execution');
    expect(parseCreativeCmQueueFrame('other')).toBe('intake');
  });

  it('parses queue view with role default', () => {
    expect(parseCreativeQueueView(null, ROLES.CREATIVE_MANAGER)).toBe('cm');
    expect(parseCreativeQueueView(null, ROLES.CREATIVE_HEAD)).toBe('ch');
    expect(parseCreativeQueueView('cm', ROLES.ADMIN)).toBe('cm');
    expect(parseCreativeQueueView('ch', ROLES.ADMIN)).toBe('ch');
  });
});

const assignee = (overrides: Partial<TaskAssignee>): TaskAssignee => ({
  code: 'PO.001',
  name: 'Person',
  ...overrides,
});

const task = (overrides: Partial<MyTask>): MyTask =>
  ({
    id: 't1',
    taskCategory: 'project',
    taskCode: 'T-1',
    projectName: 'CRM',
    projectManager: { code: 'PM', name: 'Long' },
    taskName: 'Banner',
    level: 2,
    quantity: 1,
    date: '2026-05-14T00:00:00.000Z',
    description: 'Brief',
    staff: [],
    department: 'creative',
    designThinking: 2,
    technical: 2,
    contentProcessing: 2,
    additionalFactors: '',
    pmEvaluation: '',
    pmNote: '',
    staffConfirmation: 'not_updated',
    staffNote: '',
    urgency: 'auto',
    ...overrides,
  }) as MyTask;

const payload = (overrides: Partial<CreateMyTaskRequest> = {}): CreateMyTaskRequest =>
  ({
    taskCategory: 'project',
    projectName: 'CRM',
    projectManager: { code: 'PM', name: 'Long' },
    taskName: 'Banner',
    level: 2,
    quantity: 1,
    date: '2026-05-14T00:00:00.000Z',
    description: 'Brief',
    department: 'creative',
    designThinking: 2,
    technical: 2,
    contentProcessing: 2,
    additionalFactors: '',
    staff: [],
    staffConfirmation: 'not_updated',
    staffNote: '',
    urgency: 'auto',
    workflowKind: 'project',
    assignDirection: 'creative_department',
    ...overrides,
  }) as CreateMyTaskRequest;

describe('creativePipeline helpers', () => {
  it('sets awaiting_ch and PM brief owner on project handoff', () => {
    const created = payload();
    expect(resolveCreatePipelineStage(created)).toBe('awaiting_ch');
    expect(resolveCreateBriefOwner(created)).toBe('pm');
  });

  it('sets CH as brief owner on creative workflow', () => {
    const created = payload({ workflowKind: 'creative', description: '' });
    expect(resolveCreatePipelineStage(created)).toBe('awaiting_ch');
    expect(resolveCreateBriefOwner(created)).toBe('ch');
  });

  it('flags creative-origin tasks without a brief', () => {
    expect(needsChBrief(task({ briefOwner: 'ch', description: '  ' }))).toBe(true);
    expect(needsChBrief(task({ briefOwner: 'pm', description: 'Filled' }))).toBe(false);
  });

  it('CH board lists full pipeline including assigned and split; excludes subtasks', () => {
    const items = [
      task({ id: 'a', pipelineStage: 'awaiting_ch', date: '2026-05-16T00:00:00.000Z' }),
      task({
        id: 'b',
        pipelineStage: 'awaiting_cm',
        date: '2026-05-15T00:00:00.000Z',
        staff: [assignee({ userId: 'dev-cm' })],
      }),
      task({ id: 'c', pipelineStage: 'assigned_staff', date: '2026-05-14T00:00:00.000Z' }),
      task({ id: 's', pipelineStage: 'split', date: '2026-05-13T00:00:00.000Z' }),
      task({ id: 'd', pipelineStage: 'awaiting_ch', parentTaskId: 'a' }),
      task({ id: 'proj', department: 'project', pipelineStage: 'awaiting_ch' }),
      task({ id: 'np', taskCategory: 'non_project', pipelineStage: 'awaiting_ch' }),
    ];
    expect(
      filterCreativeQueue(items, 'ch', 'dev-creative_head', ROLES.CREATIVE_HEAD).map(
        (item) => item.id,
      ),
    ).toEqual(['a', 'b', 'c', 's']);
  });

  it('sorts queue with actionable first then most recently updated', () => {
    const items = [
      task({
        id: 'old-assigned',
        pipelineStage: 'assigned_staff',
        date: '2026-05-20T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
      }),
      task({
        id: 'fresh-split',
        pipelineStage: 'split',
        date: '2026-05-10T00:00:00.000Z',
        updatedAt: '2026-08-25T12:00:00.000Z',
      }),
      task({
        id: 'await-ch',
        pipelineStage: 'awaiting_ch',
        date: '2026-05-01T00:00:00.000Z',
        updatedAt: '2026-05-01T00:00:00.000Z',
      }),
      task({
        id: 'recent-assigned',
        pipelineStage: 'assigned_staff',
        date: '2026-05-05T00:00:00.000Z',
        updatedAt: '2026-08-25T11:00:00.000Z',
      }),
    ];
    expect(
      filterCreativeQueue(items, 'ch', 'dev-ch', ROLES.CREATIVE_HEAD).map((item) => item.id),
    ).toEqual(['await-ch', 'fresh-split', 'recent-assigned', 'old-assigned']);
  });

  it('infers awaiting_ch from creative department + empty staff (live API)', () => {
    const items = [
      task({
        id: 'live',
        department: 'creative',
        staff: [],
        description: 'Brief from PM',
        pipelineStage: undefined,
      }),
    ];
    expect(
      filterCreativeQueue(items, 'ch', 'dev-creative_head', ROLES.CREATIVE_HEAD).map(
        (item) => item.id,
      ),
    ).toEqual(['live']);
    expect(needsChBrief(items[0])).toBe(false);
  });

  it('CM intake frame only shows awaiting_cm tasks assigned to that CM', () => {
    const cm = 'dev-creative_manager';
    const items = [
      task({
        id: 'await-mine',
        pipelineStage: 'awaiting_cm',
        staff: [assignee({ userId: cm })],
      }),
      task({
        id: 'await-other',
        pipelineStage: 'awaiting_cm',
        staff: [assignee({ userId: 'usr-cm-yen' })],
      }),
      task({
        id: 'done-mine',
        pipelineStage: 'assigned_staff',
        creativeManager: assignee({ userId: cm, name: 'Me' }),
        staff: [assignee({ userId: 'staff-1' })],
      }),
      task({
        id: 'split-mine',
        pipelineStage: 'split',
        creativeManager: assignee({ userId: cm, name: 'Me' }),
        staff: [assignee({ userId: cm })],
      }),
      task({ id: 'still-ch', pipelineStage: 'awaiting_ch' }),
    ];
    expect(
      filterCreativeQueue(items, 'cm', cm, ROLES.CREATIVE_MANAGER, 'intake').map((item) => item.id),
    ).toEqual(['await-mine']);
  });

  it('CM execution frame shows assigned_staff / split parents only (no task nhỏ)', () => {
    const cm = 'dev-creative_manager';
    const items = [
      task({
        id: 'await-mine',
        pipelineStage: 'awaiting_cm',
        staff: [assignee({ userId: cm })],
      }),
      task({
        id: 'done-mine',
        pipelineStage: 'assigned_staff',
        creativeManager: assignee({ userId: cm, name: 'Me' }),
        staff: [assignee({ userId: 'staff-1' })],
      }),
      task({
        id: 'done-other',
        pipelineStage: 'assigned_staff',
        creativeManager: assignee({ userId: 'usr-cm-yen', name: 'Other' }),
        staff: [assignee({ userId: 'staff-2' })],
      }),
      task({
        id: 'split-mine',
        pipelineStage: 'split',
        creativeManager: assignee({ userId: cm, name: 'Me' }),
        staff: [assignee({ userId: cm })],
      }),
      task({
        id: 'child-mine',
        parentTaskId: 'split-mine',
        taskKind: 'split',
        pipelineStage: 'assigned_staff',
        creativeManager: assignee({ userId: cm, name: 'Me' }),
        staff: [assignee({ userId: 'staff-1' })],
      }),
    ];
    expect(
      filterCreativeQueue(items, 'cm', cm, ROLES.CREATIVE_MANAGER, 'execution').map(
        (item) => item.id,
      ),
    ).toEqual(['await-mine', 'done-mine', 'split-mine']);
  });

  it('CM execution sorts parents by family recency without listing children', () => {
    const cm = 'dev-creative_manager';
    const cmRef = assignee({ userId: cm, name: 'Me' });
    const items = [
      task({
        id: 'whole-fresh',
        taskCode: 'PO.020-OTHER-001',
        pipelineStage: 'assigned_staff',
        creativeManager: cmRef,
        staff: [assignee({ userId: 'staff-x' })],
        updatedAt: '2026-11-07T12:00:00.000Z',
      }),
      task({
        id: 'child-s2',
        parentTaskId: 'parent-split',
        taskKind: 'split',
        taskCode: 'PO.020-CHRISTMA-001-S2',
        pipelineStage: 'assigned_staff',
        creativeManager: cmRef,
        staff: [assignee({ userId: 'staff-2' })],
        updatedAt: '2026-11-07T11:50:00.000Z',
      }),
      task({
        id: 'parent-split',
        taskCode: 'PO.020-CHRISTMA-001',
        pipelineStage: 'split',
        creativeManager: cmRef,
        staff: [cmRef],
        updatedAt: '2026-11-07T10:00:00.000Z',
      }),
      task({
        id: 'child-s1',
        parentTaskId: 'parent-split',
        taskKind: 'split',
        taskCode: 'PO.020-CHRISTMA-001-S1',
        pipelineStage: 'assigned_staff',
        creativeManager: cmRef,
        staff: [assignee({ userId: 'staff-1' })],
        updatedAt: '2026-11-07T11:40:00.000Z',
      }),
    ];
    expect(
      filterCreativeQueue(items, 'cm', cm, ROLES.CREATIVE_MANAGER, 'execution').map(
        (item) => item.id,
      ),
    ).toEqual(['whole-fresh', 'parent-split']);
  });

  it('Admin CM intake sees awaiting_cm; execution sees staff work', () => {
    const items = [
      task({ id: 'ch', pipelineStage: 'awaiting_ch' }),
      task({
        id: 'cm1',
        pipelineStage: 'awaiting_cm',
        staff: [assignee({ userId: 'cm-a' })],
      }),
      task({
        id: 'cm2',
        pipelineStage: 'assigned_staff',
        creativeManager: assignee({ userId: 'cm-b' }),
        staff: [assignee({ userId: 'staff' })],
      }),
    ];
    expect(
      filterCreativeQueue(items, 'cm', 'admin', ROLES.ADMIN, 'intake').map((item) => item.id),
    ).toEqual(['cm1']);
    expect(
      filterCreativeQueue(items, 'cm', 'admin', ROLES.ADMIN, 'execution').map((item) => item.id),
    ).toEqual(['cm1', 'cm2']);
  });

  it('PM CM intake sees awaiting_cm; execution sees staff work', () => {
    const items = [
      task({ id: 'ch', pipelineStage: 'awaiting_ch' }),
      task({
        id: 'cm1',
        pipelineStage: 'awaiting_cm',
        staff: [assignee({ userId: 'cm-a' })],
      }),
      task({
        id: 'cm2',
        pipelineStage: 'assigned_staff',
        creativeManager: assignee({ userId: 'cm-b' }),
        staff: [assignee({ userId: 'staff' })],
      }),
    ];
    expect(
      filterCreativeQueue(items, 'cm', 'pm-1', ROLES.PM, 'intake').map((item) => item.id),
    ).toEqual(['cm1']);
    expect(
      filterCreativeQueue(items, 'cm', 'pm-1', ROLES.PM, 'execution').map((item) => item.id),
    ).toEqual(['cm1', 'cm2']);
  });

  it('CM with missing userId sees an empty board', () => {
    const items = [
      task({
        id: 'mine',
        pipelineStage: 'awaiting_cm',
        staff: [assignee({ userId: 'dev-creative_manager' })],
      }),
    ];
    expect(filterCreativeQueue(items, 'cm', undefined, ROLES.CREATIVE_MANAGER)).toEqual([]);
  });

  it('counts only actionable items (banner), not full board size', () => {
    const items = [
      task({ id: 'a', pipelineStage: 'awaiting_ch' }),
      task({ id: 'b', pipelineStage: 'awaiting_cm' }),
      task({ id: 'c', pipelineStage: 'assigned_staff' }),
    ];
    expect(countActionableQueueItems(items, 'ch', 'dev-ch', ROLES.CREATIVE_HEAD)).toBe(1);
    expect(
      countActionableQueueItems(
        [
          task({
            id: 'mine',
            pipelineStage: 'awaiting_cm',
            staff: [assignee({ userId: 'cm-1' })],
          }),
          task({
            id: 'done',
            pipelineStage: 'assigned_staff',
            creativeManager: assignee({ userId: 'cm-1' }),
            staff: [assignee({ userId: 'staff' })],
          }),
        ],
        'cm',
        'cm-1',
        ROLES.CREATIVE_MANAGER,
        'intake',
      ),
    ).toBe(1);
  });

  it('separates CM pickers from creative staff', () => {
    const options = [
      assignee({ userId: 'cm', role: ROLES.CREATIVE_MANAGER, department: 'creative_hcm' }),
      assignee({ userId: 'ch', role: ROLES.CREATIVE_HEAD, department: 'creative_hcm' }),
      assignee({ userId: 'admin', role: ROLES.ADMIN, department: 'creative_hcm' }),
      assignee({ userId: 'staff', role: ROLES.EMPLOYEE, department: 'creative_hcm' }),
      assignee({ userId: 'proj', role: ROLES.EMPLOYEE, department: 'project' }),
      assignee({ userId: 'head', role: ROLES.HEAD, department: 'project' }),
      assignee({ userId: 'pm', role: ROLES.PM, department: 'project' }),
    ];
    expect(filterCreativeManagers(options).map((item) => item.userId)).toEqual(['cm']);
    expect(filterCreativeStaff(options).map((item) => item.userId)).toEqual(['staff']);
    expect(filterProjectAssignableExecutors(options).map((item) => item.userId)).toEqual([
      'proj',
      'pm',
    ]);
    expect(
      filterAssignableExecutorsForDepartmentPool(options, 'creative', ROLES.ADMIN, 'admin').map(
        (item) => item.userId,
      ),
    ).toEqual(['cm', 'staff']);
    expect(
      filterAssignableExecutorsForDepartmentPool(
        options,
        'creative',
        ROLES.CREATIVE_MANAGER,
        'cm',
      ).map((item) => item.userId),
    ).toEqual(['cm', 'staff']);
    expect(
      filterAssignableExecutorsForDepartmentPool(options, 'project', ROLES.ADMIN, 'admin').map(
        (item) => item.userId,
      ),
    ).toEqual(['proj', 'pm']);
  });

  it('shows Chưa giao Staff for unassigned split children', () => {
    expect(
      resolveCreativeQueueStatusDisplay(
        task({
          parentTaskId: 'parent',
          taskKind: 'split',
          pipelineStage: 'assigned_staff',
          staff: [],
        }),
      ),
    ).toEqual({ label: 'Staff unassigned', color: 'gold' });
    expect(
      resolveCreativeQueueStatusDisplay(
        task({
          parentTaskId: 'parent',
          taskKind: 'split',
          pipelineStage: 'assigned_staff',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [assignee({ name: 'An', userId: 'staff-1' })],
        }),
      ),
    ).toEqual({ label: 'Assigned to Staff', color: 'green' });
    expect(resolveCreativeQueueStatusDisplay(task({ pipelineStage: 'split', staff: [] }))).toEqual({
      label: 'Split',
      color: 'blue',
    });
  });

  it('labels Người nhận as Creative Staff names only', () => {
    expect(pipelineAssigneeLabel(task({ pipelineStage: 'awaiting_ch', staff: [] }))).toBe('—');
    expect(
      pipelineAssigneeLabel(
        task({
          pipelineStage: 'awaiting_cm',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [assignee({ name: 'Yen', userId: 'cm' })],
        }),
      ),
    ).toBe('—');
    expect(
      pipelineAssigneeLabel(
        task({
          pipelineStage: 'assigned_staff',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [assignee({ name: 'An' }), assignee({ name: 'Thao' })],
        }),
      ),
    ).toBe('An, Thao');
    expect(
      pipelineAssigneeLabel(
        task({
          pipelineStage: 'assigned_staff',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [
            assignee({ name: 'Yen', userId: 'cm' }),
            assignee({ name: 'An', userId: 'staff-1' }),
          ],
        }),
      ),
    ).toBe('An');
    expect(
      pipelineAssigneeLabel(
        task({
          pipelineStage: 'split',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [assignee({ name: 'Yen', userId: 'cm' })],
        }),
      ),
    ).toBe('—');
    expect(
      pipelineAssigneeLabel(
        task({
          id: 'parent-split',
          pipelineStage: 'split',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [assignee({ name: 'Yen', userId: 'cm' })],
        }),
        [
          task({
            id: 'c1',
            parentTaskId: 'parent-split',
            pipelineStage: 'assigned_staff',
            staff: [assignee({ name: 'Hoang Yen', userId: 's1' })],
          }),
          task({
            id: 'c2',
            parentTaskId: 'parent-split',
            pipelineStage: 'assigned_staff',
            staff: [assignee({ name: 'Nguyen Van An', userId: 's2' })],
          }),
        ],
      ),
    ).toBe('Hoang Yen, Nguyen Van An');
    expect(
      pipelineAssigneeLabel(
        task({
          pipelineStage: 'split',
          creativeManager: assignee({ name: 'Yen', userId: 'cm' }),
          staff: [
            assignee({ name: 'Hoang Yen', userId: 's1' }),
            assignee({ name: 'Nguyen Van An', userId: 's2' }),
          ],
        }),
      ),
    ).toBe('Hoang Yen, Nguyen Van An');
  });

  it('allows level after confirm and scopes edit to Admin/Head/creator (CM operational)', () => {
    const assigned = task({
      pipelineStage: 'assigned_staff',
      staffConfirmation: 'confirmed',
      creativeManager: assignee({ userId: 'cm-1', name: 'CM' }),
      staff: [assignee({ userId: 'staff-1', name: 'An' })],
      createdById: 'pm-1',
    });
    expect(isCreativeLevelLockedByStaffConfirm(assigned)).toBe(false);
    expect(
      isCreativeLevelLockedByStaffConfirm({ ...assigned, staffConfirmation: 'finished' }),
    ).toBe(true);
    expect(canChangeCreativeLevelRole(ROLES.CREATIVE_MANAGER)).toBe(false);
    expect(canChangeCreativeLevelRole(ROLES.CREATIVE_HEAD)).toBe(true);
    expect(canEditCreativePipelineTask(assigned, ROLES.CREATIVE_MANAGER, 'cm-1')).toBe(true);
    expect(canEditCreativePipelineTask(assigned, ROLES.CREATIVE_MANAGER, 'other')).toBe(false);
    expect(shouldUseCreativePipelineEditDrawer(assigned, ROLES.PM, 'other-pm')).toBe(true);
    expect(shouldUseCreativePipelineEditDrawer(assigned, ROLES.PM, 'pm-1')).toBe(true);
    expect(canEditSplitChildQuantities(ROLES.EMPLOYEE)).toBe(false);
    expect(canEditSplitChildQuantities(ROLES.CREATIVE_MANAGER)).toBe(true);
    expect(canEditSplitChildQuantities(ROLES.CREATIVE_HEAD)).toBe(true);
    expect(
      canOpenCreativePipelineEdit(
        { ...assigned, pipelineStage: 'split' as const, staffConfirmation: 'not_updated' as const },
        ROLES.CREATIVE_HEAD,
        'ch-1',
      ),
    ).toBe(true);
    // Finished: still open drawer (read-only), but writes stay locked for non-admin.
    const finished = { ...assigned, staffConfirmation: 'finished' as const };
    expect(canEditCreativePipelineTask(finished, ROLES.PM, 'pm-1')).toBe(false);
    expect(canOpenCreativePipelineEdit(finished, ROLES.PM, 'pm-1')).toBe(true);
    expect(shouldUseCreativePipelineEditDrawer(finished, ROLES.PM, 'pm-1')).toBe(true);
    expect(canEditCreativePipelineTask(finished, ROLES.ADMIN, 'admin')).toBe(true);
    expect(
      shouldUseCreativePipelineEditDrawer(
        {
          ...assigned,
          createdById: 'someone-else',
          projectManager: { code: 'PM', name: 'Long', userId: 'project-pm' },
        },
        ROLES.PM,
        'project-pm',
      ),
    ).toBe(true);
    expect(
      shouldUseCreativePipelineEditDrawer(task({ pipelineStage: 'awaiting_ch' }), ROLES.PM, 'pm-1'),
    ).toBe(false);
    expect(canReassignCreativeStaff(assigned, ROLES.CREATIVE_HEAD)).toBe(true);
  });

  it('keeps project-department tasks off the creative edit drawer', () => {
    const projectTask = task({
      department: 'project',
      pipelineStage: 'assigned_staff',
      staff: [assignee({ userId: 'staff-1', name: 'Huy Hoang' })],
    });
    expect(shouldUseCreativePipelineEditDrawer(projectTask, ROLES.ADMIN, 'admin')).toBe(false);
    expect(canOpenCreativePipelineEdit(projectTask, ROLES.ADMIN, 'admin')).toBe(false);
    expect(canReassignCreativeStaff(projectTask, ROLES.ADMIN)).toBe(false);
  });

  it('allows CH/Admin to reassign CM only while awaiting_cm', () => {
    const awaitingCm = task({
      pipelineStage: 'awaiting_cm',
      creativeManager: assignee({ userId: 'cm-1', name: 'CM' }),
      staff: [assignee({ userId: 'cm-1', name: 'CM' })],
    });
    expect(canReassignCreativeManager(awaitingCm, ROLES.CREATIVE_HEAD)).toBe(true);
    expect(canReassignCreativeManager(awaitingCm, ROLES.ADMIN)).toBe(true);
    expect(canReassignCreativeManager(awaitingCm, ROLES.CREATIVE_MANAGER)).toBe(false);
    expect(canReassignCreativeManager(awaitingCm, ROLES.PM)).toBe(false);

    const assigned = task({
      pipelineStage: 'assigned_staff',
      creativeManager: assignee({ userId: 'cm-1', name: 'CM' }),
      staff: [assignee({ userId: 'staff-1', name: 'An' })],
    });
    expect(canReassignCreativeManager(assigned, ROLES.CREATIVE_HEAD)).toBe(false);
    expect(canReassignCreativeManager(assigned, ROLES.ADMIN)).toBe(false);
  });

  it('resolves assign mode and split subtasks for edit UI', () => {
    expect(resolveCreativeAssignMode(task({ pipelineStage: 'awaiting_cm' }))).toBeNull();
    expect(resolveCreativeAssignMode(task({ pipelineStage: 'assigned_staff' }))).toBeNull();
    expect(resolveCreativeAssignMode(task({ pipelineStage: 'split' }))).toBe('split');

    const parent = task({ id: 'p1', pipelineStage: 'split' });
    const children = [
      task({ id: 'c2', parentTaskId: 'p1', taskCode: 'T-S2' }),
      task({ id: 'c1', parentTaskId: 'p1', taskCode: 'T-S1' }),
    ];
    expect(getCreativeSplitSubtasks(parent, children).map((item) => item.id)).toEqual(['c1', 'c2']);

    expect(
      resolveWholeAssignStaff(
        task({
          pipelineStage: 'assigned_staff',
          creativeManager: assignee({ userId: 'cm', name: 'CM' }),
          staff: [assignee({ userId: 'cm', name: 'CM' }), assignee({ userId: 's1', name: 'An' })],
        }),
      ).map((m) => m.name),
    ).toEqual(['An']);
  });

  it('infers parent task code from split child codes', () => {
    expect(inferParentTaskCodeFromSplit('PO.020-SG-004-S4')).toBe('PO.020-SG-004');
    expect(inferParentTaskCodeFromSplit('PO.001-S12')).toBe('PO.001');
    expect(inferParentTaskCodeFromSplit('PO.020-SG-004')).toBeNull();
  });

  it('locks split-child quantity only when finished or cancelled', () => {
    expect(isSplitChildQuantityLocked(task({ staffConfirmation: 'confirmed' }))).toBe(false);
    expect(isSplitChildQuantityLocked(task({ staffConfirmation: 'finished' }))).toBe(true);
    expect(isSplitChildQuantityLocked(task({ staffConfirmation: 'cancelled' }))).toBe(true);
    expect(
      pickPrimaryEditableSplitChild([
        task({ id: 'a', quantity: 4, staffConfirmation: 'finished' }),
        task({ id: 'b', quantity: 6, staffConfirmation: 'confirmed' }),
        task({ id: 'c', quantity: 5, staffConfirmation: 'not_updated' }),
      ])?.id,
    ).toBe('b');
  });

  it('resolves task-detail creative assign CTA by stage and role', () => {
    const awaitingCh = task({ pipelineStage: 'awaiting_ch', staff: [], description: '' });
    expect(resolveCreativeDetailPipelineAction(awaitingCh, ROLES.CREATIVE_HEAD, 'ch')).toEqual({
      action: 'assign_cm',
      label: 'Add brief & assign CM',
    });
    expect(resolveCreativeDetailPipelineAction(awaitingCh, ROLES.ADMIN, 'admin')).toEqual({
      action: 'assign_cm',
      label: 'Add brief & assign CM',
    });
    expect(resolveCreativeDetailPipelineAction(awaitingCh, ROLES.PM, 'pm')).toBeNull();
    expect(queueActionLabel(awaitingCh, 'ch', ROLES.PM, 'pm')).toBe('View');
    expect(queueActionLabel(awaitingCh, 'ch', ROLES.CREATIVE_HEAD, 'ch')).toBe('Add brief');
    expect(resolveCreativeDetailPipelineAction(awaitingCh, ROLES.EMPLOYEE, 'e1')).toBeNull();
    expect(
      resolveCreativeDetailPipelineAction(awaitingCh, ROLES.CREATIVE_MANAGER, 'cm'),
    ).toBeNull();

    const awaitingCm = task({
      pipelineStage: 'awaiting_cm',
      creativeManager: assignee({ userId: 'cm-1', name: 'Yen' }),
      staff: [assignee({ userId: 'cm-1', name: 'Yen' })],
    });
    expect(resolveCreativeDetailPipelineAction(awaitingCm, ROLES.CREATIVE_MANAGER, 'cm-1')).toEqual(
      {
        action: 'assign_staff',
        label: 'Assign to Staff',
      },
    );
    expect(
      resolveCreativeDetailPipelineAction(awaitingCm, ROLES.CREATIVE_MANAGER, 'other'),
    ).toBeNull();
    expect(resolveCreativeDetailPipelineAction(awaitingCm, ROLES.ADMIN, 'admin')).toEqual({
      action: 'assign_staff',
      label: 'Assign to Staff',
    });
    expect(resolveCreativeDetailPipelineAction(awaitingCm, ROLES.CREATIVE_HEAD, 'ch')).toEqual({
      action: 'edit',
      label: 'Edit / reassign',
    });

    const assigned = task({
      pipelineStage: 'assigned_staff',
      creativeManager: assignee({ userId: 'cm-1' }),
      staff: [assignee({ userId: 'staff-1', name: 'An' })],
    });
    expect(resolveCreativeDetailPipelineAction(assigned, ROLES.PM, 'pm')?.action).toBe('edit');
    expect(
      resolveCreativeDetailPipelineAction({ ...assigned, createdById: 'pm' }, ROLES.PM, 'pm')
        ?.action,
    ).toBe('edit');
    expect(
      resolveCreativeDetailPipelineAction(
        { ...assigned, staffConfirmation: 'finished' },
        ROLES.ADMIN,
        'admin',
      ),
    ).toBeNull();
    expect(
      resolveCreativeDetailPipelineAction(
        task({ pipelineStage: 'awaiting_ch', parentTaskId: 'parent', staff: [] }),
        ROLES.ADMIN,
        'admin',
      ),
    ).toBeNull();
    expect(
      resolveCreativeDetailPipelineAction(
        task({
          pipelineStage: 'assigned_staff',
          parentTaskId: 'parent-split',
          taskKind: 'split',
          staffConfirmation: 'not_updated',
          creativeManager: assignee({ userId: 'cm-1' }),
          staff: [assignee({ userId: 'staff-1', name: 'An' })],
        }),
        ROLES.ADMIN,
        'admin',
      ),
    ).toEqual({ action: 'edit', label: 'Change Staff / quantity' });
    expect(
      resolveCreativeDetailPipelineAction(
        task({
          pipelineStage: 'assigned_staff',
          parentTaskId: 'parent-split',
          taskKind: 'split',
          staffConfirmation: 'confirmed',
          creativeManager: assignee({ userId: 'cm-1' }),
          staff: [assignee({ userId: 'staff-1', name: 'An' })],
        }),
        ROLES.ADMIN,
        'admin',
      ),
    ).toEqual({ action: 'edit', label: 'Change Staff / quantity' });
  });
});

describe('canEditSplitParentTotal', () => {
  it('allows Admin and the task creator, and a PM only when the creator was not stored', () => {
    const created = { createdById: 'pm-1' };
    expect(canEditSplitParentTotal(ROLES.ADMIN, 'admin', created)).toBe(true);
    expect(canEditSplitParentTotal(ROLES.PM, 'pm-1', created)).toBe(true);
    expect(canEditSplitParentTotal(ROLES.PM, 'other-pm', created)).toBe(false);
    expect(canEditSplitParentTotal(ROLES.CREATIVE_MANAGER, 'cm-1', created)).toBe(false);
    expect(canEditSplitParentTotal(ROLES.CREATIVE_HEAD, 'ch-1', created)).toBe(false);
    expect(canEditSplitParentTotal(ROLES.HEAD, 'head-1', created)).toBe(false);
    expect(canEditSplitParentTotal(ROLES.PM, 'pm-1', { createdById: null })).toBe(true);
    expect(canEditSplitParentTotal(ROLES.CREATIVE_MANAGER, 'cm-1', { createdById: null })).toBe(
      false,
    );
  });
});

describe('creative decline helpers', () => {
  it('allows staff confirm/decline only on assigned creative work', () => {
    const assigned = task({
      pipelineStage: 'assigned_staff',
      creativeManager: assignee({ userId: 'cm-1', name: 'Yen' }),
      staff: [assignee({ userId: 'staff-1', name: 'An' })],
    });
    expect(canStaffConfirmOrDeclineCreative(assigned, 'staff-1', ROLES.EMPLOYEE)).toBe(true);
    expect(canStaffConfirmOrDeclineCreative(assigned, 'other', ROLES.EMPLOYEE)).toBe(false);
    expect(
      canStaffConfirmOrDeclineCreative(
        { ...assigned, staffConfirmation: 'confirmed' },
        'staff-1',
        ROLES.EMPLOYEE,
      ),
    ).toBe(false);

    const awaitingCm = task({
      pipelineStage: 'awaiting_cm',
      creativeManager: assignee({ userId: 'cm-1', name: 'Yen' }),
      staff: [assignee({ userId: 'cm-1', name: 'Yen' })],
    });
    expect(canStaffConfirmOrDeclineCreative(awaitingCm, 'cm-1', ROLES.CREATIVE_MANAGER)).toBe(
      false,
    );
  });

  it('allows CM refuse on awaiting_cm and rolls decline back correctly', () => {
    const awaitingCm = task({
      pipelineStage: 'awaiting_cm',
      creativeManager: assignee({ userId: 'cm-1', code: 'CM', name: 'Yen' }),
      staff: [assignee({ userId: 'cm-1', code: 'CM', name: 'Yen' })],
    });
    expect(canCmRefuseCreativeAssignment(awaitingCm, 'cm-1', ROLES.CREATIVE_MANAGER)).toBe(true);
    expect(canCmRefuseCreativeAssignment(awaitingCm, 'other', ROLES.CREATIVE_MANAGER)).toBe(false);
    expect(canCmRefuseCreativeAssignment(awaitingCm, 'pm-1', ROLES.PM)).toBe(false);
    expect(canCmRefuseCreativeAssignment(awaitingCm, 'admin-1', ROLES.ADMIN)).toBe(false);

    const refused = applyCreativeDeclineRollback({
      ...awaitingCm,
      staffConfirmation: 'decline',
    });
    expect(refused.pipelineStage).toBe('awaiting_ch');
    expect(refused.staffConfirmation).toBe('not_updated');
    expect(refused.staff).toEqual([]);
    expect(refused.creativeManager).toBeUndefined();

    const assigned = task({
      pipelineStage: 'assigned_staff',
      creativeManager: assignee({ userId: 'cm-1', code: 'CM', name: 'Yen' }),
      staff: [assignee({ userId: 'staff-1', name: 'An' })],
      staffConfirmation: 'decline',
    });
    const returned = applyCreativeDeclineRollback(assigned);
    expect(returned.pipelineStage).toBe('awaiting_cm');
    expect(returned.staffConfirmation).toBe('not_updated');
    expect(returned.staff).toEqual([
      expect.objectContaining({ userId: 'cm-1', name: 'Yen', role: ROLES.CREATIVE_MANAGER }),
    ]);

    expect(() =>
      applyCreativeDeclineRollback(task({ pipelineStage: 'split', staffConfirmation: 'decline' })),
    ).toThrow(/split Creative parent/);
  });

  it('allows CH refuse on awaiting_ch and returns sticky decline to PM', () => {
    const awaitingCh = task({
      pipelineStage: 'awaiting_ch',
      staff: [],
      staffConfirmation: 'not_updated',
    });
    expect(canChRefuseCreativeHandoff(awaitingCh, ROLES.CREATIVE_HEAD)).toBe(true);
    expect(canChRefuseCreativeHandoff(awaitingCh, ROLES.ADMIN)).toBe(false);
    expect(canChRefuseCreativeHandoff(awaitingCh, ROLES.PM)).toBe(false);
    expect(canChRefuseCreativeHandoff(awaitingCh, ROLES.CREATIVE_MANAGER)).toBe(false);

    const refused = applyCreativeDeclineRollback({
      ...awaitingCh,
      staffConfirmation: 'decline',
    });
    expect(refused.pipelineStage).toBe('returned_to_pm');
    expect(refused.staffConfirmation).toBe('decline');
    expect(refused.staff).toEqual([]);
    expect(refused.creativeManager).toBeUndefined();

    expect(
      filterCreativeQueue([refused], 'ch', 'ch-1', ROLES.CREATIVE_HEAD).map((item) => item.id),
    ).toEqual([]);
    expect(filterCreativeQueue([refused], 'ch', 'pm-1', ROLES.PM).map((item) => item.id)).toEqual([
      refused.id,
    ]);
    expect(
      filterCreativeQueue([refused], 'ch', 'admin', ROLES.ADMIN).map((item) => item.id),
    ).toEqual([refused.id]);
    expect(canRehandCreativeToCH(ROLES.PM)).toBe(true);
    expect(canRehandCreativeToCH(ROLES.ADMIN)).toBe(true);
    expect(canRehandCreativeToCH(ROLES.CREATIVE_HEAD)).toBe(false);
    expect(resolveCreativeDetailPipelineAction(refused, ROLES.PM, 'pm-1')).toEqual({
      action: 'rehand_ch',
      label: 'Return to CH',
    });
    expect(resolveCreativeDetailPipelineAction(refused, ROLES.CREATIVE_HEAD, 'ch-1')).toBeNull();

    const rehanded = applyCreativeRehandToCH(refused);
    expect(rehanded.pipelineStage).toBe('awaiting_ch');
    expect(rehanded.staffConfirmation).toBe('not_updated');
    expect(rehanded.staff).toEqual([]);
    expect(
      filterCreativeQueue([rehanded], 'ch', 'ch-1', ROLES.CREATIVE_HEAD).map((item) => item.id),
    ).toEqual([rehanded.id]);
    expect(countActionableQueueItems([refused], 'ch', 'pm-1', ROLES.PM)).toBe(1);
  });

  it('excludes decline and cancelled from quantity aggregates', () => {
    expect(countsTowardQuantityAggregates(task({ quantity: 10 }))).toBe(true);
    expect(
      countsTowardQuantityAggregates(task({ quantity: 10, staffConfirmation: 'decline' })),
    ).toBe(false);
    expect(
      countsTowardQuantityAggregates(task({ quantity: 10, staffConfirmation: 'cancelled' })),
    ).toBe(false);
    expect(countsTowardQuantityAggregates(task({ quantity: 10, pipelineStage: 'split' }))).toBe(
      false,
    );
  });

  it('excludes decline from assign-picker workload', () => {
    const tasks = [
      task({
        id: 'a',
        pipelineStage: 'assigned_staff',
        staffConfirmation: 'not_updated',
        staff: [assignee({ userId: 'staff-1' })],
      }),
      task({
        id: 'b',
        pipelineStage: 'assigned_staff',
        staffConfirmation: 'decline',
        staff: [assignee({ userId: 'staff-1' })],
      }),
    ];
    expect(getAssigneeWorkload(tasks, 'staff-1')).toEqual({
      activeCount: 1,
      capacityPercent: 15,
    });
  });

  it('excludes awaiting_cm and awaiting_ch from FE capacity workload estimate', () => {
    const tasks = [
      task({
        id: 'parked',
        pipelineStage: 'awaiting_cm',
        staffConfirmation: 'not_updated',
        staff: [assignee({ userId: 'cm-1', name: 'Yen' })],
      }),
      task({
        id: 'exec',
        pipelineStage: 'assigned_staff',
        staffConfirmation: 'not_updated',
        staff: [assignee({ userId: 'cm-1', name: 'Yen' })],
      }),
    ];
    expect(getAssigneeWorkload(tasks, 'cm-1')).toEqual({
      activeCount: 1,
      capacityPercent: 15,
    });
  });
});
