import { useMemo } from 'react';
import { ROUTES } from '@/config/constants';
import { ROLES, type Role } from '@/config/permissions';
import { usePendingOvertime } from '@/features/overtime/hooks/useOvertime';
import { useProjectList } from '@/features/projects/hooks/useProjectList';
import type { PermissionConfigMap } from '@/features/rbac/types';
import { roleHasPermission } from '@/features/rbac/utils/permissionDerivation';
import { useMyTaskList } from '@/features/tasks/hooks/useMyTaskList';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import {
  countCreativeQueueBadge,
  countProjectsNeedingEvaluation,
  countUnconfirmedProjects,
  countUnconfirmedStaffTasks,
} from '../utils/sidebarBadges';

export type SidebarBadgeCounts = {
  /** Leaf / parent item keys → count (e.g. overtime, projects, task-management). */
  byItemKey: Record<string, number>;
  /** Child path → count (e.g. Creative Queue). */
  byChildPath: Record<string, number>;
};

type Visibility = {
  overtime: boolean;
  projects: boolean;
  creativeQueue: boolean;
  taskManagement: boolean;
};

export function useSidebarBadgeCounts(
  role: Role | undefined,
  permissionConfig: PermissionConfigMap,
  visibility: Visibility,
): SidebarBadgeCounts {
  const userId = useAppSelector((state) => state.auth.user?.id);

  const canApproveOt = Boolean(role && roleHasPermission(role, 'APPROVE_OT', permissionConfig));
  const canEvaluateProject = Boolean(
    role && roleHasPermission(role, 'EVALUATE_PROJECT', permissionConfig),
  );
  const fetchOt = visibility.overtime && canApproveOt;
  // Head + Admin: completed projects missing evaluation.
  const fetchHeadProjects = visibility.projects && canEvaluateProject;
  // PM only: projects still “Not updated”.
  const fetchPmProjects = visibility.projects && role === ROLES.PM;
  const fetchCreativeTasks =
    visibility.creativeQueue &&
    (role === ROLES.CREATIVE_HEAD || role === ROLES.CREATIVE_MANAGER || role === ROLES.ADMIN);
  const fetchStaffTasks = visibility.taskManagement && role === ROLES.EMPLOYEE;

  const { data: pendingOvertime = [] } = usePendingOvertime(fetchOt);
  const { data: finishProjects } = useProjectList(
    { status: 'finish' },
    { enabled: fetchHeadProjects },
  );
  const { data: notUpdatedProjects } = useProjectList(
    { status: 'not_updated' },
    { enabled: fetchPmProjects },
  );
  const { data: creativeTaskList } = useMyTaskList(
    { taskCategory: 'project' },
    { enabled: fetchCreativeTasks },
  );
  const { data: staffTaskList } = useMyTaskList({}, { enabled: fetchStaffTasks });

  return useMemo(() => {
    const byItemKey: Record<string, number> = {};
    const byChildPath: Record<string, number> = {};

    if (fetchOt) {
      byItemKey.overtime = pendingOvertime.length;
    }

    if (fetchHeadProjects) {
      byItemKey.projects = countProjectsNeedingEvaluation(finishProjects?.items ?? []);
    } else if (fetchPmProjects) {
      byItemKey.projects = countUnconfirmedProjects(notUpdatedProjects?.items ?? []);
    }

    if (fetchCreativeTasks) {
      byChildPath[ROUTES.CREATIVE_REVIEW] = countCreativeQueueBadge(
        creativeTaskList?.items ?? [],
        role,
        userId,
      );
    }

    if (fetchStaffTasks) {
      byItemKey['task-management'] = countUnconfirmedStaffTasks(
        staffTaskList?.items ?? [],
        role,
        userId,
      );
    }

    return { byItemKey, byChildPath };
  }, [
    creativeTaskList?.items,
    fetchCreativeTasks,
    fetchHeadProjects,
    fetchOt,
    fetchPmProjects,
    fetchStaffTasks,
    finishProjects?.items,
    notUpdatedProjects?.items,
    pendingOvertime.length,
    role,
    staffTaskList?.items,
    userId,
  ]);
}
