import { Progress } from 'antd';
import type { ProgressProps } from 'antd';
import type { StatusPillVariant } from '@/shared/ui/StatusPill/StatusPill';
import { STATUS_VARIANT_STROKE_COLOR } from '@/shared/ui/StatusPill/statusVariantColors';
import styles from './CompletionProgressCell.module.scss';

export const getCompletionProgressStatus = (status: string): ProgressProps['status'] => {
  if (status === 'finish') return 'success';
  if (status === 'urgent') return 'exception';
  return 'active';
};

interface CompletionProgressCellProps {
  percent: number;
  status?: ProgressProps['status'];
  variant?: StatusPillVariant;
  /** Figma Projects: neutral black bar instead of status-colored stroke. */
  tone?: 'status' | 'neutral';
  detail?: string;
}

export function CompletionProgressCell({
  percent,
  status = 'active',
  variant,
  tone = 'status',
  detail,
}: CompletionProgressCellProps) {
  const strokeColor =
    tone === 'neutral' ? '#121212' : variant ? STATUS_VARIANT_STROKE_COLOR[variant] : undefined;

  const barPercent = Math.min(Math.max(percent, 0), 100);
  const label = `${percent.toLocaleString('vi-VN', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  })}%`;

  return (
    <div className={styles.root}>
      <Progress
        percent={barPercent}
        size={['100%', 6]}
        status={tone === 'neutral' || variant ? undefined : status}
        strokeColor={strokeColor}
        trailColor="#E5E7EB"
        showInfo={false}
        className={styles.progress}
      />
      <div className={styles.meta}>
        <span
          className={styles.label}
          style={tone === 'status' && strokeColor ? { color: strokeColor } : undefined}
        >
          {label}
        </span>
        {detail ? <span className={styles.detail}>{detail}</span> : null}
      </div>
    </div>
  );
}
