import { FlagFilled } from '@ant-design/icons';
import classNames from 'classnames';
import { PROJECT_URGENCY_STYLES } from '../../constants';
import type { ProjectUrgencyColor } from '../../schemas/project.schema';
import styles from './ProjectUrgencyBadge.module.scss';

/** Short labels for Figma Task list (Priority column). */
const COMPACT_URGENCY_LABELS: Record<ProjectUrgencyColor, string> = {
  red: 'High',
  orange: 'Med',
  yellow: 'Feedback',
  cyan: 'Brief',
  purple: 'Freelancer',
  green: 'Low',
  gray: 'Closed',
};

interface ProjectUrgencyBadgeProps {
  /** Display color only — resolve `auto` before passing. */
  urgency: ProjectUrgencyColor;
  className?: string;
  /** Figma Task board: short priority copy. */
  compact?: boolean;
  /** Override display label (e.g. project detail VN wording). */
  label?: string;
}

export function ProjectUrgencyBadge({
  urgency,
  className,
  compact = false,
  label: labelOverride,
}: ProjectUrgencyBadgeProps) {
  const { dot, label } = PROJECT_URGENCY_STYLES[urgency];
  const displayLabel = labelOverride ?? (compact ? COMPACT_URGENCY_LABELS[urgency] : label);

  return (
    <span className={classNames(styles.badge, className)}>
      <FlagFilled
        className={styles.flag}
        style={{
          color: urgency === 'gray' ? '#9CA3AF' : dot,
        }}
        aria-hidden
      />
      {displayLabel}
    </span>
  );
}
