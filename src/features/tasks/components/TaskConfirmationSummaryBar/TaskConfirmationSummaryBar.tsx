import {
  STATUS_SUMMARY_TOTAL_KEY,
  StatusSummaryBar,
  type StatusSummaryItem,
} from '@/shared/ui/StatusSummaryBar/StatusSummaryBar';
import {
  TASK_SUMMARY_BUCKET_LABELS,
  type TaskConfirmationSummary,
  type TaskSummaryBucket,
} from '../../utils/taskConfirmationSummary';

interface TaskConfirmationSummaryBarProps {
  summary: TaskConfirmationSummary;
  activeBucket?: TaskSummaryBucket;
  onBucketChange?: (bucket: TaskSummaryBucket | undefined) => void;
}

export function TaskConfirmationSummaryBar({
  summary,
  activeBucket,
  onBucketChange,
}: TaskConfirmationSummaryBarProps) {
  const items: StatusSummaryItem[] = [
    { key: STATUS_SUMMARY_TOTAL_KEY, label: `Total: ${summary.total}`, tone: 'neutral' },
    {
      key: 'unconfirmed',
      label: `${TASK_SUMMARY_BUCKET_LABELS.unconfirmed}: ${summary.unconfirmed}`,
      tone: 'pending',
    },
    {
      key: 'inProgress',
      label: `${TASK_SUMMARY_BUCKET_LABELS.inProgress}: ${summary.inProgress}`,
      tone: 'progress',
    },
    {
      key: 'needsEvaluation',
      label: `${TASK_SUMMARY_BUCKET_LABELS.needsEvaluation}: ${summary.needsEvaluation}`,
      tone: 'pending',
    },
    {
      key: 'declined',
      label: `${TASK_SUMMARY_BUCKET_LABELS.declined}: ${summary.declined}`,
      tone: 'danger',
    },
    {
      key: 'cancelled',
      label: `${TASK_SUMMARY_BUCKET_LABELS.cancelled}: ${summary.cancelled}`,
      tone: 'muted',
    },
    {
      key: 'completed',
      label: `${TASK_SUMMARY_BUCKET_LABELS.completed}: ${summary.completed}`,
      tone: 'success',
    },
  ];

  return (
    <StatusSummaryBar
      items={items}
      aria-label="Task status summary"
      activeKey={activeBucket ?? null}
      onSelect={
        onBucketChange
          ? (key) => onBucketChange(key ? (key as TaskSummaryBucket) : undefined)
          : undefined
      }
    />
  );
}
