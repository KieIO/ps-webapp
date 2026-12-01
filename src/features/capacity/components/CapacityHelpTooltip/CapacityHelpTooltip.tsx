import { InfoCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import type { ReactNode } from 'react';
import styles from './CapacityHelpTooltip.module.scss';

interface CapacityHelpTooltipProps {
  title: ReactNode;
  ariaLabel: string;
  placement?: 'top' | 'topLeft' | 'topRight';
}

export function CapacityHelpTooltip({
  title,
  ariaLabel,
  placement = 'topLeft',
}: CapacityHelpTooltipProps) {
  return (
    <Tooltip title={title} placement={placement} overlayClassName={styles.tooltipOverlay}>
      <InfoCircleOutlined className={styles.infoIcon} aria-label={ariaLabel} />
    </Tooltip>
  );
}

export function AvgCapacityTooltipContent({
  periodLabel,
  isPeriodView = false,
}: {
  periodLabel: string;
  isPeriodView?: boolean;
}) {
  return (
    <div className={styles.tooltipContent}>
      <p className={styles.tooltipTitle}>How average capacity is calculated</p>
      <p className={styles.tooltipFormula}>
        {isPeriodView
          ? '(Total assigned points ÷ Total working-day capacity) × 100'
          : '(Total assigned points ÷ Total daily capacity) × 100'}
      </p>
      <ul className={styles.tooltipList}>
        <li>
          <strong>Assigned points</strong> — sum of quantity × task points
          {isPeriodView ? ` in ${periodLabel}` : ` for tasks on ${periodLabel}`}
        </li>
        <li>
          <strong>Daily capacity</strong> — each employee&apos;s capacity limit by job title
          {isPeriodView ? ', multiplied by working days in the period' : null}
        </li>
        <li>Only includes employees with Working status in the current list</li>
        <li>Respects the Period, Department, and Status filters above</li>
      </ul>
    </div>
  );
}

export function EmployeeCapacityTooltipContent({
  periodLabel,
  isPeriodView = false,
}: {
  periodLabel: string;
  isPeriodView?: boolean;
}) {
  return (
    <div className={styles.tooltipContent}>
      <p className={styles.tooltipTitle}>How capacity is calculated</p>
      <p className={styles.tooltipFormula}>
        {isPeriodView
          ? '(Total assigned points ÷ Working-day capacity) × 100'
          : '(Assigned points ÷ Daily capacity) × 100'}
      </p>
      <ul className={styles.tooltipList}>
        <li>
          <strong>Assigned points</strong> — sum of quantity × task points
          {isPeriodView ? ` in ${periodLabel}` : ` for tasks assigned on ${periodLabel}`}
        </li>
        <li>
          <strong>Daily capacity</strong> — the employee&apos;s capacity limit by job title
          {isPeriodView ? ', multiplied by working days in the period' : null}
        </li>
        <li>Shows — when the employee is Off or on leave</li>
      </ul>
    </div>
  );
}

export function CapacityColumnTitle({
  periodLabel,
  isPeriodView = false,
}: {
  periodLabel: string;
  isPeriodView?: boolean;
}) {
  return (
    <span className={styles.columnHeader}>
      Capacity
      <CapacityHelpTooltip
        title={
          <EmployeeCapacityTooltipContent periodLabel={periodLabel} isPeriodView={isPeriodView} />
        }
        ariaLabel="How capacity is calculated"
        placement="top"
      />
    </span>
  );
}

function ColumnTitleWithHelp({
  label,
  ariaLabel,
  children,
}: {
  label: string;
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <span className={styles.columnHeader}>
      {label}
      <CapacityHelpTooltip title={children} ariaLabel={ariaLabel} placement="top" />
    </span>
  );
}

function TooltipBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.tooltipContent}>
      <p className={styles.tooltipTitle}>{title}</p>
      {children}
    </div>
  );
}

function DailyCapacityTooltipContent() {
  return (
    <TooltipBlock title="Capacity / day">
      <p className={styles.tooltipBody}>Maximum daily work-point limit based on job title.</p>
      <p className={styles.tooltipBody}>
        Used as the denominator when calculating % capacity on the Capacity page.
      </p>
    </TooltipBlock>
  );
}

function ConversionRatioTooltipContent() {
  return (
    <TooltipBlock title="CM/QL ratio">
      <p className={styles.tooltipBody}>
        <strong>CM</strong> — Creative Manager
        <br />
        <strong>QL</strong> — Manager (PM, team lead…)
      </p>
      <p className={styles.tooltipBody}>
        Share of daily capacity reserved for task work. The remainder covers coordination, meetings,
        reviews…
      </p>
      <ul className={styles.tooltipList}>
        <li>
          <strong>Staff</strong> (hands-on tasks): typically <strong>100%</strong>
        </li>
        <li>
          <strong>PM / CM</strong>: typically <strong>30–75%</strong>
        </li>
      </ul>
    </TooltipBlock>
  );
}

function SpecialistTaskPointsTooltipContent() {
  return (
    <TooltipBlock title="CM task points">
      <p className={styles.tooltipBody}>
        <strong>CM</strong> — Creative Manager. This column also applies to other management titles.
      </p>
      <p className={styles.tooltipFormula}>Capacity / day × CM/QL ratio ÷ 100</p>
      <p className={styles.tooltipBody}>
        Auto-calculated from job title settings (Settings → Employee capacity formula).
      </p>
    </TooltipBlock>
  );
}

export function DailyCapacityColumnTitle() {
  return (
    <ColumnTitleWithHelp label="Capacity / day" ariaLabel="About Capacity / day">
      <DailyCapacityTooltipContent />
    </ColumnTitleWithHelp>
  );
}

export function ConversionRatioColumnTitle() {
  return (
    <ColumnTitleWithHelp label="CM/QL ratio" ariaLabel="About CM/QL ratio">
      <ConversionRatioTooltipContent />
    </ColumnTitleWithHelp>
  );
}

export function SpecialistTaskPointsColumnTitle({
  label = 'CM task points',
}: {
  label?: string;
} = {}) {
  return (
    <ColumnTitleWithHelp label={label} ariaLabel="About CM task points">
      <SpecialistTaskPointsTooltipContent />
    </ColumnTitleWithHelp>
  );
}
