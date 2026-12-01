import { Progress } from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import homeStyles from '../../styles/homeSection.module.scss';
import type { ManagerCompletedTodaySummary } from '../../utils/managerHomeMetrics';
import styles from './ManagerCompletedTodayCard.module.scss';

interface ManagerCompletedTodayCardProps {
  summary: ManagerCompletedTodaySummary;
  todayLabel: string;
}

export function ManagerCompletedTodayCard({ summary, todayLabel }: ManagerCompletedTodayCardProps) {
  const { completedCount, assignedTodayCount, remainingCount, percent } = summary;

  return (
    <CardWrapper
      title="Tasks completed today"
      subtitle={`${todayLabel} · completed / active today`}
      actions={
        <Link to={ROUTES.PROJECT_TASKS} className={homeStyles.link}>
          Task list
        </Link>
      }
      className={styles.card}
    >
      <div className={styles.valueRow}>
        <span className={styles.value}>
          {completedCount}
          <span className={styles.slash}>/</span>
          {assignedTodayCount}
        </span>
        <span className={styles.percent}>{percent}%</span>
      </div>

      <Progress
        percent={percent}
        showInfo={false}
        size="small"
        strokeColor="var(--color-success, #16a34a)"
        className={styles.progress}
      />

      <p className={styles.hint}>
        {assignedTodayCount === 0
          ? 'No active tasks today in your scope.'
          : remainingCount > 0
            ? `${remainingCount} tasks still incomplete today.`
            : 'All active tasks for today are completed.'}
      </p>
    </CardWrapper>
  );
}
