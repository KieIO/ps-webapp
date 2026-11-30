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
          <button type="button" className={styles.helpButton} aria-label={`Cách tính ${label}`}>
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
    <article className={styles.card} aria-label="Chất lượng">
      <div className={styles.header}>
        <h2 className={styles.title}>Chất lượng</h2>
        <p className={styles.caption}>Đúng hạn, revision và điểm chất lượng</p>
      </div>
      <div className={styles.grid}>
        <MixItem
          label="Đúng hạn"
          value={
            onTime.available && onTime.percent != null ? `${Math.round(onTime.percent)}%` : '—'
          }
          hint={
            onTime.available
              ? `${onTime.onTimeCount}/${onTime.finishedCount} task`
              : 'Chưa có dữ liệu'
          }
          unavailable={!onTime.available}
          explanation="On-time rate = số Project Task hoàn thành không trễ deadline ÷ tổng Project Task hoàn thành trong tháng × 100."
        />
        <MixItem
          label="Revision"
          value={
            revision.reviewedCount > 0 && revision.percent != null
              ? `${revision.percent.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`
              : '—'
          }
          hint={
            revision.reviewedCount > 0
              ? `${revision.revisedCount}/${revision.reviewedCount} task có revision`
              : 'Chưa có dữ liệu'
          }
          unavailable={revision.reviewedCount === 0}
          explanation="Tỷ lệ task được review có ít nhất 1 revision trong tháng. Mỗi task lấy review mới nhất."
        />
        <MixItem
          label="Điểm ch. lượng"
          value={
            quality.available && quality.average != null
              ? `${quality.average.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}`
              : '—'
          }
          hint={quality.reviewCount > 0 ? `TB từ ${quality.reviewCount} review` : 'Chưa có dữ liệu'}
          unavailable={!quality.available}
          explanation="Trung bình quality score từ review mới nhất mỗi task trong tháng (chỉ tính review có điểm > 0)."
        />
      </div>
    </article>
  );
}
