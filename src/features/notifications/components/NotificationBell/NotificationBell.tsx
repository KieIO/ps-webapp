import { CloseOutlined } from '@ant-design/icons';
import { Button, Drawer, Segmented } from 'antd';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationList,
} from '../../hooks/useNotifications';
import { NotificationFeed } from '../NotificationFeed/NotificationFeed';
import styles from './NotificationBell.module.scss';

const BELL_PREVIEW_LIMIT = 8;

type FeedFilter = 'all' | 'unread';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  // Badge uses the default list; unread feed loads only while the drawer is open.
  const allQuery = useNotificationList(BELL_PREVIEW_LIMIT);
  const unreadQuery = useNotificationList(BELL_PREVIEW_LIMIT, {
    unreadOnly: true,
    enabled: open,
  });
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const unreadCount = allQuery.data?.unreadCount ?? unreadQuery.data?.unreadCount ?? 0;
  const allItems = allQuery.data?.items ?? [];
  const unreadItems = useMemo(
    () => (unreadQuery.data?.items ?? []).filter((item) => !item.isRead),
    [unreadQuery.data?.items],
  );
  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  const visibleItems = feedFilter === 'unread' ? unreadItems : allItems;
  const listLoading =
    feedFilter === 'unread'
      ? unreadQuery.isLoading && unreadItems.length === 0
      : allQuery.isLoading && allItems.length === 0;

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
          setFeedFilter('all');
          void allQuery.refetch();
        }}
      >
        <img
          className={styles.icon}
          src="/assets/icons/bell-01-line.svg"
          alt=""
          width={20}
          height={20}
          aria-hidden
        />
        {unreadCount > 0 ? (
          <span className={styles.badge} aria-hidden>
            {badgeLabel}
          </span>
        ) : null}
      </button>

      <Drawer
        open={open}
        onClose={close}
        placement="right"
        width={440}
        closable={false}
        destroyOnHidden
        rootClassName={styles.drawerRoot}
        classNames={{
          wrapper: styles.drawerWrapper,
          section: styles.drawer,
        }}
        styles={{
          body: { padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
          header: { display: 'none' },
          footer: { display: 'none' },
        }}
      >
        <div className={styles.panel}>
          <div className={styles.header}>
            <div className={styles.headerText}>
              <p className={styles.title}>Thông báo</p>
              <p className={styles.subtitle}>
                {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Đã xem hết'}
              </p>
            </div>
            <button type="button" className={styles.closeBtn} aria-label="Đóng" onClick={close}>
              <CloseOutlined />
            </button>
          </div>

          <div className={styles.filters}>
            <Segmented
              className={styles.segmented}
              value={feedFilter}
              onChange={(value) => setFeedFilter(value as FeedFilter)}
              options={[
                { label: 'Tất cả', value: 'all' },
                {
                  label: unreadCount > 0 ? `Chưa đọc · ${unreadCount}` : 'Chưa đọc · 0',
                  value: 'unread',
                },
              ]}
              block
            />
          </div>

          <div className={styles.feed}>
            <NotificationFeed
              items={visibleItems}
              isLoading={listLoading}
              groupByDay
              emptyDescription={
                feedFilter === 'unread' ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo'
              }
              onItemClick={(item) => {
                if (!item.isRead) markRead.mutate(item.id);
                close();
              }}
            />
          </div>

          <div className={styles.footer}>
            <Button
              className={styles.markAllBtn}
              disabled={unreadCount === 0 || markAll.isPending}
              loading={markAll.isPending}
              onClick={() => markAll.mutate()}
            >
              Đánh dấu tất cả đã đọc
            </Button>
            <Link to={ROUTES.NOTIFICATIONS} className={styles.allLink} onClick={close}>
              Xem tất cả
            </Link>
          </div>
        </div>
      </Drawer>
    </>
  );
}
