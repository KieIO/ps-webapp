import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { ROLES, type Role } from '@/config/permissions';
import { TASK_STATUS_OPTIONS } from '../constants';
import type { CreativePipelineStage, MyTask, TaskConfirmationStatus } from '../schemas/task.schema';
import { isRevisionTask } from './taskRevision';

/** Stages where the owning CM may manually set parent/handoff status (not split children). */
const CM_MANUAL_STATUS_STAGES = new Set<CreativePipelineStage>([
  'awaiting_cm',
  'assigned_staff',
  'split',
]);

type TaskStatusGate = Pick<MyTask, 'staffConfirmation' | 'staff'> &
  Partial<Pick<MyTask, 'creativeManager' | 'pipelineStage' | 'parentTaskId' | 'taskKind'>>;

export const CANCELLED_TASK_STATUS: TaskConfirmationStatus = 'cancelled';

export const isCancelledTaskStatus = (status: TaskConfirmationStatus): boolean =>
  status === CANCELLED_TASK_STATUS;

export const isCancelledTask = (task: Pick<MyTask, 'staffConfirmation'>): boolean =>
  isCancelledTaskStatus(task.staffConfirmation);

/** Finished / cancelled tasks cannot have meta (deadline, level, …) edited. */
export const isTaskMetaEditLockedByStatus = (status: TaskConfirmationStatus | undefined): boolean =>
  status === 'finished' || status === 'cancelled';

/** Banner when opening Edit on a finished/cancelled task (read-only). */
export const TASK_META_EDIT_STATUS_LOCKED_MESSAGE = (status: TaskConfirmationStatus): string =>
  status === 'cancelled'
    ? 'Task is Cancelled — editing is locked.'
    : 'Task is Completed — editing is locked.';

/** Employees cannot set a task to cancelled; PM+ (and Head/Admin) can. */
export const canCancelTask = (role: Role | undefined): boolean =>
  role != null && role !== ROLES.EMPLOYEE;

/**
 * Who may open the Edit UI (including read-only on finished/cancelled).
 * Write access still goes through canEditTaskMeta.
 */
export const canOpenTaskMetaEdit = (
  task: Pick<MyTask, 'staffConfirmation' | 'createdById'> | null | undefined,
  role: Role | undefined,
  userId: string | undefined,
): boolean => {
  if (!role || !task) return false;
  if (role === ROLES.ADMIN || role === ROLES.HEAD || role === ROLES.PM) return true;
  if (userId && task.createdById && userId === task.createdById) return true;
  return false;
};

/**
 * Meta edit (deadline, brief, …): Admin (incl. finished/cancelled), Head, PM, or creator.
 * Deadline Creative is narrower (Admin / Head / creator) — see canEditCreativeDeadlineMeta.
 * Non-admin roles stay locked on finished/cancelled. CH/CM use pipeline drawers.
 */
export const canEditTaskMeta = (
  task: Pick<MyTask, 'staffConfirmation' | 'createdById'> | null | undefined,
  role: Role | undefined,
  userId: string | undefined,
): boolean => {
  if (!canOpenTaskMetaEdit(task, role, userId)) return false;
  if (role === ROLES.ADMIN) return true;
  if (!task || isTaskMetaEditLockedByStatus(task.staffConfirmation)) return false;
  return true;
};

/** @deprecated Prefer canEditTaskMeta(task, role, userId). Role-only check kept for delete gating. */
export const canEditTask = (role: Role | undefined): boolean =>
  role != null && role !== ROLES.EMPLOYEE && role !== ROLES.CREATIVE_MANAGER;

/** Employees cannot delete tasks; PM+ (and Head/Admin) can. CM uses pipeline flows only. */
export const canDeleteTask = (role: Role | undefined): boolean =>
  role != null && role !== ROLES.EMPLOYEE && role !== ROLES.CREATIVE_MANAGER;

/** True when the task has at least one linked assignee account. */
export const taskHasAssignedStaff = (task: Pick<MyTask, 'staff'>): boolean =>
  task.staff.some((member) => Boolean(member.userId));

