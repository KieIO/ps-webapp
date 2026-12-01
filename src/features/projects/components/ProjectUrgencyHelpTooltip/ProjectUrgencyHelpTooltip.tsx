import { InfoCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import { PROJECT_URGENCY_STYLES } from '../../constants';
import styles from './ProjectUrgencyHelpTooltip.module.scss';

const URGENCY_HELP_ITEMS = [
  {
    key: 'green' as const,
    note: ' — Low priority (Auto: > 7 days left, or no deadline yet)',
  },
  {
    key: 'orange' as const,
    note: ' — Medium priority (Auto: 4–7 days left)',
  },
  {
    key: 'red' as const,
    note: ' — High priority (Auto: overdue, or ≤ 3 days left)',
  },
  { key: 'purple' as const, note: ' — Freelancer (manual)' },
  { key: 'yellow' as const, note: ' — Pending Feedback (manual)' },
  { key: 'cyan' as const, note: ' — Pending brief (manual)' },
  { key: 'gray' as const, note: ' — Closed (project Finished or Cancelled)' },
] as const;

function ProjectUrgencyTooltipContent() {
  return (
    <div className={styles.tooltipContent}>
      <p className={styles.tooltipTitle}>How Urgency is calculated</p>
      <p>
        Urgency reflects project priority. Choose <strong>Auto</strong> to calculate from the
        deadline (Low / Medium / High), or lock a level manually.
      </p>
      <ul className={styles.tooltipList}>
        <li>
          <strong>Deadline</strong> — taken from the project <strong>End date</strong> field
        </li>
        <li>
          <strong>Days remaining</strong> = deadline − today
        </li>
      </ul>
      <ul className={styles.statusList}>
        {URGENCY_HELP_ITEMS.map(({ key, note }) => (
          <li key={key}>
            <span
              className={styles.statusDot}
              style={{
                backgroundColor: PROJECT_URGENCY_STYLES[key].dot,
                boxShadow: key === 'gray' ? 'inset 0 0 0 1px #D1D5DB' : undefined,
              }}
              aria-hidden
            />
            <strong>{PROJECT_URGENCY_STYLES[key].label}</strong>
            {note}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProjectUrgencyColumnTitle() {
  return (
    <span className={styles.columnHeader}>
      Urgency
      <Tooltip
        title={<ProjectUrgencyTooltipContent />}
        placement="topLeft"
        overlayClassName={styles.tooltipOverlay}
      >
        <InfoCircleOutlined className={styles.infoIcon} aria-label="How Urgency is calculated" />
      </Tooltip>
    </span>
  );
}
