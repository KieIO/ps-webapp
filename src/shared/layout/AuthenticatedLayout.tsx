import classNames from 'classnames';
import { Suspense, useEffect } from 'react';
import { Navigate, Outlet, useMatches } from 'react-router-dom';
import { env } from '@/config/env';
import { ROUTES } from '@/config/constants';
import { authApi } from '@/features/auth/api';
import { NotificationStreamProvider } from '@/features/notifications/components/NotificationStreamProvider/NotificationStreamProvider';
import { useAppDispatch } from '@/shared/hooks/useAppDispatch';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { patchAuthUser } from '@/store/slices/authSlice';
import { ShellBreadcrumbProvider } from './ShellBreadcrumbContext';
import { Sidebar } from './components/Sidebar/Sidebar';
import { TopHeader } from './components/TopHeader/TopHeader';
import styles from './AuthenticatedLayout.module.scss';

interface RouteHandle {
  contentLayout?: 'flush';
}

export function AuthenticatedLayout() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const matches = useMatches();
  const isFlushContent = matches.some(
    (match) => (match.handle as RouteHandle | undefined)?.contentLayout === 'flush',
  );

  // Keep header name/avatar in sync with the server (stale localStorage after profile edits).
  useEffect(() => {
    if (!isAuthenticated || env.useAuthMock) return;

    let cancelled = false;
    void authApi
      .me()
      .then((user) => {
        if (!cancelled) dispatch(patchAuthUser(user));
      })
      .catch(() => {
        // Ignore — expired tokens are handled by the API interceptor.
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return (
    <NotificationStreamProvider>
      <ShellBreadcrumbProvider>
        <div className={styles.layout}>
          <Sidebar />
          <div className={styles.main}>
            <TopHeader />
            <main className={classNames(styles.content, isFlushContent && styles.contentFlush)}>
              <Suspense fallback={null}>
                <Outlet />
              </Suspense>
            </main>
          </div>
        </div>
      </ShellBreadcrumbProvider>
    </NotificationStreamProvider>
  );
}
