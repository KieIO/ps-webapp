import { InfoCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import { PROJECT_URGENCY_STYLES } from '@/features/projects/constants';
import helpStyles from '@/features/projects/components/ProjectUrgencyHelpTooltip/ProjectUrgencyHelpTooltip.module.scss';

const URGENCY_HELP_ITEMS = [
  {
    key: 'green' as const,
    note: ' — Low priority (Auto: > 7 days left, or no deadline)',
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
  { key: 'gray' as const, note: ' — Closed (finished task or manual)' },
] as const;

function TaskUrgencyTooltipContent() {
  return (
    <div className={helpStyles.tooltipContent}>
      <p className={helpStyles.tooltipTitle}>How priority is calculated</p>
      <p>
        Priority reflects how urgent the task is. Choose <strong>Auto</strong> to derive Low /
        Medium / High from the deadline, or lock a level manually.
      </p>
      <ul className={helpStyles.tooltipList}>
        <li>
          <strong>Deadline</strong> — uses the task <strong>Deadline</strong> field
        </li>
        <li>
          <strong>Days remaining</strong> = deadline − today
        </li>
      </ul>
      <ul className={helpStyles.statusList}>
        {URGENCY_HELP_ITEMS.map(({ key, note }) => (
          <li key={key}>
            <span
              className={helpStyles.statusDot}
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

export function TaskUrgencyColumnTitle() {
  return (
    <span className={helpStyles.columnHeader}>
      Priority
      <Tooltip
        title={<TaskUrgencyTooltipContent />}
        placement="topLeft"
        overlayClassName={helpStyles.tooltipOverlay}
      >
        <InfoCircleOutlined
          className={helpStyles.infoIcon}
          aria-label="How priority is calculated"
        />
      </Tooltip>
    </span>
  );
}
