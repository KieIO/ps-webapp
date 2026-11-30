import type { KeyboardEvent, ReactNode } from 'react';
import { Tooltip } from 'antd';
import {
  ClockCircleOutlined,
  FolderOutlined,
  FundProjectionScreenOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';
import { CircleHelp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import type { ProductivityDashboard } from '../../schemas/productivityDashboard.schema';
import styles from './ProductivityExtraMetrics.module.scss';

interface ProductivityExtraMetricsProps {
  data: ProductivityDashboard;
}

const formatNumber = new Intl.NumberFormat('vi-VN');

type MetricTone = 'blue' | 'purple' | 'ink' | 'orange';

function MetricCircleIcon({ tone, children }: { tone: MetricTone; children: ReactNode }) {
  return (
    <span className={`${styles.metricCircle} ${styles[`metricCircle_${tone}`]}`} aria-hidden>
      {children}
    </span>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone,
  icon,
  unavailable,
  explanation,
  onActivate,
  actionHint,
}: {
  label: string;
  value: string;
  hint: string;
  tone: MetricTone;
  icon: ReactNode;
  unavailable?: boolean;
  explanation?: string;
  onActivate?: () => void;
  actionHint?: string;
}) {
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!onActivate || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    onActivate();
  };

  return (
    <article
      className={`${styles.card} ${onActivate ? styles.clickable : ''}`}
      role={onActivate ? 'link' : undefined}
      tabIndex={onActivate ? 0 : undefined}
      onClick={onActivate}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.header}>
        <MetricCircleIcon tone={tone}>{icon}</MetricCircleIcon>
        <div className={styles.labelRow}>
          <p className={styles.label}>{label}</p>
          {explanation ? (
            <Tooltip title={explanation} placement="top" mouseEnterDelay={0.15}>
              <button
                type="button"
                className={styles.helpButton}
                aria-label={`Cách tính ${label}`}
                onClick={(event) => event.stopPropagation()}
              >
                <CircleHelp size={14} aria-hidden />
              </button>
            </Tooltip>
          ) : null}
        </div>
      </div>
      <p className={unavailable ? styles.unavailable : styles.value}>{value}</p>
      <p className={styles.hint}>{hint}</p>
      {actionHint ? <p className={styles.actionHint}>{actionHint}</p> : null}
    </article>
  );
}

export function ProductivityExtraMetrics({ data }: ProductivityExtraMetricsProps) {
  const navigate = useNavigate();
  const completedMonth = `${data.period.year}-${String(data.period.month).padStart(2, '0')}`;

  const openProjectSlidesTasks =
    data.output.projectSlides > 0
      ? () =>
          navigate(
            `${ROUTES.PROJECT_TASKS}?outputMetric=project_slides&outputMonth=${completedMonth}`,
          )
      : undefined;
  const openCreativeDATasks = () =>
    navigate(`${ROUTES.PROJECT_TASKS}?outputMetric=creative_da&outputMonth=${completedMonth}`);

  return (
    <div className={styles.grid} aria-label="Chỉ số output và vận hành">
      <StatCard
        label="Slides · Project"
        value={formatNumber.format(data.output.projectSlides)}
        hint="Tổng output task Project trong tháng"
        tone="blue"
        icon={<FundProjectionScreenOutlined />}
        onActivate={openProjectSlidesTasks}
        actionHint={
          openProjectSlidesTasks
            ? `Xem task tạo ${formatNumber.format(data.output.projectSlides)} slides →`
            : undefined
        }
      />
      <StatCard
        label="DA · Creative"
        value={formatNumber.format(data.output.creativeDa)}
        hint="DA, Edit DA và Rework DA trong tháng"
        tone="purple"
        icon={<ExperimentOutlined />}
        onActivate={openCreativeDATasks}
        actionHint={
          data.output.creativeDa > 0
            ? `Xem task tạo ${formatNumber.format(data.output.creativeDa)} DA →`
            : 'Xem task DA trong tháng →'
        }
      />
      <StatCard
        label="Dự án có task"
        value={formatNumber.format(data.projectCount)}
        hint="Số project có task trong tháng"
        tone="ink"
        icon={<FolderOutlined />}
        explanation="Đếm các project khác nhau có ít nhất 1 Project Task chưa hủy, với ngày task nằm trong tháng báo cáo."
      />
      <StatCard
        label="Giờ OT"
        value={
          data.overtime.available
            ? `${data.overtime.totalHours.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`
            : 'Chưa có dữ liệu'
        }
        hint={
          data.overtime.available
            ? `${data.overtime.requestCount} yêu cầu đã duyệt · giờ ước tính`
            : 'Chưa có yêu cầu OT được duyệt'
        }
        unavailable={!data.overtime.available}
        tone="orange"
        icon={<ClockCircleOutlined />}
        explanation="Tổng số giờ OT ước tính từ các yêu cầu đã được duyệt có ngày OT trong tháng."
      />
    </div>
  );
}
