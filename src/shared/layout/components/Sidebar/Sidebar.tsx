import { Menu, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import {
  BookOutlined,
  ExportOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SkinOutlined,
} from '@ant-design/icons';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DESIGN_PREVIEW_URL, DOCS_URL } from '@/config/constants';
import {
  SIDEBAR_ITEMS,
  collectSidebarShortcutTargets,
  resolveClientManagementSelectedPath,
  resolveSidebarChildPath,
  resolveTaskManagementSelectedPath,
} from '@/config/sidebar';
import { roleHasPermission } from '@/features/rbac/utils/permissionDerivation';
import { canViewProjectTracker } from '@/features/rbac/utils/canViewProjectTracker';
import { canAccessHomePage } from '@/features/home/utils/homeScope';
import { useAppDispatch } from '@/shared/hooks/useAppDispatch';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { useSidebarShortcuts } from '@/shared/hooks/useSidebarShortcuts';
import { formatShortcutLabel } from '@/shared/utils/keyboardShortcut';
import { toggleSidebar } from '@/store/slices/uiSlice';
import { SidebarMenuLabel } from './SidebarMenuLabel';
import styles from './Sidebar.module.scss';

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const role = useAppSelector((state) => state.auth.user?.role);
  const permissionConfig = useAppSelector((state) => state.permissionConfig.config);
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  const visibleItems = useMemo(
    () =>
      SIDEBAR_ITEMS.flatMap((item) => {
        if (item.children) {
          const children = item.children.filter((child) => {
            if (!role) return false;
            if (child.roles && !child.roles.includes(role)) return false;
            if (!child.permission) return true;
            return roleHasPermission(role, child.permission, permissionConfig);
          });
          return children.length > 0 ? [{ ...item, children }] : [];
        }

        if (item.key === 'home') {
          return canAccessHomePage(role) ? [item] : [];
        }

        if (item.key === 'project-tracker') {
          return canViewProjectTracker(role, permissionConfig) ? [item] : [];
        }

        if (item.anyOfPermissions?.length) {
          if (!role) return [];
          const allowed = item.anyOfPermissions.some((permission) =>
            roleHasPermission(role, permission, permissionConfig),
          );
          return allowed ? [item] : [];
        }

        if (!item.permission) return [item];
        if (!role) return [];
        return roleHasPermission(role, item.permission, permissionConfig) ? [item] : [];
      }),
    [role, permissionConfig],
  );

  const aliasedSelectedPath = useMemo(
    () =>
      resolveTaskManagementSelectedPath(location.pathname, location.state) ??
      resolveClientManagementSelectedPath(location.pathname),
    [location.pathname, location.state],
  );

  const activeParentKey = useMemo(() => {
    for (const item of visibleItems) {
      if (!item.children) continue;
      const matchedChild = resolveSidebarChildPath(location.pathname, item.children);
      const matchesAlias = item.children.some((child) => child.path === aliasedSelectedPath);
      if (matchedChild || matchesAlias) {
        return item.key;
      }
    }
    return undefined;
  }, [aliasedSelectedPath, location.pathname, visibleItems]);

  const selectedKey = useMemo(() => {
    if (aliasedSelectedPath) return aliasedSelectedPath;

    for (const item of visibleItems) {
      if (item.children) {
        const childPath = resolveSidebarChildPath(location.pathname, item.children);
        if (childPath) return childPath;
      } else if (item.path) {
        if (item.path === '/' && location.pathname === '/') return item.path;
        if (item.path !== '/' && location.pathname.startsWith(item.path)) return item.path;
      }
    }
    return location.pathname === '/' ? '/' : location.pathname;
  }, [aliasedSelectedPath, location.pathname, visibleItems]);

  useEffect(() => {
    if (activeParentKey) {
      setOpenKeys((current) =>
        current.includes(activeParentKey) ? current : [...current, activeParentKey],
      );
    }
  }, [activeParentKey]);

  const shortcutTargets = useMemo(
    () => collectSidebarShortcutTargets(visibleItems),
    [visibleItems],
  );

  useSidebarShortcuts(shortcutTargets);

  const menuItems: MenuProps['items'] = useMemo(
    () =>
      visibleItems.map((item) => {
        if (item.children) {
          return {
            key: item.key,
            icon: <item.icon />,
            label: item.label,
            title: item.label,
            children: item.children.map((child) => ({
              key: child.path,
              label: <SidebarMenuLabel label={child.label} shortcut={child.shortcut} />,
              title: collapsed
                ? child.shortcut
                  ? `${child.label} (${formatShortcutLabel(child.shortcut)})`
                  : child.label
                : undefined,
            })),
          };
        }

        return {
          key: item.path!,
          icon: <item.icon />,
          label: <SidebarMenuLabel label={item.label} shortcut={item.shortcut} />,
          title: collapsed
            ? item.shortcut
              ? `${item.label} (${formatShortcutLabel(item.shortcut)})`
              : item.label
            : undefined,
        };
      }),
    [collapsed, visibleItems],
  );

  const footerLinks = [
    {
      href: DESIGN_PREVIEW_URL,
      label: 'Giao diện mới',
      tooltip: 'Giao diện mới',
      ariaLabel: 'Open new UI preview in a new tab',
      icon: <SkinOutlined className={styles.docsIcon} aria-hidden />,
    },
    {
      href: DOCS_URL,
      label: 'Tài liệu hướng dẫn',
      tooltip: 'Docs',
      ariaLabel: 'Open PokeSlide Docs in a new tab',
      icon: <BookOutlined className={styles.docsIcon} aria-hidden />,
    },
  ] as const;

  return (
    <aside className={[styles.sidebar, collapsed ? styles.collapsed : ''].join(' ')}>
      <div className={styles.logo}>
        <img
          className={styles.logoImage}
          src="/assets/logo-pokeslide-full.svg"
          alt="Pokeslide"
          width={145}
          height={20}
        />
        <span className={styles.logoMark} aria-hidden>
          P
        </span>
        <button
          type="button"
          className={styles.collapseButton}
          onClick={() => dispatch(toggleSidebar())}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        </button>
      </div>

      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        openKeys={collapsed ? [] : openKeys}
        onOpenChange={setOpenKeys}
        items={menuItems}
        inlineCollapsed={collapsed}
        className={styles.menu}
        onClick={({ key }) => {
          if (key.startsWith('/')) {
            navigate(key);
          }
        }}
      />

      <div className={styles.footer}>
        {footerLinks.map((link) => {
          const anchor = (
            <a
              className={styles.docsLink}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.ariaLabel}
            >
              {link.icon}
              {!collapsed ? (
                <>
                  <span className={styles.docsLabel}>{link.label}</span>
                  <ExportOutlined className={styles.docsExternal} aria-hidden />
                </>
              ) : null}
            </a>
          );

          return (
            <Fragment key={link.href}>
              {collapsed ? (
                <Tooltip title={link.tooltip} placement="right">
                  {anchor}
                </Tooltip>
              ) : (
                anchor
              )}
            </Fragment>
          );
        })}
      </div>
    </aside>
  );
}
