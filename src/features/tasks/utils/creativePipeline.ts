import { ROLES, type Role } from '@/config/permissions';
import type {
  BriefOwner,
  CreateMyTaskRequest,
  CreativeAssignMode,
  CreativePipelineStage,
  MyTask,
  TaskAssignee,
} from '../schemas/task.schema';
import { isRevisionTask } from './taskRevision';
import { isQaTaskName } from './taskScoreName';
import {
  canSelectAssigneeWithCapacity,
  displayCapacityPercentFromSnapshot,
  availabilityFromSnapshot,
  type AssignCapacitySnapshot,
} from './assignCapacity';
import {
  ASSIGN_OVERLOAD_CAPACITY_PERCENT,
  type AssignDepartmentPool,
  staffMatchesDepartment,
} from './staffAvailability';
import { staffOptionKey } from './staff';

export const PIPELINE_STAGE_LABELS: Record<CreativePipelineStage, string> = {
  awaiting_ch: 'Awaiting Creative Head',
  awaiting_cm: 'Awaiting Staff assignment',
  assigned_staff: 'Assigned to Staff',
  split: 'Split',
  returned_to_pm: 'Awaiting PM',
};

const PIPELINE_STAGE_TAG_COLOR: Record<CreativePipelineStage, string> = {
  awaiting_ch: 'orange',
  awaiting_cm: 'gold',
  returned_to_pm: 'red',
  split: 'blue',
  assigned_staff: 'green',
};

/** List/detail badges — keep in sync with Creative edit drawer chips. */
export const SPLIT_PARENT_BADGE_LABEL = 'Split';
export const SPLIT_CHILD_BADGE_LABEL = 'Subtask';

/**
 * After a split, SL tổng stays locked for CM. Only Admin, or the user who
 * created the task (the PM), can change it. A PM may still edit when the
 * creator was never stored.
 */
export const canEditSplitParentTotal = (
  role: Role | undefined,
  userId: string | undefined,
  task: Pick<MyTask, 'createdById'> | null | undefined,
): boolean => {
  if (!task) return false;
  if (role === ROLES.ADMIN) return true;
  if (userId && task.createdById && userId === task.createdById) return true;
  return role === ROLES.PM && !task.createdById;
};

export const SPLIT_PARENT_BADGE_HINT = 'CM split this task into subtasks';
export const SPLIT_CHILD_BADGE_HINT = 'Part of a parent task after CM split';

export type CreativeQueueView = 'ch' | 'cm';

/** CM Creative queue frames — intake (CH→CM) vs execution (CM→staff). */
export type CreativeCmQueueFrame = 'intake' | 'execution';

export const CREATIVE_CM_QUEUE_FRAME_LABELS: Record<CreativeCmQueueFrame, string> = {
  intake: 'From CH / PM',
  execution: 'Staff assignment',
};

export const canViewCreativeQueue = (role: Role | undefined): boolean =>
  role === ROLES.CREATIVE_HEAD ||
  role === ROLES.CREATIVE_MANAGER ||
  role === ROLES.ADMIN ||
  role === ROLES.PM;

/** Admin/PM see the full CM board (not filtered to personal assignee). */
export const canSeeFullCmQueue = (role: Role | undefined): boolean =>
  role === ROLES.ADMIN || role === ROLES.PM;

/** CH assigns CM. Admin may do the same step. PM only follows the queue. */
export const canProcessChQueue = (role: Role | undefined): boolean =>
  role === ROLES.CREATIVE_HEAD || role === ROLES.ADMIN;

export const canProcessCmQueue = (role: Role | undefined): boolean =>
  role === ROLES.CREATIVE_MANAGER || role === ROLES.ADMIN || role === ROLES.PM;

export const defaultCreativeQueueView = (role: Role | undefined): CreativeQueueView =>
  role === ROLES.CREATIVE_MANAGER ? 'cm' : 'ch';

export const CREATIVE_QUEUE_VIEW_PARAM = 'view';
export const CREATIVE_QUEUE_FRAME_PARAM = 'frame';

export const parseCreativeQueueView = (
  value: string | null | undefined,
  role: Role | undefined,
): CreativeQueueView => {
  if (value === 'cm' || value === 'ch') return value;
  return defaultCreativeQueueView(role);
};

export const parseCreativeCmQueueFrame = (
  value: string | null | undefined,
): CreativeCmQueueFrame => (value === 'execution' ? 'execution' : 'intake');

export const isCreativeHandoffPayload = (payload: CreateMyTaskRequest): boolean =>
  payload.workflowKind === 'creative' || payload.assignDirection === 'creative_department';

export const resolveCreatePipelineStage = (
  payload: CreateMyTaskRequest,
): CreativePipelineStage | undefined => {
  if (isCreativeHandoffPayload(payload)) return 'awaiting_ch';
  if (payload.staff.length > 0) return 'assigned_staff';
  return undefined;
};

