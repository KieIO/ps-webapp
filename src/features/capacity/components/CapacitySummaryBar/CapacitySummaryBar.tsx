import classNames from 'classnames';
import {
  AvgCapacityTooltipContent,
  CapacityHelpTooltip,
} from '../CapacityHelpTooltip/CapacityHelpTooltip';
import { formatCapacityPercent } from '../../utils/capacityPersonStats';
import styles from './CapacitySummaryBar.module.scss';

const CAPACITY_METRIC_ICONS = {
  average: '/assets/icons/metrics/capacity-avg.png',
  overload: '/assets/icons/metrics/capacity-overload.png',
  idle: '/assets/icons/metrics/capacity-idle.png',
} as const;

function MetricAssetIcon({ src }: { src: string }) {
  return <img src={src} alt="" width={40} height={40} className={styles.metricAsset} aria-hidden />;
}

interface CapacitySummaryBarProps {
  averagePercent: number;
  periodLabel: string;
  isPeriodView?: boolean;
  employeeCount: number;
  overloadedCount: number;
  topOverloadedName: string | null;
  topOverloadedPercent: number | null;
  noTaskPointsCount: number;
}

export function CapacitySummaryBar({
  averagePercent,
  periodLabel,
  isPeriodView = false,
  employeeCount,
  overloadedCount,
  topOverloadedName,
  topOverloadedPercent,
  noTaskPointsCount,
}: CapacitySummaryBarProps) {
  const overloadedHint =
    topOverloadedName && topOverloadedPercent != null
      ? `${topOverloadedName} · ${formatCapacityPercent(topOverloadedPercent)} capacity`
      : 'Không có nhân sự quá tải trong kỳ này';

  return (
    <section className={styles.grid} aria-label="Chỉ số capacity theo nhân sự">
      <article className={styles.card}>
        <div className={styles.header}>
          <MetricAssetIcon src={CAPACITY_METRIC_ICONS.average} />
          <div className={styles.labelRow}>
            <p className={styles.label}>Capacity trung bình</p>
            <CapacityHelpTooltip
              title={
                <AvgCapacityTooltipContent periodLabel={periodLabel} isPeriodView={isPeriodView} />
              }
              ariaLabel="Cách tính Capacity trung bình"
            />
          </div>
        </div>
        <p className={styles.value}>{formatCapacityPercent(averagePercent)}</p>
        <p className={styles.hint}>
          {employeeCount} nhân sự · {isPeriodView ? `kỳ ${periodLabel}` : `ngày ${periodLabel}`}
        </p>
      </article>

      <article className={styles.card}>
        <div className={styles.header}>
          <MetricAssetIcon src={CAPACITY_METRIC_ICONS.overload} />
          <p className={styles.label}>Quá tải</p>
        </div>
        <p className={classNames(styles.value, overloadedCount > 0 && styles.valueAlert)}>
          {overloadedCount} người
        </p>
        <p className={styles.hint}>{overloadedHint}</p>
      </article>

      <article className={styles.card}>
        <div className={styles.header}>
          <MetricAssetIcon src={CAPACITY_METRIC_ICONS.idle} />
          <p className={styles.label}>Chưa có điểm task</p>
        </div>
        <p className={styles.value}>{noTaskPointsCount} người</p>
        <p className={styles.hint}>Có thể nhận thêm việc</p>
      </article>
    </section>
  );
}
