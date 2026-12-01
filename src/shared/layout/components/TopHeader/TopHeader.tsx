import { Avatar, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { LogoutOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons';
import { ChevronRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { buildUserDetailPath, ROUTES } from '@/config/constants';
import { ROLE_LABELS, type Role } from '@/config/permissions';
import { NotificationBell } from '@/features/notifications/components/NotificationBell/NotificationBell';
import { useAppDispatch } from '@/shared/hooks/useAppDispatch';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { resolveMediaUrl } from '@/shared/utils/mediaUrl';
import { logout } from '@/store/slices/authSlice';
import { clearPermissions } from '@/store/slices/permissionSlice';
import { useShellBreadcrumbOverride } from '../../ShellBreadcrumbContext';
import { resolveShellBreadcrumb } from '../../utils/shellBreadcrumb';
import styles from './TopHeader.module.scss';

const SHORT_ROLE_LABELS: Partial<Record<Role, string>> = {
  admin: 'Admin',
  pm: 'PM',
  head: 'Head',
  creative_head: 'Creative Head',
  creative_manager: 'CM',
  employee: 'Employee',
};

export function TopHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  const override = useShellBreadcrumbOverride();
  const crumbs = override ?? resolveShellBreadcrumb(location.pathname);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearPermissions());
    queryClient.clear();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'identity',
      label: (
        <div className={styles.menuIdentity}>
          <span className={styles.menuName}>{user?.name ?? 'User'}</span>
          {user?.email ? <span className={styles.menuEmail}>{user.email}</span> : null}
        </div>
      ),
      disabled: true,
    },
    ...(user?.id
      ? [
          {
            key: 'my-profile',
            icon: <UserOutlined />,
            label: 'My profile',
            onClick: () => navigate(buildUserDetailPath(user.id)),
          } satisfies NonNullable<MenuProps['items']>[number],
        ]
      : []),
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Sign out',
      onClick: handleLogout,
    },
  ];

  const roleLabel = user?.role ? (SHORT_ROLE_LABELS[user.role] ?? ROLE_LABELS[user.role]) : null;

  return (
    <header className={styles.header}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        {crumbs.map((item, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <span key={`${item.label}-${index}`} className={styles.breadcrumbItem}>
              {index > 0 ? (
                <ChevronRight size={12} className={styles.breadcrumbSeparator} aria-hidden />
              ) : null}
              {item.path && !isLast ? (
                <Link to={item.path} className={styles.breadcrumbLink}>
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? styles.breadcrumbCurrent : styles.breadcrumbMuted}>
                  {item.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div className={styles.actions}>
        {roleLabel ? (
          <span className={styles.roleBadge}>
            <SafetyCertificateOutlined className={styles.roleIcon} aria-hidden />
            {roleLabel}
          </span>
        ) : null}

        <NotificationBell />

        <Dropdown menu={{ items: menuItems }} placement="bottomRight" trigger={['click']}>
          <button
            type="button"
            className={styles.userButton}
            aria-label={user?.name ? `Account menu for ${user.name}` : 'Account menu'}
          >
            <Avatar
              key={user?.avatarUrl ?? user?.id ?? 'guest'}
              size={32}
              src={resolveMediaUrl(user?.avatarUrl)}
              icon={<UserOutlined />}
            />
          </button>
        </Dropdown>
      </div>
    </header>
  );
}