export const resolveCreateBriefOwner = (payload: CreateMyTaskRequest): BriefOwner | undefined => {
  if (payload.workflowKind === 'creative') return 'ch';
  if (payload.assignDirection === 'creative_department') return 'pm';
  return undefined;
};

export const needsChBrief = (task: MyTask): boolean => {
  if (task.briefOwner === 'pm') return false;
  if (task.briefOwner === 'ch') return !task.description.trim();
  // Real API without briefOwner: empty brief on unassigned creative task needs CH fill.
  return isCreativeDeptTask(task) && task.staff.length === 0 && !task.description.trim();
};

export const hasReadyBrief = (task: MyTask): boolean => Boolean(task.description.trim());

export const isCreativePipelineParent = (task: MyTask): boolean => !task.parentTaskId;

export const isCreativeDeptTask = (
  task: Pick<MyTask, 'department' | 'assignDirection' | 'workflowKind'>,
): boolean =>
  task.department === 'creative' ||
  Boolean(task.department?.startsWith('creative_')) ||
  task.assignDirection === 'creative_department' ||
  task.workflowKind === 'creative';

export const isCreativeManagerAssignee = (staff: TaskAssignee): boolean =>
  staff.role === ROLES.CREATIVE_MANAGER || staff.userId === `dev-${ROLES.CREATIVE_MANAGER}`;

export const isCreativeHeadAssignee = (staff: TaskAssignee): boolean =>
  staff.role === ROLES.CREATIVE_HEAD || staff.userId === `dev-${ROLES.CREATIVE_HEAD}`;

export const isDepartmentHeadAssignee = (staff: TaskAssignee): boolean =>
  staff.role === ROLES.HEAD || staff.userId === `dev-${ROLES.HEAD}`;

/** Prefer persisted stage; fall back for live API tasks that only have department + staff. */
export const resolveEffectivePipelineStage = (task: MyTask): CreativePipelineStage | undefined => {
  if (task.pipelineStage) return task.pipelineStage;
  if (task.parentTaskId || !isCreativeDeptTask(task)) return undefined;
  if (task.staff.length === 0) return 'awaiting_ch';
  if (task.staff.length === 1 && isCreativeManagerAssignee(task.staff[0])) {
    return 'awaiting_cm';
  }
  if (
    task.creativeManager?.userId &&
    task.staff.some((member) => member.userId === task.creativeManager?.userId)
  ) {
    return 'awaiting_cm';
  }
  if (task.staff.length > 0) return 'assigned_staff';
  return undefined;
};

export const isAwaitingCh = (task: MyTask): boolean =>
  resolveEffectivePipelineStage(task) === 'awaiting_ch';

export const isAwaitingCm = (task: MyTask): boolean =>
  resolveEffectivePipelineStage(task) === 'awaiting_cm';

/** Locked assign shape after CM giao Staff — not editable via Sửa / Đổi giao. */
export const resolveCreativeAssignMode = (task: MyTask): CreativeAssignMode | null => {
  if (resolveEffectivePipelineStage(task) === 'split') return 'split';
  return null;
};

export const getCreativeSplitSubtasks = (parent: MyTask, allTasks: MyTask[]): MyTask[] =>
  allTasks
    .filter((entry) => entry.parentTaskId === parent.id && !isRevisionTask(entry))
    .sort((a, b) => a.taskCode.localeCompare(b.taskCode));

export const isSplitParentTask = (task: MyTask): boolean =>
  resolveEffectivePipelineStage(task) === 'split';

/** CM-split child (not revision). */
export const isSplitChildTask = (task: MyTask): boolean =>
  Boolean(task.parentTaskId) &&
  (task.taskKind === 'split' || !task.taskKind) &&
  !isRevisionTask(task);

/**
 * Best-effort parent code from a split child (`PO.020-SG-004-S4` → `PO.020-SG-004`).
 * Used when the child row only has `parentTaskId` and we need a readable label.
 */
export const inferParentTaskCodeFromSplit = (taskCode: string): string | null => {
  const trimmed = taskCode.trim();
  const match = /^(.*)-S\d+$/i.exec(trimmed);
  if (!match?.[1]) return null;
  return match[1];
};

/** QA support child under a split parent (Type/name QA — SL outside parent total). */
export const isQaSplitChildTask = (task: MyTask): boolean =>
  isSplitChildTask(task) && isQaTaskName(task.taskName);

/** Scope SL toward parent total — excludes QA support children. */
export const sumSplitChildrenQuantity = (children: MyTask[]): number =>
  children.reduce((sum, child) => {
    if (isQaTaskName(child.taskName)) return sum;
    return sum + (child.quantity ?? 0);
  }, 0);

