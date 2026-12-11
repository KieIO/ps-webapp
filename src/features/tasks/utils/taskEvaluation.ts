import { ROLES, type Role } from '@/config/permissions';
import type { MyTask } from '../schemas/task.schema';
import {
  isCreativeDeptTask,
  isSplitChildTask,
  isSplitParentTask,
  resolveEffectivePipelineStage,
} from './creativePipeline';
import { isRevisionTask } from './taskRevision';

export type EvaluationWriteLayer = 'staff' | 'handoff' | 'ch';

/** Tab Evaluation + Evaluate modal titles. */
export const EVALUATION_LAYER_TITLES: Record<EvaluationWriteLayer, string> = {
  ch: 'Creative Head evaluation (by PM)',
  handoff: 'CM package evaluation (by Creative Head)',
  staff: 'Staff evaluation (by Creative Manager)',
};

/** Short list badges; tooltip uses `EVALUATION_LAYER_TITLES`. */
export const EVALUATION_LAYER_BADGE_LABELS: Record<EvaluationWriteLayer, string> = {
  ch: 'CH evaluated',
  handoff: 'CM pkg evaluated',
  staff: 'Staff evaluated',
};

/**
 * Parent where CH/Head may score the CM package (handoff layer):
 * split parent after CM ran assign-staff (min 1 child).
 */
export const canEvaluateCmHandoffPackage = (task: MyTask): boolean => {
  if (!isCreativeDeptTask(task) || isSplitChildTask(task) || isRevisionTask(task)) {
    return false;
  }
  return isSplitParentTask(task);
};

/**
 * Creative parent after CH assigned a CM (awaiting_cm / assigned_staff / split).
 * PM may score Creative Head from this point (same window idea as CH→CM).
 */
export const isCreativePastChToCmHandoff = (task: MyTask): boolean => {
  if (!isCreativeDeptTask(task) || isSplitChildTask(task) || isRevisionTask(task)) {
    return false;
  }
  const stage = resolveEffectivePipelineStage(task);
  return stage === 'awaiting_cm' || stage === 'assigned_staff' || stage === 'split';
};

export const hasHandoffEvaluation = (
  task: Partial<Pick<MyTask, 'handoffCompletionPercent' | 'handoffEvaluation' | 'handoffNote'>>,
): boolean =>
  task.handoffCompletionPercent != null ||
  Boolean(task.handoffEvaluation?.trim()) ||
  Boolean(task.handoffNote?.trim());

export const hasChEvaluation = (
  task: Partial<Pick<MyTask, 'chCompletionPercent' | 'chEvaluation' | 'chNote'>>,
): boolean =>
  task.chCompletionPercent != null ||
  Boolean(task.chEvaluation?.trim()) ||
  Boolean(task.chNote?.trim());

/**
 * Which score a save updates.
 * - Handoff package (split parent): handoff (CH/Head→CM) + ch (PM→CH);
 *   staff scores live on children only
 * - Creative past CH→CM (incl. awaiting_cm): PM writes `ch`
 * - Other shapes: single staff score
 */
