import { ROUTES } from '@/config/constants';

export type ShellBreadcrumbItem = {
  label: string;
  path?: string;
};

const HOME_CRUMB: ShellBreadcrumbItem = { label: 'Pokeslide', path: ROUTES.HOME };

/** Longest-prefix match so nested routes resolve correctly. */
const BREADCRUMB_BY_PREFIX: Array<{ prefix: string; crumbs: ShellBreadcrumbItem[] }> = [
  {
    prefix: ROUTES.PROJECTS_ARCHIVED,
    crumbs: [HOME_CRUMB, { label: 'Dự án', path: ROUTES.PROJECTS }, { label: 'Đã lưu trữ' }],
  },
  {
    prefix: ROUTES.PROJECTS,
    crumbs: [HOME_CRUMB, { label: 'Dự án' }],
  },
  {
    prefix: ROUTES.PROJECT_TRACKER_LEGACY_V2,
    crumbs: [HOME_CRUMB, { label: 'Project Tracker' }],
  },
  {
    prefix: ROUTES.PROJECT_TRACKER_LEGACY,
    crumbs: [HOME_CRUMB, { label: 'Project Tracker' }],
  },
  {
    prefix: ROUTES.PROJECT_TASKS,
    crumbs: [
      HOME_CRUMB,
      { label: 'Công việc', path: ROUTES.PROJECT_TASKS },
      { label: 'Task dự án' },
    ],
  },
  {
    prefix: ROUTES.NON_PROJECT_TASKS,
    crumbs: [
      HOME_CRUMB,
      { label: 'Công việc', path: ROUTES.PROJECT_TASKS },
      { label: 'Task ngoài dự án' },
    ],
  },
  {
    prefix: ROUTES.CREATIVE_REVIEW,
    crumbs: [HOME_CRUMB, { label: 'Hàng chờ Creative' }],
  },
  {
    prefix: ROUTES.OVERTIME,
    crumbs: [HOME_CRUMB, { label: 'Overtime' }],
  },
  {
    prefix: ROUTES.USERS,
    crumbs: [HOME_CRUMB, { label: 'Người dùng' }],
  },
  {
    prefix: ROUTES.HOME,
    crumbs: [HOME_CRUMB, { label: 'Tổng quan' }],
  },
  {
    prefix: ROUTES.PROJECT_TRACKER,
    crumbs: [HOME_CRUMB, { label: 'Project Tracker' }],
  },
];

export function resolveShellBreadcrumb(pathname: string): ShellBreadcrumbItem[] {
  if (pathname.startsWith(`${ROUTES.PROJECTS}/`) && pathname !== ROUTES.PROJECTS_ARCHIVED) {
    return [HOME_CRUMB, { label: 'Dự án', path: ROUTES.PROJECTS }, { label: 'Chi tiết' }];
  }

  const match = BREADCRUMB_BY_PREFIX.find((entry) => {
    if (entry.prefix === '/') {
      return pathname === '/' || pathname === '';
    }
    return pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`);
  });

  return match?.crumbs ?? [HOME_CRUMB];
}