/** True when split family conserves parent total (within float epsilon). */
export const isSplitQuantityConserved = (parentQty: number, children: MyTask[]): boolean =>
  Math.abs(sumSplitChildrenQuantity(children) - parentQty) < 1e-6;

/** Finished / cancelled children keep SL; confirmed stays editable. */
export const isSplitChildQuantityLocked = (task: Pick<MyTask, 'staffConfirmation'>): boolean =>
  task.staffConfirmation === 'finished' || task.staffConfirmation === 'cancelled';

/** Prefer largest editable non-QA child when redistributing parent SL delta. */
export const pickPrimaryEditableSplitChild = <
  T extends Pick<MyTask, 'quantity' | 'staffConfirmation' | 'taskName'>,
>(
  children: T[],
): T | undefined => {
  const editable = children.filter(
    (child) => !isSplitChildQuantityLocked(child) && !isQaTaskName(child.taskName),
  );
  if (editable.length === 0) return undefined;
  return editable.reduce((best, child) =>
    (child.quantity ?? 0) > (best.quantity ?? 0) ? child : best,
  );
};

/** Exclude split parents + declined/cancelled from project slides / qty totals. */
export const countsTowardQuantityAggregates = (task: MyTask): boolean => {
  if (task.staffConfirmation === 'decline' || task.staffConfirmation === 'cancelled') {
    return false;
  }
  return resolveEffectivePipelineStage(task) !== 'split';
};

/** Staff assignees excluding CM parked on the row (split child / parent staff). */
export const resolveWholeAssignStaff = (task: MyTask): TaskAssignee[] => {
  const cmUserId = task.creativeManager?.userId;
  return task.staff.filter(
    (member) =>
      Boolean(member.name?.trim()) &&
      !(cmUserId && member.userId === cmUserId) &&
      !isCreativeManagerAssignee(member),
  );
};

/** Queue Trạng thái chip — unassigned split children are not “Đã giao Staff”. */
export const resolveCreativeQueueStatusDisplay = (
  task: MyTask,
): { label: string; color: string } | null => {
  if (isSplitChildTask(task) && resolveWholeAssignStaff(task).length === 0) {
    return { label: 'Staff unassigned', color: 'gold' };
  }
  const stage = resolveEffectivePipelineStage(task);
  if (!stage) return null;
  return { label: PIPELINE_STAGE_LABELS[stage], color: PIPELINE_STAGE_TAG_COLOR[stage] };
};

