import { ROLES, type Role } from '@/config/permissions';
import type { Project } from '@/features/projects/schemas/project.schema';
import { countActionableQueueItems } from '@/features/tasks/utils/creativePipeline';
import { filterTasksAssignedToEmployee } from '@/features/tasks/utils/taskListVisibility';
import type { MyTask } from '@/features/tasks/schemas/task.schema';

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
  // Admin defaults to CH board; CM uses intake (from CH, not yet staff-assigned).
  if (role === ROLES.CREATIVE_HEAD || role === ROLES.ADMIN) {
    return countActionableQueueItems(tasks as MyTask[], 'ch', userId, role);
  }
  if (role === ROLES.CREATIVE_MANAGER) {
    return countActionableQueueItems(tasks as MyTask[], 'cm', userId, role, 'intake');
  }
  return 0;
}
