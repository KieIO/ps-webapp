export const ROUTES = {
  // Auth
  LOGIN: '/login',

  // All roles
  /**
   * Landing route (`/`).
   * Renders Project Tracker when the user has `VIEW_CAPACITY_FULL`;
   * otherwise redirects to project tasks.
   */
  DASHBOARD: '/',
  /** Role-aware Home dashboard (Head / Creative Head / Admin). Not available to Employee / PM / CM. */
  HOME: '/home',
  /** Hidden temporarily — dashboard page kept for later use */
  DASHBOARD_LEGACY: '/dashboard',
  MY_TASKS: '/tasks/project',
  PROJECT_TASKS: '/tasks/project',
  NON_PROJECT_TASKS: '/tasks/non-project',
  MY_TASK_DETAIL: '/tasks/detail/:id',
  /** Reserved — page scaffold exists; not wired in sidebar/router yet */
  TIME_LOG: '/time-log',
  NOTIFICATIONS: '/notifications',

  // PM / Manager
  PROJECTS: '/projects',
  PROJECTS_ARCHIVED: '/projects/archived',
  PROJECT_DETAIL: '/projects/:id',
  TASK_MANAGE: '/tasks/manage',
  TASK_NEW: '/tasks/new',
  TASK_EDIT: '/tasks/:id/edit',
  WORKLOAD: '/workload',
  QUALITY: '/quality',

  // Creative Head / Creative Manager
  CREATIVE_REVIEW: '/creative/review',
  DA_TRACKING: '/creative/da',

  // Manager-level / admin settings routes
  CAPACITY: '/capacity',
  CAPACITY_MONTHLY: '/capacity/monthly',
  CAPACITY_FORECAST: '/capacity/forecast',
  PROJECT_TRACKER: '/',
  /** @deprecated Use `PROJECT_TRACKER` — kept for redirects from old bookmarks */
  PROJECT_TRACKER_LEGACY: '/tracker',
  /** @deprecated Use `PROJECT_TRACKER` — kept for redirects from old bookmarks */
  PROJECT_TRACKER_LEGACY_V2: '/v2/tracker',
  PERFORMANCE: '/performance',
  KPI_SETTINGS: '/performance/settings',
  OVERTIME: '/overtime',
  REPORTS: '/reports',
  PRODUCTIVITY: '/reports/productivity',
  /** Team vs individual performance comparison (Head / Creative Head / Admin). */
  TEAM_COMPARISON: '/reports/team-comparison',
  /** Employee drill-down from Team comparison. */
  EMPLOYEE_PERFORMANCE: '/reports/team-comparison/:userId',
  /** @deprecated Use `PRODUCTIVITY` — kept for redirects from old bookmarks */
  PRODUCTIVITY_LEGACY: '/performance/productivity',

  // Admin / HR
  USERS: '/users',
  USER_DETAIL: '/users/:id',
  ROLES: '/roles',
  AUDIT_LOG: '/audit',
  TITLE_MANAGEMENT: '/settings/titles',
  // Hidden from nav; route redirects to 404. Prefer Catalog → Departments. Consider removing later.
  DEPARTMENT_MANAGEMENT: '/settings/departments',

  CLIENT_MANAGEMENT: '/settings/clients',
  CLIENT_DETAIL: '/clients/:id',
  EMPLOYEE_CAPACITY_FORMULA: '/settings/employee-capacity-formula',
  // Hidden from nav; route redirects to 404. Prefer Catalog → Task types & scores. Consider removing later.
  TASK_SCORE: '/settings/task-score',

  SETTINGS_GENERAL: '/settings/general',

  // System
  FORBIDDEN: '/403',
  NOT_FOUND: '/404',
} as const;

// Dynamic route helpers
export const buildProjectDetailPath = (id: string) => `/projects/${id}`;
export const buildProjectTasksPath = (options?: {
  projectName?: string;
  search?: string;
  /** Calendar day the task is active on (YYYY-MM-DD). Prefer this over outputMetric for tracker drills. */
  workDate?: string;
  /** Productivity KPI drill only — filters by project department (project vs creative DA). */
  outputMetric?: 'project_slides' | 'creative_da';
  outputMonth?: string;
}) => {
  const params = new URLSearchParams();
  const projectName = options?.projectName?.trim();
  const search = options?.search?.trim();
  const workDate = options?.workDate?.trim();
  const outputMetric = options?.outputMetric;
  const outputMonth = options?.outputMonth?.trim();
  if (projectName) params.set('projectName', projectName);
  if (search) params.set('search', search);
  if (workDate && /^\d{4}-\d{2}-\d{2}$/.test(workDate)) {
    params.set('workDate', workDate);
  }
  if (outputMetric && outputMonth && /^\d{4}-\d{2}$/.test(outputMonth)) {
    params.set('outputMetric', outputMetric);
    params.set('outputMonth', outputMonth);
  }
  const query = params.toString();
  return query ? `${ROUTES.PROJECT_TASKS}?${query}` : ROUTES.PROJECT_TASKS;
};
export const buildClientDetailPath = (id: string) => `/clients/${id}`;
export const buildMyTaskDetailPath = (
  id: string,
  options?: { tab?: 'revision' | 'evaluation'; from?: string },
) => {
  const params = new URLSearchParams();
  if (options?.tab) params.set('tab', options.tab);
  const from = options?.from?.trim();
  if (from && from !== id) params.set('from', from);
  const query = params.toString();
  return query ? `/tasks/detail/${id}?${query}` : `/tasks/detail/${id}`;
};

/** Creative queue — persist CM frame / CH↔CM view so browser back restores the tab. */
export const buildCreativeReviewPath = (options?: {
  view?: 'ch' | 'cm';
  frame?: 'intake' | 'execution';
}) => {
  const params = new URLSearchParams();
  if (options?.view === 'ch' || options?.view === 'cm') params.set('view', options.view);
  if (options?.frame === 'execution') params.set('frame', 'execution');
  const query = params.toString();
  return query ? `${ROUTES.CREATIVE_REVIEW}?${query}` : ROUTES.CREATIVE_REVIEW;
};
export const buildTaskEditPath = (id: string) => `/tasks/${id}/edit`;
export const buildUserDetailPath = (id: string) => `/users/${id}`;
export const buildEmployeePerformancePath = (userId: string) =>
  `/reports/team-comparison/${userId}`;
export const buildOvertimeDetailPath = (id: string) =>
  `${ROUTES.OVERTIME}?id=${encodeURIComponent(id)}`;

export const APP_NAME = 'Pokeslide Internal Platform';

/** Public docs site (Docusaurus on Vercel). Opens in a new tab from the app sidebar. */
export const DOCS_URL = 'https://pokeslide-docs.vercel.app';

/** Figma UI redesign preview. Opens in a new tab from the app sidebar. */
export const DESIGN_PREVIEW_URL = 'https://ps-fig.vercel.app';

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  PAGE_SIZE_OPTIONS: [10, 20, 50, 100],
} as const;

export const DATE_FORMAT = 'DD/MM/YYYY';
/** Task deadline picker / compact table display (date + hour:minute). */
export const DATETIME_SHORT_FORMAT = 'DD/MM/YYYY HH:mm';
/** Task start/deadline timestamps stored as UTC (wall-clock). */
export const DATETIME_FORMAT = 'DD/MM/YYYY HH:mm:ss';
