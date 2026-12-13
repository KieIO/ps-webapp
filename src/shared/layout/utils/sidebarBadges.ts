import { ROLES, type Role } from '@/config/permissions';
import type { Project } from '@/features/projects/schemas/project.schema';
import { countActionableQueueItems } from '@/features/tasks/utils/creativePipeline';
import { filterTasksAssignedToEmployee } from '@/features/tasks/utils/taskListVisibility';
import type { MyTask } from '@/features/tasks/schemas/task.schema';

export type SidebarBadge = {
  count: number;
  tooltip: string;
};

export const SIDEBAR_BADGE_TOOLTIPS = {
  overtime: 'OT requests awaiting approval',
  projectsNeedingEvaluation: 'Completed projects awaiting evaluation',
  projectsUnconfirmed: 'Unconfirmed projects',
  creativeQueueCh: 'Tasks from Project still awaiting CM assignment',
  creativeQueueCm: 'Tasks from CH still awaiting Staff assignment',
  staffUnconfirmed: 'Assigned tasks not yet confirmed',
} as const;

/** Completed projects that still need a Head evaluation score. */
export function countProjectsNeedingEvaluation(projects: readonly Project[]): number {
  return projects.filter(
    (project) => project.status === 'finish' && !project.archivedAt && !project.evaluation.trim(),
  ).length;
}

/** Projects still in “Not updated” / chưa xác nhận. */
export function countUnconfirmedProjects(projects: readonly Project[]): number {
  return projects.filter((project) => project.status === 'not_updated' && !project.archivedAt)
    .length;
}

/** Staff tasks assigned but not yet confirmed. */
export function countUnconfirmedStaffTasks(
  tasks: readonly MyTask[],
  role: Role | undefined,
  userId: string | undefined,
): number {
  return filterTasksAssignedToEmployee(tasks as MyTask[], role, userId).filter(
    (task) => task.staffConfirmation === 'not_updated',
  ).length;
}

export function countCreativeQueueBadge(
  tasks: readonly MyTask[],
  role: Role | undefined,
  userId: string | undefined,
): number {
  if (role === ROLES.CREATIVE_HEAD) {
    return countActionableQueueItems(tasks as MyTask[], 'ch', userId, role);
  }
  if (role === ROLES.CREATIVE_MANAGER) {
    return countActionableQueueItems(tasks as MyTask[], 'cm', userId, role, 'intake');
  }
  return 0;
}

export function creativeQueueBadgeTooltip(role: Role | undefined): string {
  if (role === ROLES.CREATIVE_MANAGER) return SIDEBAR_BADGE_TOOLTIPS.creativeQueueCm;
  return SIDEBAR_BADGE_TOOLTIPS.creativeQueueCh;
}
