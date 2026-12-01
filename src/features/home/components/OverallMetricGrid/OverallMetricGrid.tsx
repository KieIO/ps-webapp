import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Tooltip } from 'antd';
import { CircleHelp, Clock3, Gauge, Image, Presentation } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import type {
  OverallDashboard,
  OverallWeeklyCapacity,
} from '../../schemas/overallDashboard.schema';
import type { CapacityBreakdownScope } from '../../schemas/capacityBreakdown.schema';
import { CapacityBreakdownModal } from '../CapacityBreakdownModal/CapacityBreakdownModal';
import styles from './OverallMetricGrid.module.scss';

export type CapacityMixMetric = {
  available: boolean;
  percent: number | null;
  matched: number;
  total: number;
  message?: string;
};

export type CapacityMixItem = {
  label: string;
  hint: string;
  explanation: string;
  metric: CapacityMixMetric;
};

interface OverallMetricGridProps {
  data: OverallDashboard;
  showCompanyCapacity?: boolean;
  hideStatGrid?: boolean;
  /** Figma Home: 4 white KPI cards (company capacity + slides + DA + on-time). */
  homeHero?: boolean;
  projectMix?: CapacityMixItem[];
  creativeMix?: CapacityMixItem[];
  /** Override default Project department capacity label (e.g. productivity report). */
  projectCapacityLabel?: string;
  /** Override default Creative department capacity label. */
  creativeCapacityLabel?: string;
  /** Extra card after department capacity cards (e.g. Quality on productivity). */
  afterCapacity?: ReactNode;
  /**
   * Figma productivity report: title + caption left, % right, gray mix tiles,
   * no gauge icon / weekly bars.
   */
  capacityLayout?: 'default' | 'report';
}