export const resolveEvaluationWriteLayer = (
  role: Role | undefined,
  task: MyTask,
  requested?: string | null,
): EvaluationWriteLayer => {
  const asked = requested?.trim() ?? '';

  if (asked === 'ch') {
    if (!isCreativePastChToCmHandoff(task)) {
      throw new Error('Creative Head evaluation is only available after CH assigns a CM');
    }
    if (role === ROLES.ADMIN || role === ROLES.PM) return 'ch';
    throw new Error('Only PM (or Admin) can evaluate Creative Head');
  }

  if (canEvaluateCmHandoffPackage(task)) {
    if (role === ROLES.CREATIVE_MANAGER) {
      throw new Error('Evaluate Staff on each subtask, not on the split parent');
    }

    let layer = asked;
    if (!layer) {
      if (role === ROLES.PM) layer = 'ch';
      else if (role === ROLES.ADMIN) {
        throw new Error('Select an evaluation layer (handoff or ch)');
      } else layer = 'handoff';
    }
    if (layer === 'staff') {
      throw new Error('Evaluate Staff on each subtask, not on the split parent');
    }
    if (layer !== 'handoff' && layer !== 'ch') {
      throw new Error('Invalid evaluation layer');
    }
    if (role === ROLES.ADMIN) return layer as EvaluationWriteLayer;
    if (role === ROLES.PM) {
      if (layer !== 'ch') {
        throw new Error('PM evaluates Creative Head, not Staff or the CM package');
      }
      return 'ch';
    }
    if (role === ROLES.CREATIVE_HEAD || role === ROLES.HEAD) {
      if (layer !== 'handoff') {
        throw new Error('Evaluate the CM package, not Staff results');
      }
      return 'handoff';
    }
    throw new Error('You cannot evaluate this task at this layer');
  }

  if (asked === 'handoff') {
    throw new Error('CM package evaluation is only available after CM splits subtasks');
  }
  if (asked && asked !== 'staff' && asked !== 'ch') {
    throw new Error('Invalid evaluation layer');
  }
  // PM / Admin on creative after CH→CM: dedicated CH score (not the staff/CM fields).
  if (
    (role === ROLES.PM || role === ROLES.ADMIN) &&
    isCreativePastChToCmHandoff(task) &&
    (!asked || asked === 'ch')
  ) {
    return 'ch';
  }
  // CH/Head never write Staff fields on Creative — only handoff on split parents.
  if ((role === ROLES.CREATIVE_HEAD || role === ROLES.HEAD) && isCreativeDeptTask(task)) {
    throw new Error('Creative Head evaluates the CM package after CM splits subtasks');
  }
  if (!canEvaluateTaskLayer(role, task)) {
    throw new Error('You cannot evaluate this task at this layer');
  }
  return 'staff';
};

export const resolveEvaluationWriteLayerSafe = (
  role: Role | undefined,
  task: MyTask,
): EvaluationWriteLayer | undefined => {
  try {
    return resolveEvaluationWriteLayer(role, task);
  } catch {
    return undefined;
  }
};

/**
 * Layered evaluation visibility / CTA:
 * - PM: project staff; creative parents only after CH→CM
 * - CH / Head: Creative handoff on split parent; never Staff fields
 * - CM: staff execution on split children (and non-creative)
 * - Admin: any layer
 */
export const canEvaluateTaskLayer = (role: Role | undefined, task: MyTask): boolean => {
  if (!role || role === ROLES.EMPLOYEE) return false;
  if (role === ROLES.ADMIN) return true;

  if (role === ROLES.CREATIVE_MANAGER) {
    if (isSplitChildTask(task)) return true;
    if (isSplitParentTask(task)) return false;
    if (!isCreativeDeptTask(task)) return true;
    return false;
  }

  if (role === ROLES.PM) {
    if (isSplitChildTask(task)) return false;
    if (isCreativeDeptTask(task)) return isCreativePastChToCmHandoff(task);
    return true;
  }

  // Creative Head / Department Head — package parent only (no split children).
  if (isSplitChildTask(task)) return false;
  if ((role === ROLES.CREATIVE_HEAD || role === ROLES.HEAD) && isCreativeDeptTask(task)) {
    return canEvaluateCmHandoffPackage(task);
  }
  return true;
};

/**
 * Short tooltip when Evaluate is shown but disabled (list / detail).
 * Returns null when the actor may evaluate this task.
 * Copy stays human readable (no hyphen punctuation).
 */
export const resolveEvaluateUnavailableReason = (
  role: Role | undefined,
  task: MyTask,
): string | null => {
  if (canEvaluateTaskLayer(role, task)) return null;

  if (!role || role === ROLES.EMPLOYEE) {
    return 'You cannot evaluate this task';
  }

  if (role === ROLES.PM) {
    if (isSplitChildTask(task)) {
      return 'Evaluate on the parent task, not a subtask';
    }
    if (isCreativeDeptTask(task) && !isCreativePastChToCmHandoff(task)) {
      return 'Wait until Creative Head assigns a Creative Manager';
    }
  }

  if (role === ROLES.CREATIVE_MANAGER) {
    if (isSplitParentTask(task)) {
      return 'Evaluate Staff on each subtask';
    }
    if (isCreativeDeptTask(task)) {
      return 'Only evaluate subtasks already assigned to Staff';
    }
  }

  if (role === ROLES.CREATIVE_HEAD || role === ROLES.HEAD) {
    if (isSplitChildTask(task)) {
      return 'Evaluate on the parent task, not a subtask';
    }
    if (isCreativeDeptTask(task) && !canEvaluateCmHandoffPackage(task)) {
      return 'Wait until the task is split into subtasks before evaluating the CM package';
    }
  }

  return 'This task cannot be evaluated';
};
