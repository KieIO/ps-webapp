import {
  TASK_SUMMARY_BUCKET_LABELS,
  type TaskConfirmationSummary,
} from '../../utils/taskConfirmationSummary';
import styles from './TaskConfirmationSummaryBar.module.scss';

interface TaskConfirmationSummaryBarProps {
  summary: TaskConfirmationSummary;
}

export function TaskConfirmationSummaryBar({ summary }: TaskConfirmationSummaryBarProps) {
  return (
    <div className={styles.bar} aria-label="Tổng hợp trạng thái task">
      <span className={styles.pillTotal}>
        <span className={styles.dot} aria-hidden />
        Tổng: {summary.total}
      </span>
      <span className={styles.pillUnconfirmed}>
        <span className={styles.dot} aria-hidden />
        {TASK_SUMMARY_BUCKET_LABELS.unconfirmed}: {summary.unconfirmed}
      </span>
      <span className={styles.pillInProgress}>
        <span className={styles.dot} aria-hidden />
        {TASK_SUMMARY_BUCKET_LABELS.inProgress}: {summary.inProgress}
      </span>
      <span className={styles.pillNeedsEvaluation}>
        <span className={styles.dot} aria-hidden />
        {TASK_SUMMARY_BUCKET_LABELS.needsEvaluation}: {summary.needsEvaluation}
      </span>
      <span className={styles.pillDeclined}>
        <span className={styles.dot} aria-hidden />
        {TASK_SUMMARY_BUCKET_LABELS.declined}: {summary.declined}
      </span>
      <span className={styles.pillCancelled}>
        <span className={styles.dot} aria-hidden />
        {TASK_SUMMARY_BUCKET_LABELS.cancelled}: {summary.cancelled}
      </span>
      <span className={styles.pillCompleted}>
        <span className={styles.dot} aria-hidden />
        {TASK_SUMMARY_BUCKET_LABELS.completed}: {summary.completed}
      </span>
    </div>
  );
}
