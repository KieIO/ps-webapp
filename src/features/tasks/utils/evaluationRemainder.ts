import type { MyTask } from '../schemas/task.schema';
import { deriveCompletedQuantityFromPercent } from './evaluationCompletion';
import { isQaSplitChildTask, isSplitChildTask, isSplitParentTask } from './creativePipeline';
import { EVALUATION_LAYER_BADGE_LABELS } from './taskEvaluation';

export const computeAcceptedRemainderQuantity = (
  assignedQuantity: number,
  acceptedQuantity: number,
): number => {
  if (assignedQuantity <= 0) return 0;
  const accepted = Math.min(
    Math.max(0, Math.round(acceptedQuantity)),
    Math.round(assignedQuantity),
  );
  return Math.round(assignedQuantity) - accepted;
};

/**
 * CM may spawn a remainder sibling when evaluating a finished split child
 * and accepting strictly less than the assigned quantity.
 */
export const canSpawnEvaluationRemainder = (task: MyTask, acceptedQuantity: number): boolean => {
  if (!isSplitChildTask(task)) return false;
  if (task.staffConfirmation !== 'finished') return false;
  if (!task.parentTaskId) return false;
  if (task.evaluationRemainderTaskId) return false;
  const assigned = Math.round(task.quantity ?? 0);
  if (assigned <= 0) return false;
  const accepted = Math.round(acceptedQuantity);
  if (accepted < 0 || accepted >= assigned) return false;
  return true;
};

/** Default evaluate note after CM accepts a partial quantity and spawns a remainder. */
export const buildEvaluationRemainderAutoNote = (input: {
  acceptedQuantity: number;
  originalAssignedQuantity: number;
  remainderTaskCode: string;
  remainderQuantity: number;
}): string =>
  `CM accepted ${Math.round(input.acceptedQuantity)}/${Math.round(input.originalAssignedQuantity)} · created ${input.remainderTaskCode} (${Math.round(input.remainderQuantity)})`;

export const hasCmEvaluation = (
  task: Partial<Pick<MyTask, 'completionPercent' | 'pmEvaluation'>>,
): boolean => task.completionPercent != null || Boolean(task.pmEvaluation?.trim());

/**
 * Partial-acceptance label after remainder spawn only (`Đạt 3/15`).
 * Null for plain evaluate — avoids redundant `Đạt 40` next to Quantity 40.
 */
export const formatEvaluationAcceptedLabel = (
  task: Pick<MyTask, 'quantity' | 'originalAssignedQuantity'>,
): string | null => {
  const original =
    task.originalAssignedQuantity != null ? Math.round(task.originalAssignedQuantity) : null;
  if (original == null || original <= 0) return null;
  const accepted = Math.round(task.quantity ?? 0);
  return `Accepted ${accepted}/${original}`;
};

/** CM→Staff list/detail badge (no remainder spawn). */
export const EVALUATED_BADGE_LABEL = EVALUATION_LAYER_BADGE_LABELS.staff;

/** List/detail badge: `Đạt x/y` after spawn, otherwise `Đã ĐG Staff`. */
export const formatEvaluationBadgeLabel = (
  task: Pick<MyTask, 'quantity' | 'originalAssignedQuantity'>,
): string => formatEvaluationAcceptedLabel(task) ?? EVALUATED_BADGE_LABEL;

/** Task nguyên: not a split child and not a split parent. */
export const isWholeTask = (task: MyTask): boolean =>
  !isSplitChildTask(task) && !isSplitParentTask(task);

export const WHOLE_TASK_QUANTITY_TOOLTIP =
  'This applies only to unsplit tasks. Subtasks and split parents do not show this status because their quantities are calculated differently.';

export const EVALUATION_QUANTITY_TOOLTIP =
  'Accepted quantity from evaluation vs assigned SL. Remaining quantity was not accepted in this evaluation (may be split into a new task).';

/**
 * Same wording as Evaluate modal «Tóm tắt»: `Đạt 16 / 31 · Còn 15`.
 * Null when not evaluated, full acceptance, or assigned qty unknown.
 */
export const formatEvaluationQuantitySummary = (task: MyTask): string | null => {
  if (!hasCmEvaluation(task)) return null;

  const currentQty = Math.round(task.quantity ?? 0);
  const originalAssigned =
    task.originalAssignedQuantity != null ? Math.round(task.originalAssignedQuantity) : null;
  const assigned = originalAssigned != null && originalAssigned > 0 ? originalAssigned : currentQty;
  if (assigned <= 0) return null;

  const remainderSpawned =
    Boolean(task.evaluationRemainderTaskId) &&
    originalAssigned != null &&
    currentQty < originalAssigned;

  let achieved: number;
  let remaining: number;

  if (remainderSpawned) {
    achieved = currentQty;
    remaining =
      task.evaluationRemainderQuantity != null
        ? Math.round(task.evaluationRemainderQuantity)
        : Math.max(0, assigned - achieved);
  } else if (task.completionPercent != null) {
    achieved = deriveCompletedQuantityFromPercent(task.completionPercent, assigned);
    remaining = Math.max(0, assigned - achieved);
  } else {
    return null;
  }

  achieved = Math.min(Math.max(0, achieved), assigned);

  if (remainderSpawned) {
    return `Accepted ${achieved} / ${assigned} · split ${remaining}`;
  }
  if (remaining <= 0) return null;
  return `Accepted ${achieved} / ${assigned} · Remaining ${remaining}`;
};

