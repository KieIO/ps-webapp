import { Tooltip } from 'antd';
import { CircleHelp } from 'lucide-react';
import type { ProductivityDashboard } from '../../schemas/productivityDashboard.schema';
import styles from './ProductivityQualityCard.module.scss';

interface ProductivityQualityCardProps {
  data: ProductivityDashboard;
}

function MixItem({
  label,
  value,
  hint,
  unavailable,
  explanation,
}: {
  label: string;
  value: string;
  hint: string;
  unavailable?: boolean;
  explanation: string;
}) {
  return (
    <div className={styles.item}>
      <div className={styles.labelRow}>
        <p className={styles.label}>{label}</p>
        <Tooltip title={explanation} placement="top" mouseEnterDelay={0.15}>
          <button
            type="button"
            className={styles.helpButton}
            aria-label={`How ${label} is calculated`}
          >
            <CircleHelp size={12} aria-hidden />
          </button>
        </Tooltip>
      </div>
      <p className={unavailable ? styles.unavailable : styles.value}>{value}</p>
      <p className={styles.hint}>{hint}</p>
    </div>
  );
}

export function ProductivityQualityCard({ data }: ProductivityQualityCardProps) {
  const onTime = data.onTimeRate;
  const revision = data.revisionRate;
  const quality = data.qualityScore;

  return (
    <article className={styles.card} aria-label="Quality">
      <div className={styles.header}>
        <h2 className={styles.title}>Quality</h2>
        <p className={styles.caption}>On-time rate, revision rate, and quality score</p>
      </div>
      <div className={styles.grid}>
        <MixItem
          label="On-time"
          value={
            onTime.available && onTime.percent != null ? `${Math.round(onTime.percent)}%` : '—'
          }
          hint={
            onTime.available ? `${onTime.onTimeCount}/${onTime.finishedCount} tasks` : 'No data yet'
          }
          unavailable={!onTime.available}
          explanation="On-time rate = Project Tasks finished on or before deadline ÷ all finished Project Tasks in the month × 100."
        />
        <MixItem
          label="Revision"
          value={
            revision.reviewedCount > 0 && revision.percent != null
              ? `${revision.percent.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`
              : '—'
          }
          hint={
            revision.reviewedCount > 0
              ? `${revision.revisedCount}/${revision.reviewedCount} tasks with revision`
              : 'No data yet'
          }
          unavailable={revision.reviewedCount === 0}
          explanation="Share of reviewed tasks with at least one revision in the month. Uses the latest review per task."
        />
        <MixItem
          label="Quality score"
          value={
            quality.available && quality.average != null
              ? `${quality.average.toLocaleString('en-US', { maximumFractionDigits: 1 })}`
              : '—'
          }
          hint={quality.reviewCount > 0 ? `Avg from ${quality.reviewCount} reviews` : 'No data yet'}
          unavailable={!quality.available}
          explanation="Average quality score from the latest review per task in the month (only reviews with score > 0)."
        />
      </div>
    </article>
  );
}
