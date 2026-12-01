import { useState } from 'react';
import { Alert, message } from 'antd';
import type { UserDepartment } from '@/features/users/constants';
import { getDefaultCapacityMonthlyFilters } from '../../constants';
import { useCapacityMonthly } from '../../hooks/useCapacityMonthly';
import type { CapacityMonthlyFilters as CapacityMonthlyFiltersValue } from '../../schemas/capacityMonthly.schema';
import { exportCapacityMonthlyToCsv } from '../../utils/exportCapacityMonthly';
import { CAPACITY_HEAT_LEGEND, SLIDES_HEAT_LEGEND } from '../../utils/monthlyHeatmapBuckets';
import { CapacityMonthlyFilters } from '../CapacityMonthlyFilters/CapacityMonthlyFilters';
import { CapacityMonthlySummaryStrip } from '../CapacityMonthlySummaryStrip/CapacityMonthlySummaryStrip';
import { MonthlyDepartmentGrid } from '../MonthlyDepartmentGrid/MonthlyDepartmentGrid';
import styles from './CapacityMonthlyList.module.scss';

type MonthFilters = Extract<CapacityMonthlyFiltersValue, { mode: 'month' }>;

const EMPTY_SUMMARY = {
  totalProjects: 0,
  totalSlides: 0,
  workingDays: 0,
  dayCount: 0,
};

export function CapacityMonthlyList() {
  const [filters, setFilters] = useState<MonthFilters>(getDefaultCapacityMonthlyFilters);
  const [department, setDepartment] = useState<UserDepartment | undefined>();
  const [exporting, setExporting] = useState(false);
  const { data, isLoading, isError, error } = useCapacityMonthly(filters);

  const workingDays = data?.summary.workingDays ?? 0;

  const handleExport = () => {
    if (!data || data.days.length === 0) {
      message.warning('No capacity data to export.');
      return;
    }

    setExporting(true);
    try {
      exportCapacityMonthlyToCsv(data, filters);
      message.success('Export downloaded.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <CapacityMonthlyFilters
        filters={filters}
        department={department}
        onChange={setFilters}
        onDepartmentChange={setDepartment}
        onExport={handleExport}
        exporting={exporting}
        exportDisabled={isLoading || isError}
      />

      <CapacityMonthlySummaryStrip
        summary={data?.summary ?? EMPTY_SUMMARY}
        filters={filters}
        loading={isLoading}
      />

      <div className={styles.board}>
        {isError ? (
          <Alert
            type="error"
            showIcon
            className={styles.alert}
            message="Could not load monthly capacity data"
            description={error instanceof Error ? error.message : 'Please try again.'}
          />
        ) : null}

        <article className={styles.panel}>
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleBlock}>
              <h2 className={styles.panelTitle}>Daily capacity utilization</h2>
              <p className={styles.panelSubtitle}>
                Department-weighted capacity %; average across {workingDays || '—'} working days
              </p>
            </div>
            <ul className={styles.legend} aria-label="Capacity legend">
              {CAPACITY_HEAT_LEGEND.map((item) => (
                <li key={item.key} className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles[`swatchCapacity_${item.bucket}`]}`} />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </header>

          {isLoading ? (
            <div className={styles.loading}>Loading heatmap…</div>
          ) : (data?.days.length ?? 0) === 0 ? (
            <div className={styles.empty}>No data for this period.</div>
          ) : (
            <div className={styles.scrollArea}>
              <MonthlyDepartmentGrid
                days={data?.days ?? []}
                metric="capacity"
                department={department}
              />
            </div>
          )}
        </article>

        <article className={styles.panel}>
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleBlock}>
              <h2 className={styles.panelTitle}>Daily slide output</h2>
              <p className={styles.panelSubtitle}>Total completed task volume per day</p>
            </div>
            <ul className={styles.legend} aria-label="Slides legend">
              {SLIDES_HEAT_LEGEND.map((item) => (
                <li key={item.key} className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles[`swatchSlides_${item.bucket}`]}`} />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </header>

          {isLoading ? (
            <div className={styles.loading}>Loading heatmap…</div>
          ) : (data?.days.length ?? 0) === 0 ? (
            <div className={styles.empty}>No data for this period.</div>
          ) : (
            <div className={styles.scrollArea}>
              <MonthlyDepartmentGrid
                days={data?.days ?? []}
                metric="slides"
                department={department}
              />
            </div>
          )}
        </article>
      </div>
    </>
  );
}