/** Current user is on the task's staff assignee list. */
export const isTaskAssignee = (task: Pick<MyTask, 'staff'>, userId: string | undefined): boolean =>
  Boolean(userId && task.staff.some((member) => member.userId === userId));

/**
 * Owning CM may set status on Creative parent/handoff rows.
 * Split children stay assignee-only (displayed staff is the executor; CM is not).
 * Split parents often show child staff in `staff` while BE parks CM as assignee — use CM id.
 */
export const isOwningCreativeManagerForStatus = (
  task: Partial<Pick<MyTask, 'creativeManager' | 'pipelineStage' | 'parentTaskId' | 'taskKind'>>,
  role: Role | undefined,
  userId: string | undefined,
): boolean => {
  if (role !== ROLES.CREATIVE_MANAGER || !userId) return false;
  if (task.creativeManager?.userId !== userId) return false;
  // Split children: status is staff-only (same rule that caused the CM 403 on task con).
  const isSplitChild =
    Boolean(task.parentTaskId) &&
    !isRevisionTask(task) &&
    (task.taskKind === 'split' || !task.taskKind);
  if (isSplitChild) return false;
  const stage = task.pipelineStage;
  if (stage == null) return true;
  return CM_MANUAL_STATUS_STAGES.has(stage);
};

/**
 * Who may change staffConfirmation (task status):
 * - Cancelled → Admin only
 * - No assignee yet → anyone who can open the status UI
 * - Has assignee → assigned staff, Admin, or owning CM on Creative parent/handoff (not split children)
 * CM refuse / staff Confirm still use dedicated CTAs.
 */
export const canChangeTaskStatus = (
  task: TaskStatusGate,
  role: Role | undefined,
  userId?: string,
): boolean => {
  if (!role) return false;
  if (isCancelledTask(task)) return role === ROLES.ADMIN;
  if (!taskHasAssignedStaff(task)) return true;
  if (role === ROLES.ADMIN) return true;
  if (isTaskAssignee(task, userId)) return true;
  return isOwningCreativeManagerForStatus(task, role, userId);
};

export const isTransitioningToCancelled = (
  current: TaskConfirmationStatus,
  next: TaskConfirmationStatus,
): boolean => isCancelledTaskStatus(next) && !isCancelledTaskStatus(current);

/**
 * @deprecated Prefer `TASK_SUMMARY_BUCKET_OPTIONS` — status UI uses summary buckets.
 * Kept for any raw API-status tooling.
 */
export const getTaskStatusOptionsForRole = (
  role: Role | undefined,
  currentStatus?: TaskConfirmationStatus,
) =>
  TASK_STATUS_OPTIONS.filter((option) => {
    if (option.value !== CANCELLED_TASK_STATUS) return true;
    if (currentStatus === CANCELLED_TASK_STATUS) return true;
    return canCancelTask(role);
  });

export const TASK_STATUS_LOCKED_MESSAGE =
  'This task is cancelled. Only an admin can change its status.';

export const TASK_STATUS_ASSIGNEE_ONLY_MESSAGE = 'Only the assigned staff can update this status.';

/** Confirm copy — destructive-status pattern: consequence first, clear primary CTA. */
export const TASK_CANCEL_CONFIRM = {
  title: 'Cancel this task?',
  content:
    'The task stays in the list, but its status will be locked. Only Admin can reopen it later.',
  okText: 'Cancel task',
  cancelText: 'Go back',
} as const;

/** Returns true when the user confirms cancel. */
export const confirmCancelTask = (): Promise<boolean> =>
  new Promise((resolve) => {
    openConfirmModal({
      title: TASK_CANCEL_CONFIRM.title,
      content: TASK_CANCEL_CONFIRM.content,
      okText: TASK_CANCEL_CONFIRM.okText,
      cancelText: TASK_CANCEL_CONFIRM.cancelText,
      tone: 'danger',
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    });
  });
