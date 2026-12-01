import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { useProductivityDashboard } from '@/features/productivity/hooks/useProductivityDashboard';
import type { ProductivityMixMetric } from '@/features/productivity/schemas/productivityDashboard.schema';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import type { OverallDashboard } from '../../schemas/overallDashboard.schema';
import styles from './CapacityByDepartmentSection.module.scss';

interface CapacityByDepartmentSectionProps {
  data: OverallDashboard;
  period: { year: number; month: number };
}

const formatPercent = (value: number) =>
  `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;

const formatCount = new Intl.NumberFormat('vi-VN');

const capacityPercent = (workload: number, available: number): number | null =>
  available > 0 ? (workload / available) * 100 : null;

type MixStat = {
  label: string;
  metric: ProductivityMixMetric | undefined;
  hintWhenAvailable: (metric: ProductivityMixMetric) => string;
  status: 'loading' | 'error' | 'ready';
};

function MixStatBlock({ label, metric, hintWhenAvailable, status }: MixStat) {
  if (status !== 'ready' || !metric) {
    return (
      <div className={styles.statBlock}>
        <p className={styles.statLabel}>{label}</p>
        <p className={styles.statUnavailable}>—</p>
        <p className={styles.statHint}>{status === 'error' ? 'Could not load data' : 'Loading…'}</p>
      </div>
    );
  }

  const available = metric.available && metric.percent != null;
  return (
    <div className={styles.statBlock}>
      <p className={styles.statLabel}>{label}</p>
      <p className={available ? styles.statValue : styles.statUnavailable}>
        {available ? formatPercent(metric.percent as number) : '—'}
      </p>
      <p className={styles.statHint}>
        {available ? hintWhenAvailable(metric) : (metric.message ?? 'No data yet')}
      </p>
    </div>
  );
}

export function CapacityByDepartmentSection({ data, period }: CapacityByDepartmentSectionProps) {
  const mixQuery = useProductivityDashboard(period);
  const mix = mixQuery.data;
  const mixStatus: MixStat['status'] = mixQuery.isError
    ? 'error'
    : mixQuery.isLoading || !mix
      ? 'loading'
      : 'ready';

  const project = capacityPercent(
    data.capacity.details.project.workloadPoints,
    data.capacity.details.project.availableCapacityPoints,
  );
  const creative = capacityPercent(
    data.capacity.details.creative.workloadPoints,
    data.capacity.details.creative.availableCapacityPoints,
  );
  const monthLabel = `Month ${data.period.month}/${data.period.year}, updated daily`;

  const columns = [
    {
      key: 'project',
      label: 'Project dept',
      value: project,
      stats: [
        {
          label: '% Implement',
          metric: mix?.projectMix.implement,
          status: mixStatus,
          hintWhenAvailable: (metric: ProductivityMixMetric) =>
            `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} task Implementation`,
        },
        {
          label: '% Rework',
          metric: mix?.projectMix.rework,
          status: mixStatus,
          hintWhenAvailable: (metric: ProductivityMixMetric) =>
            `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} tasks with revision`,
        },
      ] satisfies MixStat[],
    },
    {
      key: 'creative',
      label: 'Creative dept',
      value: creative,
      stats: [
        {
          label: '% Quality control',
          metric: mix?.creativeMix.qualityControl,
          status: mixStatus,
          hintWhenAvailable: (metric: ProductivityMixMetric) =>
            `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} task Quality control`,
        },
        {
          label: '% Rework',
          metric: mix?.creativeMix.rework,
          status: mixStatus,
          hintWhenAvailable: (metric: ProductivityMixMetric) =>
            `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} tasks with revision`,
        },
      ] satisfies MixStat[],
    },
  ] as const;

  return (
    <CardWrapper
      title="Capacity by department"
      subtitle={monthLabel}
      actions={
        <Link to={ROUTES.PRODUCTIVITY} className={styles.actionButton}>
          Productivity report →
        </Link>
      }
      className={styles.card}
    >
      <div className={styles.columns}>
        {columns.map((column) => (
          <div key={column.key} className={styles.column}>
            <div className={styles.head}>
              <p className={styles.label}>{column.label}</p>
              <p className={column.value == null ? styles.unavailable : styles.value}>
                {column.value == null ? 'No data yet' : formatPercent(column.value)}
              </p>
            </div>
            <div className={styles.track} aria-hidden>
              <div
                className={styles.fill}
                style={{ width: `${Math.min(Math.max(column.value ?? 0, 0), 100)}%` }}
              />
            </div>
            <div className={styles.scale} aria-hidden>
              <span>0%</span>
              <span>Target 80%</span>
            </div>
            <div className={styles.statGrid}>
              {column.stats.map((stat) => (
                <MixStatBlock key={stat.label} {...stat} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </CardWrapper>
  );
}
