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
  SIDEBAR_BADGE_TOOLTIPS,
  countCreativeQueueBadge,
  countProjectsNeedingEvaluation,
  countUnconfirmedProjects,
  countUnconfirmedStaffTasks,
  creativeQueueBadgeTooltip,
  type SidebarBadge,
} from '../utils/sidebarBadges';

export type SidebarBadgeCounts = {
  /** Leaf / parent item keys → badge (e.g. overtime, projects, task-management). */
  byItemKey: Record<string, SidebarBadge>;
  /** Child path → badge (e.g. Creative Queue). */
  byChildPath: Record<string, SidebarBadge>;
};

type Visibility = {
  overtime: boolean;
  projects: boolean;
  creativeQueue: boolean;
  taskManagement: boolean;
};

const badge = (count: number, tooltip: string): SidebarBadge | undefined =>
  count > 0 ? { count, tooltip } : undefined;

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
  // Head (+ Admin with EVALUATE_PROJECT) — completed projects missing evaluation.
  const fetchEvalProjects =
    visibility.projects && canEvaluateProject && (role === ROLES.HEAD || role === ROLES.ADMIN);
  const fetchPmProjects = visibility.projects && role === ROLES.PM;
  const fetchCreativeTasks =
    visibility.creativeQueue && (role === ROLES.CREATIVE_HEAD || role === ROLES.CREATIVE_MANAGER);
  const fetchStaffTasks = visibility.taskManagement && role === ROLES.EMPLOYEE;

  const { data: pendingOvertime = [] } = usePendingOvertime(fetchOt);
  const { data: finishProjects } = useProjectList(
    { status: 'finish' },
    { enabled: fetchEvalProjects },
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
    const byItemKey: Record<string, SidebarBadge> = {};
    const byChildPath: Record<string, SidebarBadge> = {};

    if (fetchOt) {
      const ot = badge(pendingOvertime.length, SIDEBAR_BADGE_TOOLTIPS.overtime);
      if (ot) byItemKey.overtime = ot;
    }

    if (fetchEvalProjects) {
      const projects = badge(
        countProjectsNeedingEvaluation(finishProjects?.items ?? []),
        SIDEBAR_BADGE_TOOLTIPS.projectsNeedingEvaluation,
      );
      if (projects) byItemKey.projects = projects;
    } else if (fetchPmProjects) {
      const projects = badge(
        countUnconfirmedProjects(notUpdatedProjects?.items ?? []),
        SIDEBAR_BADGE_TOOLTIPS.projectsUnconfirmed,
      );
      if (projects) byItemKey.projects = projects;
    }

    if (fetchCreativeTasks) {
      const creative = badge(
        countCreativeQueueBadge(creativeTaskList?.items ?? [], role, userId),
        creativeQueueBadgeTooltip(role),
      );
      if (creative) byChildPath[ROUTES.CREATIVE_REVIEW] = creative;
    }

    if (fetchStaffTasks) {
      const staff = badge(
        countUnconfirmedStaffTasks(staffTaskList?.items ?? [], role, userId),
        SIDEBAR_BADGE_TOOLTIPS.staffUnconfirmed,
      );
      if (staff) byItemKey['task-management'] = staff;
    }

    return { byItemKey, byChildPath };
  }, [
    creativeTaskList?.items,
    fetchCreativeTasks,
    fetchEvalProjects,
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
