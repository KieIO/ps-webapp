import classNames from 'classnames';
import dayjs from 'dayjs';
import type {
  CapacityMonthlyDay,
  CapacityMonthlyRowKey,
} from '../../schemas/capacityMonthly.schema';
import { CAPACITY_MONTHLY_ROW_KEYS } from '../../schemas/capacityMonthly.schema';
import type { UserDepartment } from '@/features/users/constants';
import { getCapacityHeatBucket, getSlidesHeatBucket } from '../../utils/monthlyHeatmapBuckets';
import styles from './MonthlyDepartmentGrid.module.scss';

export type MonthlyGridMetric = 'capacity' | 'slides';

const ROW_LABELS: Record<CapacityMonthlyRowKey, string> = {
  total: 'Company-wide',
  creative_hcm: 'Creative HCM',
  project: 'Project',
  creative_ag: 'Creative AG',
};

const FIGMA_ROW_ORDER: CapacityMonthlyRowKey[] = [
  'total',
  'creative_hcm',
  'project',
  'creative_ag',
];

const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

interface MonthlyDepartmentGridProps {
  days: CapacityMonthlyDay[];
  metric: MonthlyGridMetric;
  department?: UserDepartment;
}

function formatCellValue(value: number, metric: MonthlyGridMetric): string {
  if (value <= 0) return '-';
  if (metric === 'capacity') {
    return value.toLocaleString('en-US', {
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });
  }
  return value.toLocaleString('en-US');
}

function formatAvg(value: number | null, metric: MonthlyGridMetric): string {
  if (value == null) return '-';
  if (metric === 'capacity') {
    return `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
  }
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

function computeRowAverage(
  days: CapacityMonthlyDay[],
  rowKey: CapacityMonthlyRowKey,
  metric: MonthlyGridMetric,
): number | null {
  const values = days
    .filter((day) => !day.isWeekend)
    .map((day) => (metric === 'capacity' ? day.capacity[rowKey] : day.slides[rowKey]) ?? 0);
  if (values.length === 0) return null;
  const sum = values.reduce((acc, value) => acc + value, 0);
  return sum / values.length;
}

function MetricCell({
  value,
  isWeekend,
  metric,
}: {
  value: number;
  isWeekend: boolean;
  metric: MonthlyGridMetric;
}) {
  const empty = value <= 0;
  const bucket = metric === 'capacity' ? getCapacityHeatBucket(value) : getSlidesHeatBucket(value);
  const display = formatCellValue(value, metric);

  return (
    <div
      className={classNames(
        styles.dataCell,
        styles[`bucket_${bucket}`],
        empty && styles.dataCellEmpty,
        isWeekend && styles.dataCellWeekend,
      )}
      title={empty ? undefined : metric === 'capacity' ? `${display}%` : display}
    >
      <span className={styles.cellValue}>{display}</span>
    </div>
  );
}

export function MonthlyDepartmentGrid({ days, metric, department }: MonthlyDepartmentGridProps) {
  const today = dayjs().format('YYYY-MM-DD');
  const rowKeys = FIGMA_ROW_ORDER.filter((key) => {
    if (!CAPACITY_MONTHLY_ROW_KEYS.includes(key)) return false;
    if (!department) return true;
    return key === 'total' || key === department;
  });

  const getValue = (day: CapacityMonthlyDay, rowKey: CapacityMonthlyRowKey) =>
    metric === 'capacity' ? (day.capacity[rowKey] ?? 0) : (day.slides[rowKey] ?? 0);

  return (
    <div
      className={classNames(
        styles.wrapper,
        metric === 'capacity' ? styles.gridCapacity : styles.gridSlides,
      )}
    >
      <div className={styles.grid}>
        <div className={styles.row}>
          <div className={classNames(styles.labelCell, styles.labelCellHeader)}>Department</div>
          <div className={classNames(styles.avgCell, styles.avgCellHeader)}>Avg</div>
          <div className={styles.dataTrack}>
            {days.map((day) => {
              const weekday = WEEKDAY_LABELS[dayjs(day.date).day()];
              const isToday = day.date === today;
              return (
                <div
                  key={`${metric}-day-${day.date}`}
                  className={classNames(styles.dayHeader, {
                    [styles.dayHeaderWeekend]: day.isWeekend,
                    [styles.dayHeaderToday]: isToday,
                  })}
                >
                  <span className={styles.weekday}>{weekday}</span>
                  <span className={styles.dayNumber}>{day.dayOfMonth}</span>
                </div>
              );
            })}
          </div>
        </div>

        {rowKeys.map((rowKey) => {
          const avg = computeRowAverage(days, rowKey, metric);
          return (
            <div
              key={`${metric}-${rowKey}`}
              className={classNames(styles.row, { [styles.rowTotal]: rowKey === 'total' })}
            >
              <div className={styles.labelCell}>{ROW_LABELS[rowKey]}</div>
              <div className={styles.avgCell}>{formatAvg(avg, metric)}</div>
              <div className={styles.dataTrack}>
                {days.map((day) => (
                  <MetricCell
                    key={`${metric}-${rowKey}-${day.date}`}
                    value={getValue(day, rowKey)}
                    isWeekend={day.isWeekend}
                    metric={metric}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
