import { CapacityHelpTooltip } from '@/features/capacity/components/CapacityHelpTooltip/CapacityHelpTooltip';
import styles from './ReassignToHelpTooltip.module.scss';

function ReassignToTooltipContent() {
  return (
    <div className={styles.content}>
      <p className={styles.title}>Who appears in this list?</p>
      <ul className={styles.list}>
        <li>
          <strong>Active</strong> employees in the same department as the person on leave
        </li>
        <li>For project tasks — also Active employees in the project&apos;s department</li>
        <li>
          With a job title — <strong>capacity %</strong> for the task date
        </li>
        <li>
          Without a job title — still selectable; capacity shows <strong>—</strong>
        </li>
      </ul>
    </div>
  );
}

export function ReassignToColumnTitle() {
  return (
    <span className={styles.columnHeader}>
      Reassign to
      <CapacityHelpTooltip
        title={<ReassignToTooltipContent />}
        ariaLabel="About the Reassign to list"
        placement="top"
      />
    </span>
  );
}
