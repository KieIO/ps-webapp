import classNames from 'classnames';
import styles from './StatusSummaryBar.module.scss';

export type StatusSummaryTone = 'neutral' | 'pending' | 'progress' | 'success' | 'danger' | 'muted';

export type StatusSummaryItem = {
  key: string;
  label: string;
  tone: StatusSummaryTone;
};

/** Reserved key — selects “all” / clears the status filter. */
export const STATUS_SUMMARY_TOTAL_KEY = 'total';

const TONE_CLASS: Record<StatusSummaryTone, string> = {
  neutral: styles.toneNeutral,
  pending: styles.tonePending,
  progress: styles.toneProgress,
  success: styles.toneSuccess,
  danger: styles.toneDanger,
  muted: styles.toneMuted,
};

interface StatusSummaryBarProps {
  items: readonly StatusSummaryItem[];
  'aria-label'?: string;
  className?: string;
  /** When set with `onSelect`, pills act as status filters (Total = clear). */
  activeKey?: string | null;
  onSelect?: (key: string | null) => void;
}

export function StatusSummaryBar({
  items,
  'aria-label': ariaLabel,
  className,
  activeKey = null,
  onSelect,
}: StatusSummaryBarProps) {
  const interactive = typeof onSelect === 'function';

  return (
    <div
      className={classNames(styles.bar, className)}
      aria-label={ariaLabel}
      role={interactive ? 'group' : undefined}
    >
      {items.map((item) => {
        const isTotal = item.key === STATUS_SUMMARY_TOTAL_KEY;
        const selected = interactive && (isTotal ? activeKey == null : activeKey === item.key);
        const classNamePill = classNames(
          styles.pill,
          TONE_CLASS[item.tone],
          interactive && styles.pillButton,
          selected && styles.pillActive,
        );

        if (!interactive) {
          return (
            <span key={item.key} className={classNamePill}>
              <span className={styles.dot} aria-hidden />
              {item.label}
            </span>
          );
        }

        return (
          <button
            key={item.key}
            type="button"
            className={classNamePill}
            aria-pressed={selected}
            onClick={() => {
              if (isTotal) {
                onSelect(null);
                return;
              }
              onSelect(activeKey === item.key ? null : item.key);
            }}
          >
            <span className={styles.dot} aria-hidden />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
