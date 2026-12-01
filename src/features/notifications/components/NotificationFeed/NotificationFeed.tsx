import classNames from 'classnames';
import { Empty, Spin } from 'antd';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { getInitials } from '@/shared/utils/person';
import type { Notification } from '../../schemas/notification.schema';
import { formatNotificationRelativeTime } from '../../utils/formatRelativeTime';
import { getNotificationPath } from '../../utils/notificationLinks';
import styles from './NotificationFeed.module.scss';

/** Figma Side-Panel avatar fills (solid, white initials). */
const AVATAR_COLORS = ['#bb4abf', '#4752f0', '#e854b2', '#ef4444', '#0ea5e9', '#14b8a6'] as const;

type DayGroupKey = 'today' | 'earlier';

const DAY_GROUP_LABEL: Record<DayGroupKey, string> = {
  today: 'Hôm nay',
  earlier: 'Trước đó',
};

const localDayKey = (date: Date): string => {
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const calendarDayKey = (iso: string): string => localDayKey(new Date(iso));

const todayKey = (): string => localDayKey(new Date());

/** Prefer actor name from body ("Anh Kiet đã…", "Dev Admin · …"), else title. */
function resolveActorLabel(body: string, title: string): string {
  const trimmed = body.trim();
  if (!trimmed) return title;
  const daMatch = trimmed.match(/^(.+?)\s+đã\s+/i);
  if (daMatch?.[1]) return daMatch[1].trim();
  if (trimmed.includes(' · ')) {
    const first = trimmed.split(' · ')[0]?.trim();
    if (first) return first;
  }
  return title;
}

function avatarColorFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

interface NotificationFeedProps {
  items: Notification[];
  isLoading?: boolean;
  emptyDescription?: string;
  /** Group list into Hôm nay / Trước đó (Figma notification panel). */
  groupByDay?: boolean;
  onItemClick?: (item: Notification) => void;
}

export function NotificationFeed({
  items,
  isLoading,
  emptyDescription = 'Chưa có thông báo',
  groupByDay = false,
  onItemClick,
}: NotificationFeedProps) {
  const role = useAppSelector((state) => state.auth.user?.role);

  const groups = useMemo(() => {
    if (!groupByDay) {
      return [{ key: 'all' as const, label: null as string | null, items }];
    }
    const today = todayKey();
    const todayItems: Notification[] = [];
    const earlierItems: Notification[] = [];
    for (const item of items) {
      if (calendarDayKey(item.createdAt) === today) todayItems.push(item);
      else earlierItems.push(item);
    }
    const next: { key: DayGroupKey; label: string; items: Notification[] }[] = [];
    if (todayItems.length > 0) {
      next.push({ key: 'today', label: DAY_GROUP_LABEL.today, items: todayItems });
    }
    if (earlierItems.length > 0) {
      next.push({ key: 'earlier', label: DAY_GROUP_LABEL.earlier, items: earlierItems });
    }
    return next;
  }, [groupByDay, items]);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Spin size="small" />
      </div>
    );
  }

  if (items.length === 0) {
    return <Empty description={emptyDescription} image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  }

  return (
    <div className={styles.feed}>
      {groups.map((group) => (
        <section key={group.key === 'all' ? 'all' : group.key} className={styles.group}>
          {group.label ? <h3 className={styles.groupLabel}>{group.label}</h3> : null}
          <ul className={styles.list}>
            {group.items.map((item) => {
              const path = getNotificationPath(item, role);
              const timeLabel = formatNotificationRelativeTime(item.createdAt);
              const bodyText = item.body?.trim() || '';
              const actor = resolveActorLabel(bodyText, item.title);
              const initials = getInitials(actor) || '?';
              const meta = [bodyText || null, timeLabel || null].filter(Boolean).join(' · ');
              const content = (
                <>
                  <span
                    className={classNames(styles.avatar, item.isRead && styles.avatarRead)}
                    style={{ backgroundColor: avatarColorFor(actor) }}
                    aria-hidden
                  >
                    {initials}
                  </span>
                  <div className={styles.body}>
                    <p
                      className={classNames(
                        styles.title,
                        item.isRead ? styles.read : styles.unread,
                      )}
                    >
                      {item.title}
                    </p>
                    {meta ? (
                      <p className={classNames(styles.meta, item.isRead && styles.metaRead)}>
                        {meta}
                      </p>
                    ) : null}
                  </div>
                </>
              );

              if (path) {
                return (
                  <li
                    key={item.id}
                    className={classNames(styles.item, item.isRead && styles.itemRead)}
                  >
                    <Link to={path} className={styles.row} onClick={() => onItemClick?.(item)}>
                      {content}
                    </Link>
                  </li>
                );
              }

              return (
                <li
                  key={item.id}
                  className={classNames(styles.item, item.isRead && styles.itemRead)}
                >
                  <button type="button" className={styles.row} onClick={() => onItemClick?.(item)}>
                    {content}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
