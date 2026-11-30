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
  return value.toLocaleString('vi-VN');
}

function formatInPeriodHint(filters: CapacityMonthlyFilters): string {
  if (filters.mode === 'month') {
    return `Trong tháng ${filters.month}/${filters.year}`;
  }
  return 'Trong kỳ đã chọn';
}

function formatWorkingDaysHint(
  summary: CapacityMonthlySummary,
  filters: CapacityMonthlyFilters,
): string {
  if (filters.mode === 'month') {
    return `Trên ${summary.dayCount} ngày của tháng ${filters.month}`;
  }
  return `Trên ${summary.dayCount} ngày trong kỳ`;
}

export function CapacityMonthlySummaryStrip({
  summary,
  filters,
  loading,
}: CapacityMonthlySummaryStripProps) {
  return (
    <section className={styles.grid} aria-label="Chỉ số capacity theo tháng" aria-busy={loading}>
      <article className={styles.card}>
        <div className={styles.header}>
          <MetricCircleIcon tone="blue">
            <FolderOutlined />
          </MetricCircleIcon>
          <p className={styles.label}>Dự án có task</p>
        </div>
        <p className={styles.value}>{loading ? '—' : formatNumber(summary.totalProjects)}</p>
        <p className={styles.hint}>{formatInPeriodHint(filters)}</p>
      </article>

      <article className={styles.card}>
        <div className={styles.header}>
          <MetricCircleIcon tone="purple">
            <FundProjectionScreenOutlined />
          </MetricCircleIcon>
          <p className={styles.label}>Slides đã giao</p>
        </div>
        <p className={styles.value}>{loading ? '—' : formatNumber(summary.totalSlides)}</p>
        <p className={styles.hint}>Tổng khối lượng task trong kỳ</p>
      </article>

      <article className={styles.card}>
        <div className={styles.header}>
          <MetricCircleIcon tone="ink">
            <CalendarOutlined />
          </MetricCircleIcon>
          <p className={styles.label}>Ngày làm việc</p>
        </div>
        <p className={styles.value}>{loading ? '—' : formatNumber(summary.workingDays)}</p>
        <p className={styles.hint}>{formatWorkingDaysHint(summary, filters)}</p>
      </article>
    </section>
  );
}
