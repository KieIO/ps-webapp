import type { ReactNode } from 'react';
import { Button } from 'antd';
import styles from './FilterSection.module.scss';

interface FilterSectionProps {
  children: ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  resetIcon?: ReactNode;
  className?: string;
  resetClassName?: string;
}

export function FilterSection({
  children,
  onReset,
  resetLabel = 'Reset',
  resetIcon,
  className,
  resetClassName,
}: FilterSectionProps) {
  return (
    <div className={[styles.section, className].filter(Boolean).join(' ')}>
      <div className={styles.filters}>{children}</div>
      {onReset ? (
        <Button
          onClick={onReset}
          icon={resetIcon}
          className={[styles.reset, resetClassName].filter(Boolean).join(' ')}
        >
          {resetLabel}
        </Button>
      ) : null}
    </div>
  );
}
