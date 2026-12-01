import { ROUTES } from '@/config/constants';

export type ShellBreadcrumbItem = {
  label: string;
  path?: string;
};

export const HOME_CRUMB: ShellBreadcrumbItem = { label: 'Pokeslide', path: ROUTES.HOME };

const TASK_MANAGEMENT_CRUMB: ShellBreadcrumbItem = {
  label: 'Task management',
  path: ROUTES.PROJECT_TASKS,
};

/** Longest-prefix match so nested routes resolve correctly. */
const BREADCRUMB_BY_PREFIX: Array<{ prefix: string; crumbs: ShellBreadcrumbItem[] }> = [
  {
    prefix: ROUTES.PROJECTS_ARCHIVED,
    crumbs: [HOME_CRUMB, { label: 'Projects', path: ROUTES.PROJECTS }, { label: 'Archived' }],
  },
  {
    prefix: ROUTES.PROJECTS,
    crumbs: [HOME_CRUMB, { label: 'Projects' }],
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
    crumbs: [HOME_CRUMB, TASK_MANAGEMENT_CRUMB, { label: 'Project Tasks' }],
  },
  {
    prefix: ROUTES.NON_PROJECT_TASKS,
    crumbs: [HOME_CRUMB, TASK_MANAGEMENT_CRUMB, { label: 'Non-project Tasks' }],
  },
  {
    prefix: ROUTES.CREATIVE_REVIEW,
    crumbs: [HOME_CRUMB, { label: 'Creative Queue' }],
  },
  {
    prefix: ROUTES.OVERTIME,
    crumbs: [HOME_CRUMB, { label: 'Overtime' }],
  },
  {
    prefix: ROUTES.USERS,
    crumbs: [HOME_CRUMB, { label: 'Users' }],
  },
  {
    prefix: ROUTES.HOME,
    crumbs: [HOME_CRUMB, { label: 'Overview' }],
  },
  {
    prefix: ROUTES.PROJECT_TRACKER,
    crumbs: [HOME_CRUMB, { label: 'Project Tracker' }],
  },
];

/** Project detail trail — last label is usually the project name (via override). */
export function buildProjectDetailBreadcrumb(projectName?: string | null): ShellBreadcrumbItem[] {
  return [
    HOME_CRUMB,
    { label: 'Projects', path: ROUTES.PROJECTS },
    { label: projectName?.trim() || 'Details' },
  ];
}

/** User profile trail — last label is the display name (via override). */
export function buildUserDetailBreadcrumb(userName?: string | null): ShellBreadcrumbItem[] {
  return [
    HOME_CRUMB,
    { label: 'Users', path: ROUTES.USERS },
    { label: userName?.trim() || 'Profile' },
  ];
}

/**
 * Task detail trail — mirrors Figma (`Pokeslide > Task management > … > task`).
 * `listPath` / category choose Project Tasks vs Non-project vs Creative Queue.
 */
export function buildTaskDetailBreadcrumb(options: {
  title?: string | null;
  listPath?: string | null;
  taskCategory?: 'project' | 'non_project' | null;
}): ShellBreadcrumbItem[] {
  const title = options.title?.trim() || 'Task';
  const listPath = options.listPath?.trim() ?? '';

  if (listPath === ROUTES.CREATIVE_REVIEW || listPath.startsWith(`${ROUTES.CREATIVE_REVIEW}?`)) {
    return [HOME_CRUMB, { label: 'Creative Queue', path: listPath }, { label: title }];
  }

  if (
    options.taskCategory === 'non_project' ||
    listPath === ROUTES.NON_PROJECT_TASKS ||
    listPath.startsWith(`${ROUTES.NON_PROJECT_TASKS}?`)
  ) {
    return [
      HOME_CRUMB,
      TASK_MANAGEMENT_CRUMB,
      { label: 'Non-project Tasks', path: listPath || ROUTES.NON_PROJECT_TASKS },
      { label: title },
    ];
  }

  return [
    HOME_CRUMB,
    TASK_MANAGEMENT_CRUMB,
    { label: 'Project Tasks', path: listPath || ROUTES.PROJECT_TASKS },
    { label: title },
  ];
}

const TASK_DETAIL_PATH_PREFIX = ROUTES.MY_TASK_DETAIL.replace(/:id$/, '');

export function resolveShellBreadcrumb(pathname: string): ShellBreadcrumbItem[] {
  if (pathname.startsWith(TASK_DETAIL_PATH_PREFIX)) {
    return buildTaskDetailBreadcrumb({});
  }

  if (pathname.startsWith(`${ROUTES.PROJECTS}/`) && pathname !== ROUTES.PROJECTS_ARCHIVED) {
    return buildProjectDetailBreadcrumb();
  }

  const match = BREADCRUMB_BY_PREFIX.find((entry) => {
    if (entry.prefix === '/') {
      return pathname === '/' || pathname === '';
    }
    return pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`);
  });

  return match?.crumbs ?? [HOME_CRUMB];
}
