export const ROLES = {
  EMPLOYEE: 'employee',
  PM: 'pm',
  CREATIVE_MANAGER: 'creative_manager',
  CREATIVE_HEAD: 'creative_head',
  HEAD: 'head',
  ADMIN: 'admin',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  [ROLES.EMPLOYEE]: 'Employee',
  [ROLES.PM]: 'Project Manager',
  [ROLES.CREATIVE_MANAGER]: 'Creative Manager',
  [ROLES.CREATIVE_HEAD]: 'Creative Head',
  [ROLES.HEAD]: 'Department Head',
  [ROLES.ADMIN]: 'Admin',
};

/** Column order for the permission matrix (least → most privileged). */
export const ROLE_ORDER: Role[] = [
  ROLES.EMPLOYEE,
  ROLES.PM,
  ROLES.CREATIVE_MANAGER,
  ROLES.CREATIVE_HEAD,
  ROLES.HEAD,
  ROLES.ADMIN,
];

export const PERMISSIONS = {
  // Task & Project
  // View: Employee included so they can open participated projects (brief / client knowledge).
  MANAGE_PROJECTS: [
    ROLES.EMPLOYEE,
    ROLES.PM,
    ROLES.CREATIVE_MANAGER,
    ROLES.CREATIVE_HEAD,
    ROLES.HEAD,
    ROLES.ADMIN,
  ],
  // Create / edit project records: Department Head (+ Admin) only.
  CREATE_PROJECT: [ROLES.HEAD, ROLES.ADMIN],
  EDIT_PROJECT: [ROLES.HEAD, ROLES.ADMIN],
  // PM allowlist on Edit Project: endDate, plannedSlides, status, note, milestones
  // (+ dedicated urgency/sales endpoints). Not difficulty / full registry CRUD.
  EDIT_TRACKER_PROJECT: [ROLES.PM, ROLES.HEAD, ROLES.ADMIN],
  // Projects list “Evaluate project” — quality score / note (not task EVALUATE_TASK).
  EVALUATE_PROJECT: [ROLES.HEAD, ROLES.ADMIN],
  ARCHIVE_PROJECT: [ROLES.HEAD, ROLES.ADMIN],
  DELETE_PROJECT: [ROLES.HEAD, ROLES.ADMIN],
  CREATE_TASK: [ROLES.PM, ROLES.ADMIN],
  /** Project Tasks “Assign staff” — not Creative Head (CH giao CM qua Creative Queue). */
  ASSIGN_TASK: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.HEAD, ROLES.ADMIN],
  REVIEW_CREATIVE_TASK: [ROLES.CREATIVE_HEAD],
  // Head/Admin: org-wide inbox. CH keeps this flag for oversight UX but API scopes
  // to Creative department tasks. PM keeps it for oversight UX, scoped to
  // pm_id/handover. CM is ownership-scoped — not org-wide.
  VIEW_ALL_TASKS: [ROLES.PM, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  EVALUATE_TASK: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],

  // Capacity & Workload
  VIEW_CAPACITY: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  VIEW_CAPACITY_FULL: [
    ROLES.PM,
    ROLES.CREATIVE_MANAGER,
    ROLES.CREATIVE_HEAD,
    ROLES.HEAD,
    ROLES.ADMIN,
  ],
  VIEW_WORKLOAD: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],

  // Performance & KPI
  VIEW_PERFORMANCE: [
    ROLES.PM,
    ROLES.CREATIVE_MANAGER,
    ROLES.CREATIVE_HEAD,
    ROLES.HEAD,
    ROLES.ADMIN,
  ],
  EDIT_KPI_SETTINGS: [
    ROLES.PM,
    ROLES.CREATIVE_MANAGER,
    ROLES.CREATIVE_HEAD,
    ROLES.HEAD,
    ROLES.ADMIN,
  ],

  // Quality
  VIEW_QUALITY: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],

  // OT — REQUEST: PM/CM/CH/Head/Admin; APPROVE (request + result review): Head/Admin only
  REQUEST_OT: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  APPROVE_OT: [ROLES.HEAD, ROLES.ADMIN],

  // Reports
  EXPORT_REPORT: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],

  // Users & Admin
  VIEW_USER: [
    ROLES.EMPLOYEE,
    ROLES.PM,
    ROLES.CREATIVE_MANAGER,
    ROLES.CREATIVE_HEAD,
    ROLES.HEAD,
    ROLES.ADMIN,
  ],
  MANAGE_USERS: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  MANAGE_LEAVE: [ROLES.PM, ROLES.CREATIVE_MANAGER, ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  REACTIVATE_USER: [ROLES.ADMIN],
  MANAGE_TITLES: [ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  MANAGE_DEPARTMENTS: [ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  MANAGE_CLIENTS: [ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  // Client Knowledge notes: add/edit/delete. View uses MANAGE_PROJECTS (any project viewer).
  EDIT_CLIENT_NOTE: [
    ROLES.PM,
    ROLES.CREATIVE_MANAGER,
    ROLES.CREATIVE_HEAD,
    ROLES.HEAD,
    ROLES.ADMIN,
  ],
  MANAGE_TASK_SCORES: [ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
  VIEW_AUDIT_LOG: [ROLES.CREATIVE_HEAD, ROLES.HEAD, ROLES.ADMIN],
} as const;

export type Permission = keyof typeof PERMISSIONS;