/** Người nhận = Creative Staff only. Split parents use child staff (via allTasks or enriched API). */
export const pipelineAssigneeLabel = (task: MyTask, allTasks?: MyTask[]): string => {
  const stage = resolveEffectivePipelineStage(task);
  if (stage === 'awaiting_ch' || stage === 'awaiting_cm') {
    return '—';
  }

  const cmUserId = task.creativeManager?.userId;
  const namesFromStaff = (staff: TaskAssignee[]): string[] => {
    const names: string[] = [];
    const seen = new Set<string>();
    for (const member of staff) {
      const name = member.name?.trim();
      if (!name) continue;
      if (cmUserId && member.userId === cmUserId) continue;
      if (isCreativeManagerAssignee(member)) continue;
      const key = member.userId?.trim() || name;
      if (seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
    return names;
  };

  let names = namesFromStaff(task.staff);
  if (stage === 'split' && names.length === 0 && allTasks?.length) {
    const childStaff = allTasks
      .filter((entry) => entry.parentTaskId === task.id && !isRevisionTask(entry))
      .flatMap((entry) => entry.staff);
    names = namesFromStaff(childStaff);
  }

  return names.length > 0 ? names.join(', ') : '—';
};

/** Stages shown on Creative queue (pipeline board, not inbox-only). */
const PIPELINE_BOARD_STAGES = new Set<CreativePipelineStage>([
  'awaiting_ch',
  'awaiting_cm',
  'assigned_staff',
  'split',
]);

const resolveQueueRecency = (task: MyTask): string =>
  task.updatedAt ?? task.assignedAt ?? task.date ?? '';

/** Split children share the parent id so the family sorts as one block. */
const resolveQueueFamilyId = (task: MyTask): string => task.parentTaskId ?? task.id;

const isChQueueActionable = (task: MyTask, stage: CreativePipelineStage): boolean =>
  isAwaitingCh(task) || stage === 'returned_to_pm';

/**
 * Actionable inbox rows stay on top; then families by most recent activity;
 * within a split family: parent first, then children by taskCode.
 */
const compareCreativeQueueRows = (
  a: { task: MyTask; stage: CreativePipelineStage },
  b: { task: MyTask; stage: CreativePipelineStage },
  view: CreativeQueueView,
  familyRecency: Map<string, string>,
): number => {
  const aActionable = view === 'ch' ? isChQueueActionable(a.task, a.stage) : isAwaitingCm(a.task);
  const bActionable = view === 'ch' ? isChQueueActionable(b.task, b.stage) : isAwaitingCm(b.task);
  if (aActionable !== bActionable) {
    return aActionable ? -1 : 1;
  }

  const aFamily = resolveQueueFamilyId(a.task);
  const bFamily = resolveQueueFamilyId(b.task);
  const aRecency = familyRecency.get(aFamily) ?? resolveQueueRecency(a.task);
  const bRecency = familyRecency.get(bFamily) ?? resolveQueueRecency(b.task);
  const byFamilyRecency = bRecency.localeCompare(aRecency);
  if (byFamilyRecency !== 0) return byFamilyRecency;

  if (aFamily !== bFamily) {
    return aFamily.localeCompare(bFamily);
  }

  const aIsParent = !a.task.parentTaskId;
  const bIsParent = !b.task.parentTaskId;
  if (aIsParent !== bIsParent) {
    return aIsParent ? -1 : 1;
  }

  const byCode = a.task.taskCode.localeCompare(b.task.taskCode);
  if (byCode !== 0) return byCode;

  return a.task.id.localeCompare(b.task.id);
};

const isPipelineBoardStage = (
  stage: CreativePipelineStage | undefined,
): stage is CreativePipelineStage => stage != null && PIPELINE_BOARD_STAGES.has(stage);

const isAssignedToUser = (task: MyTask, userId: string): boolean =>
  task.staff.some((member) => member.userId === userId) || task.creativeManager?.userId === userId;

export const canEditCreativePipelineRole = (role: Role | undefined): boolean =>
  role === ROLES.ADMIN ||
  role === ROLES.PM ||
  role === ROLES.HEAD ||
  role === ROLES.CREATIVE_HEAD ||
  role === ROLES.CREATIVE_MANAGER;

/**
 * Redistribute SL of existing split children (not finished/cancelled).
 * Every pipeline editor role may do this — Employee cannot.
 */
export const canEditSplitChildQuantities = (role: Role | undefined): boolean =>
  canEditCreativePipelineRole(role);

export const canChangeCreativeLevelRole = (role: Role | undefined): boolean =>
  role === ROLES.ADMIN || role === ROLES.CREATIVE_HEAD || role === ROLES.HEAD;

export const isCreativeLevelLockedByStaffConfirm = (task: MyTask): boolean =>
  task.staffConfirmation === 'finished';

export const isEditableCreativePipelineStage = (task: MyTask): boolean => {
  const stage = resolveEffectivePipelineStage(task);
  return stage === 'awaiting_cm' || stage === 'assigned_staff' || stage === 'split';
};

/**
 * Who may open CreativeEditDrawer (including read-only when finished/cancelled).
 * Write access still goes through canEditCreativePipelineTask.
 */
export const canOpenCreativePipelineEdit = (
  task: MyTask,
  role: Role | undefined,
  userId: string | undefined,
): boolean => {
  // Project-staff tasks share pipelineStage `assigned_staff` but are not a creative handoff.
  if (!isCreativeDeptTask(task)) return false;
  if (!canEditCreativePipelineRole(role) || !isEditableCreativePipelineStage(task)) return false;
  // Admin break-glass.
  if (role === ROLES.ADMIN) return true;

  // Head / any PM / creator: open edit (incl. redistribute child SL after split).
  if (role === ROLES.HEAD || role === ROLES.PM) return true;
  if (userId && task.createdById && userId === task.createdById) return true;

  // CM: operational edits on owned tasks (Staff / creative deadline / child SL).
  if (role === ROLES.CREATIVE_MANAGER) {
    if (!userId) return false;
    return isAssignedToUser(task, userId);
  }

  // CH: awaiting CM (reassign) and after Staff assign / split (incl. child SL).
  if (role === ROLES.CREATIVE_HEAD) {
    const stage = resolveEffectivePipelineStage(task);
    return stage === 'awaiting_cm' || stage === 'assigned_staff' || stage === 'split';
  }

  return false;
};

export const canEditCreativePipelineTask = (
  task: MyTask,
  role: Role | undefined,
  userId: string | undefined,
): boolean => {
  if (!canOpenCreativePipelineEdit(task, role, userId)) return false;
  // Admin break-glass: edit even when finished/cancelled.
  if (role === ROLES.ADMIN) return true;
  if (task.staffConfirmation === 'finished' || task.staffConfirmation === 'cancelled') return false;
  return true;
};

/**
 * Prefer CreativeEditDrawer over generic EditTaskModal for in-pipeline creative tasks
 * (awaiting_cm / assigned_staff / split) so deadline edits do not force Staff re-select.
 * Includes finished/cancelled so Edit still opens in read-only.
 */
export const shouldUseCreativePipelineEditDrawer = (
  task: MyTask,
  role: Role | undefined,
  userId: string | undefined,
): boolean => canOpenCreativePipelineEdit(task, role, userId);

export const canReassignCreativeStaff = (task: MyTask, role: Role | undefined): boolean =>
  isCreativeDeptTask(task) &&
  resolveEffectivePipelineStage(task) === 'assigned_staff' &&
  canEditCreativePipelineRole(role);

/** CH / Admin may change CM only while the task is still awaiting CM (before Staff assign). */
export const canReassignCreativeManager = (task: MyTask, role: Role | undefined): boolean => {
  if (role !== ROLES.ADMIN && role !== ROLES.CREATIVE_HEAD) return false;
  if (task.staffConfirmation === 'finished' || task.staffConfirmation === 'cancelled') return false;
  return resolveEffectivePipelineStage(task) === 'awaiting_cm';
};

/** Roles that may see creative assign CTA on task detail. */
export const canSeeCreativeDetailPipelineAction = (role: Role | undefined): boolean =>
  role === ROLES.ADMIN ||
  role === ROLES.PM ||
  role === ROLES.CREATIVE_HEAD ||
  role === ROLES.CREATIVE_MANAGER;

export type CreativeDetailPipelineAction = 'assign_cm' | 'assign_staff' | 'edit' | 'rehand_ch';

export type CreativeDetailPipelineActionInfo = {
  action: CreativeDetailPipelineAction;
  label: string;
};

/** PM/Admin may put a CH-refused task back on the CH inbox (awaiting_ch). */
export const canRehandCreativeToCH = (role: Role | undefined): boolean =>
  role === ROLES.ADMIN || role === ROLES.PM;

export const isReturnedToPm = (task: MyTask): boolean =>
  resolveEffectivePipelineStage(task) === 'returned_to_pm';

/**
 * Resolve assign/edit CTA for task detail — mirrors Creative queue actions for the
 * same pipeline stage (Admin uses stage-first: awaiting_cm → assign Staff).
 */
export const resolveCreativeDetailPipelineAction = (
  task: MyTask,
  role: Role | undefined,
  userId: string | undefined,
): CreativeDetailPipelineActionInfo | null => {
  if (!canSeeCreativeDetailPipelineAction(role)) return null;
  if (task.staffConfirmation === 'finished' || task.staffConfirmation === 'cancelled') return null;

  // Split children: edit Staff + SL (confirmed allowed; finished/cancelled blocked above).
  if (isSplitChildTask(task)) {
    if (!canEditCreativePipelineTask(task, role, userId)) return null;
    return { action: 'edit', label: 'Change Staff / quantity' };
  }

  if (!isCreativePipelineParent(task)) return null;

  const stage = resolveEffectivePipelineStage(task);
  if (stage === 'returned_to_pm') {
    if (!canRehandCreativeToCH(role)) return null;
    return { action: 'rehand_ch', label: 'Return to CH' };
  }
  if (!isPipelineBoardStage(stage)) return null;

  if (stage === 'awaiting_ch') {
    if (!canProcessChQueue(role)) return null;
    return {
      action: 'assign_cm',
      label: needsChBrief(task) ? 'Add brief & assign CM' : 'Assign to CM',
    };
  }

  if (stage === 'awaiting_cm') {
    if (canProcessCmQueue(role)) {
      if (role === ROLES.CREATIVE_MANAGER) {
        if (!userId || !isAssignedToUser(task, userId)) return null;
      }
      return { action: 'assign_staff', label: 'Assign to Staff' };
    }
    if (canEditCreativePipelineTask(task, role, userId)) {
      return { action: 'edit', label: 'Edit / reassign' };
    }
    return null;
  }

  if (canEditCreativePipelineTask(task, role, userId)) {
    return { action: 'edit', label: stage === 'split' ? 'Edit / subtasks' : 'Edit / reassign' };
  }
  return null;
};

/**
 * Creative queue board:
 * - CH: all creative parent tasks in pipeline stages (including already assigned / split)
 * - CM intake: awaiting_cm parents only (work received from CH/PM)
 * - CM execution (Giao Staff): awaiting_cm + assigned_staff / split **parents only**
 *   (Cần giao · Đã giao · Hoàn thành; no task nhỏ rows)
 * Subtasks are excluded from every Creative Queue frame; open parent → Task nhỏ / detail.
 */
export const filterCreativeQueue = (
  tasks: MyTask[],
  view: CreativeQueueView,
  userId: string | undefined,
  role: Role | undefined,
  cmFrame: CreativeCmQueueFrame = 'intake',
): MyTask[] => {
  const rows: { task: MyTask; stage: CreativePipelineStage }[] = [];

  for (const task of tasks) {
    if (task.taskCategory !== 'project' || !isCreativeDeptTask(task)) {
      continue;
    }

    if (view === 'ch') {
      if (!isCreativePipelineParent(task)) continue;
      const stage = resolveEffectivePipelineStage(task);
      // CH-refused tasks stay off the CH board; PM/Admin see them to rehand.
      if (stage === 'returned_to_pm') {
        if (canRehandCreativeToCH(role)) {
          rows.push({ task, stage });
        }
        continue;
      }
      if (!isPipelineBoardStage(stage)) continue;
      rows.push({ task, stage });
      continue;
    }

    // CM frames
    if (cmFrame === 'intake') {
      if (!isCreativePipelineParent(task)) continue;
      const stage = resolveEffectivePipelineStage(task);
      if (stage !== 'awaiting_cm') continue;
      if (!canSeeFullCmQueue(role) && (!userId || !isAssignedToUser(task, userId))) continue;
      rows.push({ task, stage });
      continue;
    }

    // execution (Giao Staff): awaiting_cm + assigned parents (whole / split)
    if (!isCreativePipelineParent(task)) continue;
    const stage = resolveEffectivePipelineStage(task);
    if (stage !== 'awaiting_cm' && stage !== 'assigned_staff' && stage !== 'split') continue;
    if (!canSeeFullCmQueue(role) && (!userId || !isAssignedToUser(task, userId))) continue;
    rows.push({ task, stage });
  }

  const familyRecency = new Map<string, string>();
  for (const row of rows) {
    const familyId = resolveQueueFamilyId(row.task);
    const recency = resolveQueueRecency(row.task);
    const current = familyRecency.get(familyId);
    if (!current || recency.localeCompare(current) > 0) {
      familyRecency.set(familyId, recency);
    }
  }

  rows.sort((a, b) => compareCreativeQueueRows(a, b, view, familyRecency));

  return rows.map((row) => row.task);
};

const isCmScopedExecutionTask = (
  task: MyTask,
  userId: string | undefined,
  role: Role | undefined,
): boolean => {
  if (canSeeFullCmQueue(role)) return true;
  if (!userId) return false;
  if (task.creativeManager?.userId === userId) return true;
  return isAssignedToUser(task, userId);
};

export const countActionableQueueItems = (
  tasks: MyTask[],
  view: CreativeQueueView,
  userId: string | undefined,
  role: Role | undefined,
  cmFrame: CreativeCmQueueFrame = 'intake',
): number => {
  if (view === 'ch') {
    return filterCreativeQueue(tasks, view, userId, role).filter((task) => {
      if (isAwaitingCh(task)) return canProcessChQueue(role);
      return isReturnedToPm(task) && canRehandCreativeToCH(role);
    }).length;
  }
  if (cmFrame === 'intake') {
    return filterCreativeQueue(tasks, view, userId, role, 'intake').filter((task) =>
      isAwaitingCm(task),
    ).length;
  }
  // Alert still counts staff units (whole parents + task nhỏ), even though the board
  // only lists parents.
  return tasks.filter((task) => {
    if (task.taskCategory !== 'project' || !isCreativeDeptTask(task)) return false;
    if (task.staffConfirmation !== 'not_updated') return false;
    if (!isCmScopedExecutionTask(task, userId, role)) return false;
    if (isSplitChildTask(task)) return true;
    return (
      isCreativePipelineParent(task) && resolveEffectivePipelineStage(task) === 'assigned_staff'
    );
  }).length;
};

export const filterCreativeManagers = (staffOptions: TaskAssignee[]): TaskAssignee[] =>
  staffOptions.filter(
    (staff) => staffMatchesDepartment(staff, 'creative') && isCreativeManagerAssignee(staff),
  );

/** Execution Staff for Creative assign — Employee only (not Admin/Head/PM/CM/CH). */
export const isCreativeStaffAssignee = (staff: TaskAssignee): boolean =>
  staff.role === ROLES.EMPLOYEE || staff.userId === `dev-${ROLES.EMPLOYEE}`;

export const filterCreativeStaff = (staffOptions: TaskAssignee[]): TaskAssignee[] =>
  staffOptions.filter(
    (staff) => staffMatchesDepartment(staff, 'creative') && isCreativeStaffAssignee(staff),
  );

/**
 * Assignable executors for CM giao Staff: Creative Staff + optional CM self (or Admin→CM).
 */
export const filterCreativeAssignableExecutors = (
  staffOptions: TaskAssignee[],
  actorRole: Role | undefined,
  actorUserId: string | undefined,
): TaskAssignee[] => {
  const staff = filterCreativeStaff(staffOptions);
  if (actorRole === ROLES.CREATIVE_MANAGER && actorUserId) {
    const self = staffOptions.find(
      (entry) =>
        entry.userId === actorUserId &&
        staffMatchesDepartment(entry, 'creative') &&
        isCreativeManagerAssignee(entry),
    );
    if (self && !staff.some((entry) => entry.userId === self.userId)) {
      return [self, ...staff];
    }
  }
  if (actorRole === ROLES.ADMIN) {
    const managers = filterCreativeManagers(staffOptions);
    const seen = new Set(staff.map((entry) => entry.userId).filter(Boolean));
    const extras = managers.filter((entry) => entry.userId && !seen.has(entry.userId));
    return [...extras, ...staff];
  }
  return staff;
};

/** Project-department executors for PM/Admin assign on Project tasks (no Head). */
export const filterProjectAssignableExecutors = (staffOptions: TaskAssignee[]): TaskAssignee[] =>
  staffOptions.filter(
    (staff) =>
      staffMatchesDepartment(staff, 'project') &&
      !isDepartmentHeadAssignee(staff) &&
      !isCreativeManagerAssignee(staff) &&
      !isCreativeHeadAssignee(staff),
  );

/**
 * Assign picker pool by department (Assigned-by / task pool).
 * Creative keeps CM self-assign + Admin→CM extras; Project is same-dept staff only.
 */
export const filterAssignableExecutorsForDepartmentPool = (
  staffOptions: TaskAssignee[],
  pool: AssignDepartmentPool | undefined,
  actorRole: Role | undefined,
  actorUserId: string | undefined,
): TaskAssignee[] => {
  if (pool === 'project') return filterProjectAssignableExecutors(staffOptions);
  if (pool === 'creative') {
    return filterCreativeAssignableExecutors(staffOptions, actorRole, actorUserId);
  }
  return staffOptions;
};

/** Routing / container stages — not execution load (mirrors BE capacity filter). */
const CAPACITY_EXCLUDED_STAGES = new Set<CreativePipelineStage>([
  'awaiting_ch',
  'awaiting_cm',
  'split',
  'returned_to_pm',
]);

const ACTIVE_CONFIRMATIONS = new Set(['not_updated', 'confirmed']);

export interface AssigneeWorkload {
  activeCount: number;
  capacityPercent: number;
}

/** Rough FE estimate when capacity API has no row for this user yet. */
const ESTIMATED_CAPACITY_PER_ACTIVE_TASK = 15;

export const getAssigneeWorkload = (
  tasks: MyTask[],
  userId: string | undefined,
): AssigneeWorkload => {
  if (!userId) return { activeCount: 0, capacityPercent: 0 };
  const activeCount = tasks.filter((task) => {
    const stage = resolveEffectivePipelineStage(task);
    if (stage != null && CAPACITY_EXCLUDED_STAGES.has(stage)) return false;
    return (
      task.staff.some((member) => member.userId === userId) &&
      ACTIVE_CONFIRMATIONS.has(task.staffConfirmation)
    );
  }).length;
  return {
    activeCount,
    // Do not cap at 100 — overload should surface as >100% when estimate exceeds daily band.
    capacityPercent: activeCount * ESTIMATED_CAPACITY_PER_ACTIVE_TASK,
  };
};

export const displayCapacityPercent = (
  staff: TaskAssignee,
  tasks: MyTask[],
  capacityByUserId?: Map<string, AssignCapacitySnapshot>,
): number => {
  const fromApi = displayCapacityPercentFromSnapshot(staff, capacityByUserId);
  if (fromApi != null) return fromApi;

  const fromTasks = getAssigneeWorkload(tasks, staff.userId ?? undefined).capacityPercent;
  if (fromTasks > 0) return fromTasks;
  if (staff.availability === 'overloaded') return ASSIGN_OVERLOAD_CAPACITY_PERCENT;
  if (staff.availability === 'free') return 30;
  if (staff.availability === 'normal') return 65;
  if (staff.availability === 'on_leave') return 0;
  return 0;
};

export const resolveAssigneeAvailability = (
  staff: TaskAssignee,
  capacityByUserId?: Map<string, AssignCapacitySnapshot>,
) =>
  availabilityFromSnapshot(
    capacityByUserId && staff.userId ? capacityByUserId.get(staff.userId) : undefined,
    staff.availability,
  );

export const canSelectAssignee = (
  staff: TaskAssignee,
  tasks?: MyTask[],
  capacityByUserId?: Map<string, AssignCapacitySnapshot>,
): boolean => {
  const fromCapacity = canSelectAssigneeWithCapacity(staff, capacityByUserId);
  if (fromCapacity != null) return fromCapacity;

  // Capacity % / Overloaded no longer blocks; only leave does.
  if (staff.availability === 'on_leave') return false;
  void tasks;
  return true;
};

export const queueActionLabel = (
  task: MyTask,
  view: CreativeQueueView,
  role?: Role,
  userId?: string,
): string => {
  if (view === 'ch') {
    if (isReturnedToPm(task) && canRehandCreativeToCH(role)) {
      return 'Return to CH';
    }
    if (isAwaitingCh(task)) {
      if (!canProcessChQueue(role)) return 'View';
      return needsChBrief(task) ? 'Add brief' : 'Assign CM';
    }
    if (canEditCreativePipelineTask(task, role, userId)) return 'Edit';
    return 'View';
  }
  if (isAwaitingCm(task)) return 'Assign Staff';
  if (canEditCreativePipelineTask(task, role, userId)) return 'Edit';
  return 'View';
};

/**
 * Staff (assignee) may Confirm / Từ chối after CM giao (assigned_staff / split child).
 * Uses the same status PATCH; BE rolls declined creative work back to CM.
 */
export const canStaffConfirmOrDeclineCreative = (
  task: MyTask,
  userId: string | undefined,
  role: Role | undefined,
): boolean => {
  if (!userId || role == null) return false;
  if (!isCreativeDeptTask(task) || isRevisionTask(task)) return false;
  if (task.staffConfirmation !== 'not_updated') return false;
  if (resolveEffectivePipelineStage(task) !== 'assigned_staff') return false;
  // CM parked on awaiting_cm uses refuse CTA instead.
  if (isAwaitingCm(task)) return false;
  return task.staff.some((member) => member.userId === userId);
};

/**
 * Owning CM may refuse an awaiting_cm handoff → returns to CH.
 * Admin/PM are not allowed — handoff chain is PM → CH → CM.
 */
export const canCmRefuseCreativeAssignment = (
  task: MyTask,
  userId: string | undefined,
  role: Role | undefined,
): boolean => {
  if (!isAwaitingCm(task)) return false;
  if (task.staffConfirmation === 'finished' || task.staffConfirmation === 'cancelled') return false;
  if (task.staffConfirmation === 'decline') return false;
  if (role !== ROLES.CREATIVE_MANAGER) return false;
  return Boolean(userId && isAssignedToUser(task, userId));
};

/**
 * CH may refuse an awaiting_ch handoff from PM → returned_to_pm.
 * Admin/PM are not allowed — only the Creative Head in the chain.
 */
export const canChRefuseCreativeHandoff = (task: MyTask, role: Role | undefined): boolean => {
  if (role !== ROLES.CREATIVE_HEAD) return false;
  if (!isAwaitingCh(task)) return false;
  if (task.staffConfirmation === 'finished' || task.staffConfirmation === 'cancelled') return false;
  if (task.staffConfirmation === 'decline') return false;
  return isCreativeDeptTask(task) && !isRevisionTask(task);
};

/** Mirror BE RehandCreativeToCH for mock mode. */
export const applyCreativeRehandToCH = (task: MyTask): MyTask => {
  if (!isReturnedToPm(task) || !isCreativePipelineParent(task)) {
    throw new Error(
      'Only return to the CH queue when the task was refused by CH (returned_to_pm).',
    );
  }
  return {
    ...task,
    staffConfirmation: 'not_updated',
    pipelineStage: 'awaiting_ch',
    creativeManager: undefined,
    staff: [],
  };
};

/**
 * Mirror BE creative decline rollback for mock mode.
 * return_to_ch / return_to_cm reset to not_updated for queue re-entry.
 * return_to_pm keeps sticky decline and leaves the Creative board.
 * Revision / non-creative: keep decline status (flat).
 * Throws when creative decline is not allowed for the current stage.
 */
export const applyCreativeDeclineRollback = (task: MyTask): MyTask => {
  if (!isCreativeDeptTask(task) || isRevisionTask(task)) return task;

  const stage = resolveEffectivePipelineStage(task);

  if (stage === 'split') {
    throw new Error('Cannot decline a split Creative parent. Handle each subtask instead.');
  }

  if (stage === 'awaiting_ch') {
    return {
      ...task,
      staffConfirmation: 'decline',
      pipelineStage: 'returned_to_pm',
      creativeManager: undefined,
      staff: [],
    };
  }

  if (stage === 'awaiting_cm') {
    return {
      ...task,
      staffConfirmation: 'not_updated',
      pipelineStage: 'awaiting_ch',
      creativeManager: undefined,
      staff: [],
    };
  }

  if (stage === 'assigned_staff' && task.creativeManager?.userId) {
    const cm = task.creativeManager;
    const cmStaff: TaskAssignee = {
      code: cm.code,
      name: cm.name,
      userId: cm.userId,
      role: ROLES.CREATIVE_MANAGER,
    };
    return {
      ...task,
      staffConfirmation: 'not_updated',
      pipelineStage: task.parentTaskId ? task.pipelineStage : 'awaiting_cm',
      staff: [cmStaff],
    };
  }

  throw new Error('Cannot decline this Creative task at the current stage.');
};

export const staffOptionKeyOf = staffOptionKey;
