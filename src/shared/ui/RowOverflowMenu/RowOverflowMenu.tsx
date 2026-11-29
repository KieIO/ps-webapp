import { useCallback, useState, type ReactNode } from 'react';
import { Button, Dropdown, Spin } from 'antd';
import styles from './RowOverflowMenu.module.scss';

/** Horizontal ⋯ — round dots, Figma weight (Ant EllipsisOutlined reads too thin). */
function EllipsisIcon() {
  return (
    <svg
      className={styles.triggerIcon}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden
      focusable="false"
    >
      <circle cx="3" cy="8" r="1.5" fill="currentColor" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
      <circle cx="13" cy="8" r="1.5" fill="currentColor" />
    </svg>
  );
}

export type RowOverflowMenuItem = {
  key: string;
  label: string;
  ariaLabel?: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  /** Native/tooltip hint when the item is disabled. */
  title?: string;
  onClick: () => void;
};

export type RowOverflowMenuProps = {
  ariaLabel: string;
  menuAriaLabel?: string;
  items: RowOverflowMenuItem[];
  /** Rendered after a divider (archive / delete / etc.). */
  destructiveItems?: RowOverflowMenuItem[];
  busy?: boolean;
  disabled?: boolean;
};

/**
 * Canonical table-row ⋯ menu (Projects Figma): 28px circle trigger, hover+click,
 * instant custom panel. Prefer this over Ant EllipsisOutlined / MoreOutlined.
 */
export function RowOverflowMenu({
  ariaLabel,
  menuAriaLabel,
  items,
  destructiveItems = [],
  busy = false,
  disabled = false,
}: RowOverflowMenuProps) {
  const [open, setOpen] = useState(false);

  const closeThen = useCallback((fn: () => void) => {
    setOpen(false);
    // Defer so the overlay unmounts before modal/navigation steals focus.
    window.setTimeout(fn, 0);
  }, []);

  const renderItem = (action: RowOverflowMenuItem) => (
    <button
      key={action.key}
      type="button"
      className={`${styles.item}${action.danger ? ` ${styles.itemDanger}` : ''}`}
      aria-label={action.ariaLabel ?? action.label}
      disabled={busy || action.disabled}
      title={action.disabled ? action.title : undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (action.disabled) return;
        closeThen(action.onClick);
      }}
    >
      {action.icon ? (
        <span className={styles.itemIcon} aria-hidden>
          {action.icon}
        </span>
      ) : null}
      <span className={styles.itemLabel}>{action.label}</span>
    </button>
  );

  return (
    <Dropdown
      trigger={['hover', 'click']}
      open={open}
      onOpenChange={(next) => {
        if (disabled) return;
        setOpen(next);
      }}
      mouseEnterDelay={0}
      mouseLeaveDelay={0.12}
      placement="bottomRight"
      transitionName=""
      destroyOnHidden
      rootClassName={styles.dropdownRoot}
      popupRender={() => (
        <div
          className={styles.menu}
          role="menu"
          aria-label={menuAriaLabel ?? ariaLabel}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          {busy ? (
            <div className={styles.busy}>
              <Spin size="small" />
            </div>
          ) : (
            <>
              {items.map(renderItem)}
              {items.length > 0 && destructiveItems.length > 0 ? (
                <div className={styles.divider} role="separator" />
              ) : null}
              {destructiveItems.map(renderItem)}
            </>
          )}
        </div>
      )}
    >
      <Button
        type="text"
        size="small"
        className={styles.trigger}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        icon={busy ? <Spin size="small" /> : <EllipsisIcon />}
        onClick={(e) => e.stopPropagation()}
      />
    </Dropdown>
  );
}
