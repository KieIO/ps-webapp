import { useMemo } from 'react';
import { ROLES } from '@/config/permissions';
import {
  filterTasksAssignedToEmployee,
  filterTasksForViewerRole,
} from '@/features/tasks/utils/taskListVisibility';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { useProjectTasks } from '../../hooks/useProjectTasks';
import { ProjectDetailTaskTable } from '../ProjectDetailTaskTable/ProjectDetailTaskTable';
import type { Project } from '../../schemas/project.schema';
import styles from './ProjectTasksTab.module.scss';

interface ProjectTasksTabProps {
  project: Project;
}

export function ProjectTasksTab({ project }: ProjectTasksTabProps) {
  const role = useAppSelector((state) => state.auth.user?.role);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const { data, isLoading } = useProjectTasks(project.name);

  const tasks = useMemo(() => {
    const items = data?.items ?? [];
    // PM oversight: keep parents (incl. Đã chia nhỏ) + revisions; hide CM→Staff slices.
    if (role === ROLES.PM) {
      return filterTasksForViewerRole(items, role);
    }
    // Employee: only tasks they are assigned to (safety net if API returns broader set).
    return filterTasksAssignedToEmployee(items, role, userId);
  }, [data?.items, role, userId]);

  return (
    <div className={styles.wrap}>
      <ProjectDetailTaskTable tasks={tasks} loading={isLoading} total={tasks.length} />
    </div>
  );
}
