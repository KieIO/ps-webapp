import type { TaskConfirmationStatus } from '../../schemas/task.schema';
import {
  resolveTaskSummaryBucket,
  TASK_SUMMARY_BUCKET_LABELS,
  TASK_SUMMARY_BUCKET_VARIANT,
} from '../../utils/taskConfirmationSummary';
import { StatusPill } from '@/shared/ui/StatusPill/StatusPill';

interface TaskConfirmationBadgeProps {
  status: TaskConfirmationStatus;
  /** Needed to split finished → Cần đánh giá vs Hoàn thành. */
  completionPercent?: number | null;
  pmEvaluation?: string | null;
  /** Split parent: CM package scored by Creative Head (handoff layer). */
  handoffCompletionPercent?: number | null;
  handoffEvaluation?: string | null;
  handoffNote?: string | null;
  /** Creative parent: Creative Head scored by PM (`ch` layer). */
  chCompletionPercent?: number | null;
  chEvaluation?: string | null;
  chNote?: string | null;
  className?: string;
}

export function TaskConfirmationBadge({
  status,
  completionPercent,
  pmEvaluation,
  handoffCompletionPercent,
  handoffEvaluation,
  handoffNote,
  chCompletionPercent,
  chEvaluation,
  chNote,
  className,
}: TaskConfirmationBadgeProps) {
  const bucket = resolveTaskSummaryBucket({
    staffConfirmation: status,
    completionPercent: completionPercent ?? undefined,
    pmEvaluation: pmEvaluation ?? undefined,
    handoffCompletionPercent: handoffCompletionPercent ?? undefined,
    handoffEvaluation: handoffEvaluation ?? undefined,
    handoffNote: handoffNote ?? undefined,
    chCompletionPercent: chCompletionPercent ?? undefined,
    chEvaluation: chEvaluation ?? undefined,
    chNote: chNote ?? undefined,
  });

  return (
    <StatusPill
      label={TASK_SUMMARY_BUCKET_LABELS[bucket]}
      variant={TASK_SUMMARY_BUCKET_VARIANT[bucket]}
      className={className}
    />
  );
}
