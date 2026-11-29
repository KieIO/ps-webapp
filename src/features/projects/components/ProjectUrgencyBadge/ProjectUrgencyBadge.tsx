import { FlagFilled } from '@ant-design/icons';
import classNames from 'classnames';
import { PROJECT_URGENCY_STYLES } from '../../constants';
import type { ProjectUrgencyColor } from '../../schemas/project.schema';
import styles from './ProjectUrgencyBadge.module.scss';

interface ProjectUrgencyBadgeProps {
  /** Display color only — resolve `auto` before passing. */
  urgency: ProjectUrgencyColor;
  className?: string;
}

export function ProjectUrgencyBadge({ urgency, className }: ProjectUrgencyBadgeProps) {
  const { dot, label } = PROJECT_URGENCY_STYLES[urgency];

  return (
    <span className={classNames(styles.badge, className)}>
      <FlagFilled
        className={styles.flag}
        style={{
          color: urgency === 'gray' ? '#9CA3AF' : dot,
        }}
        aria-hidden
      />
      {label}
    </span>
  );
}
