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

const formatNumber = new Intl.NumberFormat('en-US');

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
                aria-label={`How ${label} is calculated`}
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
    <div className={styles.grid} aria-label="Output and operations metrics">
      <StatCard
        label="Slides · Project"
        value={formatNumber.format(data.output.projectSlides)}
        hint="Total Project task output this month"
        tone="blue"
        icon={<FundProjectionScreenOutlined />}
        onActivate={openProjectSlidesTasks}
        actionHint={
          openProjectSlidesTasks
            ? `View tasks producing ${formatNumber.format(data.output.projectSlides)} slides →`
            : undefined
        }
      />
      <StatCard
        label="DA · Creative"
        value={formatNumber.format(data.output.creativeDa)}
        hint="DA, Edit DA, and Rework DA this month"
        tone="purple"
        icon={<ExperimentOutlined />}
        onActivate={openCreativeDATasks}
        actionHint={
          data.output.creativeDa > 0
            ? `View tasks producing ${formatNumber.format(data.output.creativeDa)} DA →`
            : 'View DA tasks this month →'
        }
      />
      <StatCard
        label="Projects with tasks"
        value={formatNumber.format(data.projectCount)}
        hint="Projects that had tasks this month"
        tone="ink"
        icon={<FolderOutlined />}
        explanation="Counts distinct projects with at least one non-cancelled Project Task dated in the report month."
      />
      <StatCard
        label="OT hours"
        value={
          data.overtime.available
            ? `${data.overtime.totalHours.toLocaleString('en-US', { maximumFractionDigits: 1 })}h`
            : 'No data yet'
        }
        hint={
          data.overtime.available
            ? `${data.overtime.requestCount} approved requests · estimated hours`
            : 'No approved OT requests'
        }
        unavailable={!data.overtime.available}
        tone="orange"
        icon={<ClockCircleOutlined />}
        explanation="Sum of estimated OT hours from approved requests with an OT date in the month."
      />
    </div>
  );
}
