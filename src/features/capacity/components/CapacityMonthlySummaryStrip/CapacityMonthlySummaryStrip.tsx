import type { ReactNode } from 'react';
import { CalendarOutlined, FolderOutlined, FundProjectionScreenOutlined } from '@ant-design/icons';
import type { CapacityMonthlyFilters } from '../../schemas/capacityMonthly.schema';
import type { CapacityMonthlySummary } from '../../schemas/capacityMonthly.schema';
import styles from './CapacityMonthlySummaryStrip.module.scss';

type MetricTone = 'blue' | 'purple' | 'ink';

function MetricCircleIcon({ tone, children }: { tone: MetricTone; children: ReactNode }) {
  return (
    <span className={`${styles.metricCircle} ${styles[`metricCircle_${tone}`]}`} aria-hidden>
      {children}
    </span>
  );
}

interface CapacityMonthlySummaryStripProps {
  summary: CapacityMonthlySummary;
  filters: CapacityMonthlyFilters;
  loading?: boolean;
}

function formatNumber(value: number) {
  return value.toLocaleString('en-US');
}

function formatInPeriodHint(filters: CapacityMonthlyFilters): string {
  if (filters.mode === 'month') {
    return `In ${filters.month}/${filters.year}`;
  }
  return 'In the selected period';
}

function formatWorkingDaysHint(
  summary: CapacityMonthlySummary,
  filters: CapacityMonthlyFilters,
): string {
  if (filters.mode === 'month') {
    return `Across ${summary.dayCount} days in month ${filters.month}`;
  }
  return `Across ${summary.dayCount} days in the period`;
}

export function CapacityMonthlySummaryStrip({
  summary,
  filters,
  loading,
}: CapacityMonthlySummaryStripProps) {
  return (
    <section className={styles.grid} aria-label="Monthly capacity metrics" aria-busy={loading}>
      <article className={styles.card}>
        <div className={styles.header}>
          <MetricCircleIcon tone="blue">
            <FolderOutlined />
          </MetricCircleIcon>
          <p className={styles.label}>Projects with tasks</p>
        </div>
        <p className={styles.value}>{loading ? '—' : formatNumber(summary.totalProjects)}</p>
        <p className={styles.hint}>{formatInPeriodHint(filters)}</p>
      </article>

      <article className={styles.card}>
        <div className={styles.header}>
          <MetricCircleIcon tone="purple">
            <FundProjectionScreenOutlined />
          </MetricCircleIcon>
          <p className={styles.label}>Slides delivered</p>
        </div>
        <p className={styles.value}>{loading ? '—' : formatNumber(summary.totalSlides)}</p>
        <p className={styles.hint}>Total task volume in the period</p>
      </article>

      <article className={styles.card}>
        <div className={styles.header}>
          <MetricCircleIcon tone="ink">
            <CalendarOutlined />
          </MetricCircleIcon>
          <p className={styles.label}>Working days</p>
        </div>
        <p className={styles.value}>{loading ? '—' : formatNumber(summary.workingDays)}</p>
        <p className={styles.hint}>{formatWorkingDaysHint(summary, filters)}</p>
      </article>
    </section>
  );
}
