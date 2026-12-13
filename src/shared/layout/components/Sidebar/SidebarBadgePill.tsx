import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SidebarBadge } from '../../utils/sidebarBadges';
import styles from './Sidebar.module.scss';

function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}

/**
 * Count pill with a body-portaled tooltip.
 * Ant Design Tooltip inside Menu is unreliable (overflow + remount on hover).
 */
export function SidebarBadgePill({ badge }: { badge: SidebarBadge }) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCoords({
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const show = () => {
    updatePosition();
    setOpen(true);
  };

  const hide = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  return (
    <>
      <span
        ref={triggerRef}
        className={styles.badge}
        // Native title as fallback if portal tooltip is blocked.
        title={badge.tooltip}
        aria-label={badge.tooltip}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        {formatBadgeCount(badge.count)}
      </span>
      {open
        ? createPortal(
            <div
              id={tooltipId}
              role="tooltip"
              className={styles.badgeTooltip}
              style={{ top: coords.top, left: coords.left }}
            >
              {badge.tooltip}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