/**
 * Detail Quantity for a finished whole task when evaluate accepted less than assigned.
 * Uses the same percent → quantity reverse as the evaluate modal. Does not change stored quantity.
 * Null keeps the plain number (not finished, not evaluated, full acceptance, or a split family row).
 */
export const formatFinishedQuantitySummary = (task: MyTask): string | null => {
  if (task.staffConfirmation !== 'finished') return null;
  if (!isWholeTask(task)) return null;
  // Prefer the shared evaluation summary when available (same Đạt wording as the modal).
  const evaluationSummary = formatEvaluationQuantitySummary(task);
  if (evaluationSummary) return evaluationSummary;
  if (task.completionPercent == null) return null;
  const total = Math.round(task.quantity ?? 0);
  if (total <= 0) return null;
  const completed = deriveCompletedQuantityFromPercent(task.completionPercent, total);
  const remaining = total - completed;
  if (remaining <= 0) return null;
  return `Completed ${completed}/${total} (remaining ${remaining})`;
};

/**
 * Compact SL for split-child rows (parent «Task nhỏ» table).
 * Partial finish / evaluate → `5/7` before remainder spawn; after spawn keeps `5/7` via originalAssigned.
 * Full acceptance or no partial signal → plain quantity.
 */
export const formatSplitChildQuantityLabel = (task: MyTask): string => {
  const current = Math.round(task.quantity ?? 0);
  const original =
    task.originalAssignedQuantity != null ? Math.round(task.originalAssignedQuantity) : null;

  if (original != null && original > 0 && current < original) {
    return `${current}/${original}`;
  }

  const assigned = original != null && original > 0 ? original : current;
  if (assigned > 0 && task.staffConfirmation === 'finished' && task.completionPercent != null) {
    const achieved = Math.min(
      assigned,
      Math.max(0, deriveCompletedQuantityFromPercent(task.completionPercent, assigned)),
    );
    if (achieved < assigned) {
      return `${achieved}/${assigned}`;
    }
  }

  return String(current);
};

/**
 * Accepted SL for one split child toward parent Quantity %.
 * Counts only after CM evaluation (Needs evaluation / open → 0).
 * - After remainder spawn (qty &lt; originalAssigned) → current qty (already accepted)
 * - Evaluated → reverse % against assigned (or full qty if % missing but score/note set)
 */
export const resolveSplitChildAchievedQuantity = (child: MyTask): number => {
  if (child.staffConfirmation !== 'finished') return 0;
  if (!hasCmEvaluation(child)) return 0;

  const current = Math.round(child.quantity ?? 0);
  const original =
    child.originalAssignedQuantity != null ? Math.round(child.originalAssignedQuantity) : null;

  if (original != null && original > 0 && current < original) {
    return Math.max(0, current);
  }

  const assigned = original != null && original > 0 ? original : current;
  if (assigned <= 0) return 0;
  if (child.completionPercent != null) {
    return Math.min(
      assigned,
      Math.max(0, deriveCompletedQuantityFromPercent(child.completionPercent, assigned)),
    );
  }
  return Math.max(0, current);
};

/**
 * Parent Quantity % from work children (excludes QA).
 * null when parent has no positive qty or no children to roll up yet.
 */
export const computeSplitParentCompletionPercentFromChildren = (
  parentQuantity: number,
  children: MyTask[],
): number | null => {
  const parentQty = Math.round(parentQuantity);
  if (parentQty <= 0) return null;
  const workChildren = children.filter((child) => !isQaSplitChildTask(child));
  if (workChildren.length === 0) return null;
  const achieved = workChildren.reduce(
    (sum, child) => sum + resolveSplitChildAchievedQuantity(child),
    0,
  );
  return Math.min(100, Math.max(0, Math.round((achieved / parentQty) * 100)));
};

/** Next `-S{n}` code under a split parent (max existing index + 1). */
export const nextSplitChildTaskCode = (parentTaskCode: string, siblings: MyTask[]): string => {
  const escaped = parentTaskCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}-S(\\d+)$`, 'i');
  let max = 0;
  for (const sibling of siblings) {
    const match = sibling.taskCode.match(pattern);
    if (!match) continue;
    max = Math.max(max, Number(match[1]));
  }
  return `${parentTaskCode}-S${max + 1}`;
};