const formatNumber = new Intl.NumberFormat('vi-VN');
const formatPercent = (value: number) =>
  `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;

const calculateCapacityPercent = (
  workloadPoints: number,
  availableCapacityPoints: number,
): number | null =>
  availableCapacityPoints > 0 ? (workloadPoints / availableCapacityPoints) * 100 : null;

type CapacityTone = 'company' | 'project' | 'creative';
type CapacityWeek = {
  label: string;
  startDate: string;
  endDate: string;
  value: number | null;
  workloadPoints: number;
  availableCapacityPoints: number;
};

const formatShortDate = (value: string) => {
  const [, month, day] = value.split('-');
  return `${day}/${month}`;
};

function WeeklyCapacityExplanation({ week }: { week: CapacityWeek }) {
  return (
    <div className={styles.weeklyTooltipContent}>
      <strong>
        {week.label} · {formatShortDate(week.startDate)}–{formatShortDate(week.endDate)}
      </strong>
      <p>Capacity: {week.value == null ? 'No data yet' : formatPercent(week.value)}</p>
      <p>
        {formatNumber.format(week.workloadPoints)} workload ÷{' '}
        {formatNumber.format(week.availableCapacityPoints)} available × 100
      </p>
    </div>
  );
}

function WeeklyCapacityBar({ week }: { week: CapacityWeek }) {
  const content = (
    <>
      <span className={styles.miniBarTrack}>
        <span
          className={styles.miniBarFill}
          style={{ width: `${Math.min(week.value ?? 0, 100)}%` }}
        />
      </span>
      <span>{week.label.replace('Tuần ', 'W')}</span>
    </>
  );

  if (week.value == null) {
    return (
      <div
        className={`${styles.miniBarItem} ${styles.miniBarItemInactive}`}
        aria-label={`${week.label}, no available capacity to calculate Capacity`}
      >
        {content}
      </div>
    );
  }

  return (
    <Tooltip
      title={<WeeklyCapacityExplanation week={week} />}
      placement="top"
      mouseEnterDelay={0.1}
    >
      <button
        type="button"
        className={styles.miniBarItem}
        aria-label={`${week.label}, Capacity ${formatPercent(week.value)}`}
      >
        {content}
      </button>
    </Tooltip>
  );
}

const buildCapacityWeeks = (weeks: OverallWeeklyCapacity[], scope: CapacityTone): CapacityWeek[] =>
  weeks.map((week) => {
    const detail =
      scope === 'company'
        ? week.companyDetail
        : scope === 'project'
          ? week.projectDetail
          : week.creativeDetail;
    return {
      label: week.label,
      startDate: week.startDate,
      endDate: week.endDate,
      value: calculateCapacityPercent(detail.workloadPoints, detail.availableCapacityPoints),
      workloadPoints: detail.workloadPoints,
      availableCapacityPoints: detail.availableCapacityPoints,
    };
  });

function CapacityExplanation({
  workloadPoints,
  availableCapacityPoints,
  scopeNote,
  onOpenBreakdown,
}: {
  workloadPoints: number;
  availableCapacityPoints: number;
  scopeNote: string;
  onOpenBreakdown: () => void;
}) {
  const exactPercent =
    availableCapacityPoints > 0 ? (workloadPoints / availableCapacityPoints) * 100 : null;

  return (
    <div className={styles.tooltipContent}>
      <strong>How Capacity is calculated</strong>
      <p>
        Actual workload: <strong>{formatNumber.format(workloadPoints)} points</strong>, summed from
        task × standard points by task type and level.
      </p>
      <p>
        Available capacity: <strong>{formatNumber.format(availableCapacityPoints)} points</strong>,
        from daily capacity by job title × weekdays (Mon–Fri) in the month.
      </p>
      {exactPercent == null ? (
        <p>No available capacity to calculate the rate.</p>
      ) : (
        <p>
          <strong>{formatNumber.format(workloadPoints)}</strong> ÷{' '}
          <strong>{formatNumber.format(availableCapacityPoints)}</strong> × 100 ={' '}
          <strong>{formatPercent(exactPercent)}</strong>.
        </p>
      )}
      <p>{scopeNote}</p>
      <button
        type="button"
        className={styles.breakdownButton}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onOpenBreakdown();
        }}
      >
        View detailed breakdown
      </button>
    </div>
  );
}

function MetricLabel({
  label,
  explanation,
  forceClose = false,
  report = false,
}: {
  label: string;
  explanation?: ReactNode;
  forceClose?: boolean;
  /** Figma productivity report: 18px Semi Bold #121212 title */
  report?: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (forceClose) setOpen(false);
  }, [forceClose]);

  return (
    <div className={styles.labelRow}>
      <p className={report ? styles.reportTitle : styles.eyebrow}>{label}</p>
      {explanation && (
        <Tooltip
          title={explanation}
          placement="top"
          mouseEnterDelay={0.15}
          open={open && !forceClose}
          onOpenChange={(nextOpen) => {
            if (forceClose) {
              setOpen(false);
              return;
            }
            setOpen(nextOpen);
          }}
          overlayClassName={styles.metricTooltipOverlay}
        >
          <button
            type="button"
            className={styles.helpButton}
            aria-label={`How ${label} is calculated`}
            onClick={(event) => event.stopPropagation()}
          >
            <CircleHelp size={14} aria-hidden />
          </button>
        </Tooltip>
      )}
    </div>
  );
}

function CapacityMixRow({
  items,
  cardLabel,
  report,
}: {
  items: CapacityMixItem[];
  cardLabel: string;
  report?: boolean;
}) {
  if (items.length === 0) return null;

  return (
    <div
      className={`${styles.mixRow} ${report ? styles.mixRowReport : ''}`}
      aria-label={`Task mix rates for ${cardLabel}`}
    >
      {items.map((item) => {
        const value =
          item.metric.available && item.metric.percent != null
            ? formatPercent(item.metric.percent)
            : '—';

        return (
          <div
            key={item.label}
            className={`${styles.mixItem} ${report ? styles.mixItemReport : ''}`}
          >
            <div className={styles.mixLabelRow}>
              <p className={`${styles.mixLabel} ${report ? styles.mixLabelReport : ''}`}>
                {item.label}
              </p>
              <Tooltip title={item.explanation} placement="top" mouseEnterDelay={0.15}>
                <button
                  type="button"
                  className={styles.helpButton}
                  aria-label={`How ${item.label} is calculated`}
                >
                  <CircleHelp size={12} aria-hidden />
                </button>
              </Tooltip>
            </div>
            <p
              className={
                item.metric.available
                  ? report
                    ? styles.mixValueReport
                    : styles.mixValue
                  : report
                    ? styles.mixUnavailableReport
                    : styles.mixUnavailable
              }
            >
              {value}
            </p>
            <p className={report ? styles.mixHintReport : styles.mixHint}>{item.hint}</p>
          </div>
        );
      })}
    </div>
  );
}

function CapacityCard({
  label,
  value,
  weeks,
  tone,
  explanation,
  forceCloseHelp,
  mixItems,
  layout = 'default',
}: {
  label: string;
  value: number | null;
  weeks: CapacityWeek[];
  tone: CapacityTone;
  explanation: ReactNode;
  forceCloseHelp?: boolean;
  mixItems?: CapacityMixItem[];
  layout?: 'default' | 'report';
}) {
  const report = layout === 'report';
  const percentLabel = value == null ? '—' : formatPercent(value);
  const caption =
    value == null
      ? 'No available capacity to calculate Capacity'
      : 'Average capacity for the month';

  if (report) {
    return (
      <article className={`${styles.capacityCard} ${styles.capacityCardReport}`}>
        <div className={styles.capacityHeaderReport}>
          <div className={styles.capacityTitleBlock}>
            <MetricLabel
              label={label}
              explanation={explanation}
              forceClose={forceCloseHelp}
              report
            />
            <p className={styles.capacityCaption}>{caption}</p>
          </div>
          <p
            className={value == null ? styles.capacityValueReportMuted : styles.capacityValueReport}
          >
            {percentLabel}
          </p>
        </div>
        {mixItems && mixItems.length > 0 && (
          <CapacityMixRow items={mixItems} cardLabel={label} report />
        )}
      </article>
    );
  }

  return (
    <article className={`${styles.capacityCard} ${styles[tone]}`}>
      <div className={styles.capacityHeader}>
        <div>
          <MetricLabel label={label} explanation={explanation} forceClose={forceCloseHelp} />
          <p className={value == null ? styles.unavailableValue : styles.capacityValue}>
            {value == null ? 'No data yet' : formatPercent(value)}
          </p>
        </div>
        <span className={styles.iconBubble}>
          <Gauge size={18} aria-hidden />
        </span>
      </div>
      <p className={styles.muted}>{caption}</p>
      {mixItems && mixItems.length > 0 && <CapacityMixRow items={mixItems} cardLabel={label} />}
      {weeks.length > 0 && (
        <div className={styles.miniBars} aria-label={`Weekly capacity for ${label}`}>
          {weeks.map((week) => (
            <WeeklyCapacityBar key={week.startDate} week={week} />
          ))}
        </div>
      )}
    </article>
  );
}

type StatIconTone = 'default' | 'coral' | 'blue' | 'purple' | 'green' | 'asset';

const HOME_METRIC_ICONS = {
  capacity: '/assets/icons/metrics/capacity.png',
  slides: '/assets/icons/metrics/slides.png',
  creativeDa: '/assets/icons/metrics/creative-da.png',
  onTime: '/assets/icons/metrics/on-time.png',
} as const;

function MetricAssetIcon({ src }: { src: string }) {
  return <img src={src} alt="" width={40} height={40} className={styles.metricAsset} aria-hidden />;
}

function StatCard({
  label,
  value,
  hint,
  icon,
  iconTone = 'default',
  unavailable,
  explanation,
  onActivate,
  actionHint,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  iconTone?: StatIconTone;
  unavailable?: boolean;
  explanation?: ReactNode;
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
      className={`${styles.statCard} ${onActivate ? styles.clickableStatCard : ''}`}
      role={onActivate ? 'link' : undefined}
      tabIndex={onActivate ? 0 : undefined}
      onClick={onActivate}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.statHeader}>
        <span className={`${styles.statIcon} ${styles[`iconTone_${iconTone}`]}`}>{icon}</span>
        <MetricLabel label={label} explanation={explanation} />
      </div>
      <p className={unavailable ? styles.unavailableValue : styles.statValue}>{value}</p>
      <p className={styles.muted}>{hint}</p>
      {actionHint && <p className={styles.actionHint}>{actionHint}</p>}
    </article>
  );
}

export function OverallMetricGrid({
  data,
  showCompanyCapacity = true,
  hideStatGrid = false,
  homeHero = false,
  projectMix,
  creativeMix,
  projectCapacityLabel = 'Project department capacity',
  creativeCapacityLabel = 'Creative department capacity',
  afterCapacity,
  capacityLayout = 'default',
}: OverallMetricGridProps) {
  const navigate = useNavigate();
  const weekly = data.capacity.weekly;
  const [breakdownScope, setBreakdownScope] = useState<CapacityBreakdownScope | null>(null);
  const completedMonth = `${data.period.year}-${String(data.period.month).padStart(2, '0')}`;
  const openOnTimeTasks = data.onTimeRate.available
    ? () => navigate(`${ROUTES.PROJECT_TASKS}?timeliness=on_time&completedMonth=${completedMonth}`)
    : undefined;
  const openProjectSlidesTasks =
    data.output.projectSlides > 0
      ? () =>
          navigate(
            `${ROUTES.PROJECT_TASKS}?outputMetric=project_slides&outputMonth=${completedMonth}`,
          )
      : undefined;
  const openCreativeDATasks = () =>
    navigate(`${ROUTES.PROJECT_TASKS}?outputMetric=creative_da&outputMonth=${completedMonth}`);

  const companyCapacity = calculateCapacityPercent(
    data.capacity.details.company.workloadPoints,
    data.capacity.details.company.availableCapacityPoints,
  );

  if (homeHero) {
    return (
      <section className={styles.section} aria-label="Overview metrics">
        <div className={styles.heroGrid}>
          <StatCard
            label="Company-wide capacity"
            value={companyCapacity == null ? 'No data yet' : formatPercent(companyCapacity)}
            hint="Monthly average · 80% target"
            unavailable={companyCapacity == null}
            icon={<MetricAssetIcon src={HOME_METRIC_ICONS.capacity} />}
            iconTone="asset"
            explanation={
              <CapacityExplanation
                workloadPoints={data.capacity.details.company.workloadPoints}
                availableCapacityPoints={data.capacity.details.company.availableCapacityPoints}
                scopeNote="Scope: active company staff with capacity configured."
                onOpenBreakdown={() => setBreakdownScope('company')}
              />
            }
          />
          <StatCard
            label="Slides · Project"
            value={formatNumber.format(data.output.projectSlides)}
            hint="Project task output this month"
            icon={<MetricAssetIcon src={HOME_METRIC_ICONS.slides} />}
            iconTone="asset"
            onActivate={openProjectSlidesTasks}
          />
          <StatCard
            label="DA · Creative"
            value={formatNumber.format(data.output.creativeDa)}
            hint="DA, Edit DA, and Rework DA"
            icon={<MetricAssetIcon src={HOME_METRIC_ICONS.creativeDa} />}
            iconTone="asset"
            onActivate={openCreativeDATasks}
          />
          <StatCard
            label="On-time rate"
            value={
              data.onTimeRate.available && data.onTimeRate.percent != null
                ? `${Math.round(data.onTimeRate.percent)}%`
                : 'No data yet'
            }
            hint={
              data.onTimeRate.available
                ? `${data.onTimeRate.onTimeCount}/${data.onTimeRate.finishedCount} tasks finished on time`
                : 'No finished tasks this month'
            }
            unavailable={!data.onTimeRate.available}
            icon={<MetricAssetIcon src={HOME_METRIC_ICONS.onTime} />}
            iconTone="asset"
            explanation="On-time rate = Project Tasks finished on or before deadline ÷ all finished Project Tasks in the month × 100. Deadline priority: client, then internal, then task date."
            onActivate={openOnTimeTasks}
          />
        </div>

        <CapacityBreakdownModal
          open={breakdownScope != null}
          scope={breakdownScope}
          period={{ year: data.period.year, month: data.period.month }}
          onClose={() => setBreakdownScope(null)}
        />
      </section>
    );
  }

  return (
    <section className={styles.section} aria-label="Overview metrics">
      <div
        className={`${styles.capacityGrid} ${
          !showCompanyCapacity
            ? afterCapacity
              ? styles.capacityGridWithExtra
              : styles.capacityGridDepartment
            : ''
        }`}
      >
        {showCompanyCapacity && (
          <CapacityCard
            label="Company-wide capacity"
            value={companyCapacity}
            weeks={buildCapacityWeeks(weekly, 'company')}
            tone="company"
            forceCloseHelp={breakdownScope != null}
            explanation={
              <CapacityExplanation
                workloadPoints={data.capacity.details.company.workloadPoints}
                availableCapacityPoints={data.capacity.details.company.availableCapacityPoints}
                scopeNote="Scope: active company staff with capacity configured."
                onOpenBreakdown={() => setBreakdownScope('company')}
              />
            }
          />
        )}
        <CapacityCard
          label={projectCapacityLabel}
          value={calculateCapacityPercent(
            data.capacity.details.project.workloadPoints,
            data.capacity.details.project.availableCapacityPoints,
          )}
          weeks={buildCapacityWeeks(weekly, 'project')}
          tone="project"
          mixItems={projectMix}
          layout={capacityLayout}
          forceCloseHelp={breakdownScope != null}
          explanation={
            <CapacityExplanation
              workloadPoints={data.capacity.details.project.workloadPoints}
              availableCapacityPoints={data.capacity.details.project.availableCapacityPoints}
              scopeNote="Scope: Project department staff."
              onOpenBreakdown={() => setBreakdownScope('project')}
            />
          }
        />
        <CapacityCard
          label={creativeCapacityLabel}
          value={calculateCapacityPercent(
            data.capacity.details.creative.workloadPoints,
            data.capacity.details.creative.availableCapacityPoints,
          )}
          weeks={buildCapacityWeeks(weekly, 'creative')}
          tone="creative"
          mixItems={creativeMix}
          layout={capacityLayout}
          forceCloseHelp={breakdownScope != null}
          explanation={
            <CapacityExplanation
              workloadPoints={data.capacity.details.creative.workloadPoints}
              availableCapacityPoints={data.capacity.details.creative.availableCapacityPoints}
              scopeNote="Scope: Creative HCM and Creative AG staff."
              onOpenBreakdown={() => setBreakdownScope('creative')}
            />
          }
        />
        {afterCapacity}
      </div>

      {!hideStatGrid && (
        <div className={styles.statGrid}>
          <StatCard
            label="Slides · Project"
            value={formatNumber.format(data.output.projectSlides)}
            hint="Total Project task output this month"
            icon={<Presentation size={18} aria-hidden />}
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
            icon={<Image size={18} aria-hidden />}
            onActivate={openCreativeDATasks}
            actionHint={
              data.output.creativeDa > 0
                ? `View tasks producing ${formatNumber.format(data.output.creativeDa)} DA →`
                : 'View DA tasks this month →'
            }
          />
          <StatCard
            label="On-time rate"
            value={
              data.onTimeRate.available && data.onTimeRate.percent != null
                ? `${Math.round(data.onTimeRate.percent)}%`
                : 'No data yet'
            }
            hint={
              data.onTimeRate.available
                ? `${data.onTimeRate.onTimeCount}/${data.onTimeRate.finishedCount} tasks finished on time`
                : 'No finished tasks this month'
            }
            unavailable={!data.onTimeRate.available}
            icon={<Clock3 size={18} aria-hidden />}
            explanation="On-time rate = Project Tasks finished on or before deadline ÷ all finished Project Tasks in the month × 100. Deadline priority: client, then internal, then task date."
            onActivate={openOnTimeTasks}
            actionHint={
              data.onTimeRate.available
                ? `View ${data.onTimeRate.onTimeCount} on-time tasks →`
                : undefined
            }
          />
          <StatCard
            label="OT hours"
            value={
              data.overtime.available ? `${data.overtime.totalHours.toFixed(1)}h` : 'No data yet'
            }
            hint={
              data.overtime.available
                ? `${data.overtime.requestCount} approved requests · estimated hours`
                : 'No approved OT requests'
            }
            unavailable={!data.overtime.available}
            icon={<Clock3 size={18} aria-hidden />}
            explanation="Sum of estimated OT hours from approved requests with an OT date in the month. This is not actual logged hours."
          />
        </div>
      )}

      <CapacityBreakdownModal
        open={breakdownScope != null}
        scope={breakdownScope}
        period={{ year: data.period.year, month: data.period.month }}
        onClose={() => setBreakdownScope(null)}
      />
    </section>
  );
}
