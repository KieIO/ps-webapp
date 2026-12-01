import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import axios from 'axios';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { notificationApi } from '../api';
import type { Notification, NotificationListResponse } from '../schemas/notification.schema';
import { applyMarkAllReadToList, applyMarkReadToList } from '../utils/notificationListCache';

export const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;

/** Scoped by user so caches never leak across login sessions. */
export const notificationListKey = (userId: string, limit?: number, unreadOnly = false) =>
  [
    ...NOTIFICATIONS_QUERY_KEY,
    userId,
    'list',
    limit ?? 'default',
    unreadOnly ? 'unread' : 'all',
  ] as const;

export const useNotificationList = (
  limit?: number,
  options?: { enabled?: boolean; unreadOnly?: boolean },
) => {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const unreadOnly = options?.unreadOnly ?? false;

  return useQuery({
    queryKey: notificationListKey(userId ?? 'anonymous', limit, unreadOnly),
    queryFn: () => notificationApi.getList({ limit, unreadOnly }),
    staleTime: 15_000,
    enabled: Boolean(userId) && (options?.enabled ?? true),
  });
};

type MarkReadCacheSnapshot = Array<
  readonly [readonly unknown[], NotificationListResponse | undefined]
>;

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  const userId = useAppSelector((state) => state.auth.user?.id);

  return useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onMutate: async (id) => {
      const scopeKey = userId ? [...NOTIFICATIONS_QUERY_KEY, userId] : NOTIFICATIONS_QUERY_KEY;
      await queryClient.cancelQueries({ queryKey: scopeKey });

      const previous = queryClient.getQueriesData<NotificationListResponse>({
        queryKey: scopeKey,
      }) as MarkReadCacheSnapshot;

      // Optimistic: bump badge immediately. SSE may also set absolute unreadCount;
      // onSuccess must not decrement again or we under-count (6→4).
      patchNotificationCaches(
        queryClient,
        (cache) => applyMarkReadToList(cache, { id }, { adjustUnreadCount: true }),
        userId,
      );

      return { previous };
    },
    onSuccess: (updated) => {
      patchNotificationCaches(
        queryClient,
        (cache) => applyMarkReadToList(cache, updated, { adjustUnreadCount: false }),
        userId,
      );
    },
    onError: (error: unknown, _id, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      if (axios.isAxiosError(error)) {
        message.error(
          (error.response?.data as { message?: string } | undefined)?.message ||
            'Không đánh dấu đã đọc được',
        );
        return;
      }
      message.error('Không đánh dấu đã đọc được');
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  const userId = useAppSelector((state) => state.auth.user?.id);

  return useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onMutate: async () => {
      const scopeKey = userId ? [...NOTIFICATIONS_QUERY_KEY, userId] : NOTIFICATIONS_QUERY_KEY;
      await queryClient.cancelQueries({ queryKey: scopeKey });
      const previous = queryClient.getQueriesData<NotificationListResponse>({
        queryKey: scopeKey,
      }) as MarkReadCacheSnapshot;
      patchNotificationCaches(queryClient, applyMarkAllReadToList, userId);
      return { previous };
    },
    onSuccess: () => {
      patchNotificationCaches(queryClient, applyMarkAllReadToList, userId);
      message.success('Đã đánh dấu tất cả là đã đọc');
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      message.error('Không đánh dấu tất cả được');
    },
  });
};

export const invalidateNotificationQueries = (queryClient: QueryClient, userId?: string) => {
  void queryClient.invalidateQueries({
    queryKey: userId ? [...NOTIFICATIONS_QUERY_KEY, userId] : NOTIFICATIONS_QUERY_KEY,
  });
};

export const applyUnreadCountToCaches = (
  queryClient: QueryClient,
  unreadCount: number,
  userId?: string,
) => {
  const entries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: userId ? [...NOTIFICATIONS_QUERY_KEY, userId] : NOTIFICATIONS_QUERY_KEY,
  });

  let patched = 0;
  for (const [key, data] of entries) {
    if (!data) continue;
    queryClient.setQueryData(key, { ...data, unreadCount });
    patched += 1;
  }

  if (patched === 0 && userId) {
    queryClient.setQueryData<NotificationListResponse>(notificationListKey(userId, 8), {
      items: [],
      total: 0,
      unreadCount,
    });
  }
};

export const prependNotificationToCaches = (
  queryClient: QueryClient,
  notification: Notification,
  unreadCount: number,
  userId?: string,
) => {
  const entries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: userId ? [...NOTIFICATIONS_QUERY_KEY, userId] : NOTIFICATIONS_QUERY_KEY,
  });

  let patched = 0;
  for (const [key, data] of entries) {
    if (!data) continue;
    const limit = limitFromQueryKey(key);
    const withoutDup = data.items.filter((item) => item.id !== notification.id);
    let items = [notification, ...withoutDup];
    // Keep unread-only caches aligned with the API filter.
    if (key[key.length - 1] === 'unread') {
      items = items.filter((item) => !item.isRead);
    }
    queryClient.setQueryData<NotificationListResponse>(key, {
      items: limit > 0 ? items.slice(0, limit) : items,
      total: data.total + (withoutDup.length === data.items.length ? 1 : 0),
      unreadCount,
    });
    patched += 1;
  }

  // Race: SSE can arrive before the first list query settles — seed a bell cache.
  if (patched === 0 && userId) {
    queryClient.setQueryData<NotificationListResponse>(notificationListKey(userId, 8), {
      items: [notification],
      total: 1,
      unreadCount,
    });
  }
};

const limitFromQueryKey = (key: readonly unknown[]): number => {
  // [...notifications, userId, 'list', limit|'default', 'all'|'unread']
  const scope = key[key.length - 1];
  const limitToken =
    scope === 'all' || scope === 'unread' ? key[key.length - 2] : key[key.length - 1];
  if (typeof limitToken === 'number' && Number.isFinite(limitToken) && limitToken > 0) {
    return limitToken;
  }
  if (typeof limitToken === 'string' && limitToken !== 'default') {
    const parsed = Number(limitToken);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
};

const patchNotificationCaches = (
  queryClient: QueryClient,
  updater: (previous: NotificationListResponse) => NotificationListResponse,
  userId?: string,
) => {
  const entries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: userId ? [...NOTIFICATIONS_QUERY_KEY, userId] : NOTIFICATIONS_QUERY_KEY,
  });
  for (const [key, data] of entries) {
    if (!data) continue;
    let next = updater(data);
    // Unread-only caches should drop rows once they are marked read.
    if (key[key.length - 1] === 'unread') {
      next = { ...next, items: next.items.filter((item) => !item.isRead) };
    }
    queryClient.setQueryData(key, next);
  }
};
