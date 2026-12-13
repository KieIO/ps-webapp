import { Menu, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import { BookOutlined, ExportOutlined, SkinOutlined } from '@ant-design/icons';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DESIGN_PREVIEW_URL, DOCS_URL, ROUTES } from '@/config/constants';
import {
  SIDEBAR_ITEMS,
  SIDEBAR_SECTION_LABELS,
  SIDEBAR_SECTIONS,
  collectSidebarShortcutTargets,
  resolveClientManagementSelectedPath,
  resolveSidebarChildPath,
  resolveTaskManagementSelectedPath,
  type SidebarItem,
  type SidebarSection,
} from '@/config/sidebar';
import { roleHasPermission } from '@/features/rbac/utils/permissionDerivation';
import { canViewProjectTracker } from '@/features/rbac/utils/canViewProjectTracker';
import { canAccessHomePage } from '@/features/home/utils/homeScope';
import { useAppDispatch } from '@/shared/hooks/useAppDispatch';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { useSidebarShortcuts } from '@/shared/hooks/useSidebarShortcuts';
import { formatShortcutLabel } from '@/shared/utils/keyboardShortcut';
import { toggleSidebar } from '@/store/slices/uiSlice';
import { useSidebarBadgeCounts } from '../../hooks/useSidebarBadgeCounts';
import type { SidebarBadge } from '../../utils/sidebarBadges';
import { SidebarMenuLabel } from './SidebarMenuLabel';
import styles from './Sidebar.module.scss';
import './Sidebar.tree.css';

function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}

function renderBadge(badge: SidebarBadge): ReactNode {
  return (
    <Tooltip
      title={badge.tooltip}
      placement="right"
      mouseEnterDelay={0.1}
      zIndex={2000}
      // Sidebar uses overflow:hidden and Ant Menu clips nested popups.
      getPopupContainer={() => document.body}
    >
      <span className={styles.badge} aria-label={badge.tooltip} role="img">
        {formatBadgeCount(badge.count)}
      </span>
    </Tooltip>
  );
}

function withBadgeLabel(
  label: ReactNode,
  badge: SidebarBadge | undefined,
  collapsed: boolean,
): ReactNode {
  const showBadge = badge != null && badge.count > 0 && !collapsed;
  if (!showBadge) return label;
  return (
    <span className={styles.itemLabelRow}>
      <span className={styles.itemLabelText}>{label}</span>
      {renderBadge(badge)}
    </span>
  );
}

function collapsedTitle(
  label: string,
  shortcut: SidebarItem['shortcut'] | undefined,
  badge: SidebarBadge | undefined,
): string {
  const shortcutPart = shortcut ? ` (${formatShortcutLabel(shortcut)})` : '';
  const badgePart = badge && badge.count > 0 ? ` · ${formatBadgeCount(badge.count)}` : '';
  return `${label}${shortcutPart}${badgePart}`;
}

function toMenuItem(
  item: SidebarItem,
  collapsed: boolean,
  badge: SidebarBadge | undefined,
  childBadgeByPath: Record<string, SidebarBadge>,
): NonNullable<MenuProps['items']>[number] {
  if (item.children) {
    return {
      key: item.key,
      icon: <item.icon />,
      label: withBadgeLabel(item.label, badge, collapsed),
      title: collapsed ? collapsedTitle(item.label, undefined, badge) : item.label,
      children: item.children.map((child) => {
        const childBadge = childBadgeByPath[child.path];
        return {
          key: child.path,
          label: withBadgeLabel(
            <SidebarMenuLabel label={child.label} shortcut={child.shortcut} />,
            childBadge,
            collapsed,
          ),
          title: collapsed ? collapsedTitle(child.label, child.shortcut, childBadge) : undefined,
        };
      }),
    };
  }

  return {
    key: item.path!,
    icon: <item.icon />,
    label: withBadgeLabel(
      <SidebarMenuLabel label={item.label} shortcut={item.shortcut} />,
      badge,
      collapsed,
    ),
    title: collapsed ? collapsedTitle(item.label, item.shortcut, badge) : undefined,
  };
}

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

  const badgeVisibility = useMemo(() => {
    const taskManagement = visibleItems.find((item) => item.key === 'task-management');
    return {
      overtime: visibleItems.some((item) => item.key === 'overtime'),
      projects: visibleItems.some((item) => item.key === 'projects'),
      creativeQueue: Boolean(
        taskManagement?.children?.some((child) => child.path === ROUTES.CREATIVE_REVIEW),
      ),
      taskManagement: Boolean(taskManagement),
    };
  }, [visibleItems]);

  const badgeCounts = useSidebarBadgeCounts(role, permissionConfig, badgeVisibility);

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

  const menuItems: MenuProps['items'] = useMemo(() => {
    const bySection = SIDEBAR_SECTIONS.reduce(
      (acc, section) => {
        acc[section] = visibleItems.filter((item) => item.section === section);
        return acc;
      },
      {} as Record<SidebarSection, SidebarItem[]>,
    );

    return SIDEBAR_SECTIONS.flatMap((section) => {
      const sectionItems = bySection[section];
      if (sectionItems.length === 0) return [];
      // Collapsed Ant menu hides group titles; still keep group structure for order.
      return [
        {
          type: 'group' as const,
          key: `section-${section}`,
          label: SIDEBAR_SECTION_LABELS[section],
          children: sectionItems.map((item) =>
            toMenuItem(item, collapsed, badgeCounts.byItemKey[item.key], badgeCounts.byChildPath),
          ),
        },
      ];
    });
  }, [badgeCounts, collapsed, visibleItems]);

  return (
    <aside
      data-sidebar
      data-collapsed={collapsed ? '' : undefined}
      className={[styles.sidebar, collapsed ? styles.collapsed : ''].filter(Boolean).join(' ')}
    >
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
          <img
            className={styles.collapseIcon}
            src="/assets/icons/icon-layout-left-line.svg"
            alt=""
            width={20}
            height={20}
            aria-hidden
          />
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
        {collapsed ? (
          <>
            <Tooltip title="UI preview" placement="right">
              <a
                className={styles.docsLink}
                href={DESIGN_PREVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open new UI preview in a new tab"
              >
                <SkinOutlined className={styles.docsIcon} aria-hidden />
              </a>
            </Tooltip>
            <Tooltip title="Documentation" placement="right">
              <a
                className={styles.docsLink}
                href={DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open PokeSlide Docs in a new tab"
              >
                <BookOutlined className={styles.docsIcon} aria-hidden />
              </a>
            </Tooltip>
          </>
        ) : (
          <a
            className={styles.docsLink}
            href={DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open PokeSlide Docs in a new tab"
          >
            <BookOutlined className={styles.docsIcon} aria-hidden />
            <span className={styles.docsLabel}>Documentation</span>
            <ExportOutlined className={styles.docsExternal} aria-hidden />
          </a>
        )}
      </div>
    </aside>
  );
}
