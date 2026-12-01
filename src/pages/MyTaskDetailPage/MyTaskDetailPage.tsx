import { useMemo } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { TaskDetailView } from '@/features/tasks/components/TaskDetailView/TaskDetailView';
import { useMyTask } from '@/features/tasks/hooks/useMyTask';
import type { TaskCategory } from '@/features/tasks/schemas/task.schema';
import { formatTaskDisplayId, getTaskListPath } from '@/features/tasks/utils/taskDetail';
import { useShellBreadcrumbTrail } from '@/shared/layout/ShellBreadcrumbContext';
import { buildTaskDetailBreadcrumb } from '@/shared/layout/utils/shellBreadcrumb';
import styles from './MyTaskDetailPage.module.scss';

interface TaskDetailLocationState {
  from?: TaskCategory;
  backTo?: string;
}

export default function MyTaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const locationState = location.state as TaskDetailLocationState | null;
  const { data: task } = useMyTask(id ?? '');

  const listCategory = locationState?.from ?? task?.taskCategory ?? 'project';
  const listPath = locationState?.backTo || getTaskListPath(listCategory);
  const taskTitle = task ? formatTaskDisplayId(task) : null;

  const crumbs = useMemo(
    () =>
      buildTaskDetailBreadcrumb({
        title: taskTitle,
        listPath,
        taskCategory: listCategory,
      }),
    [listCategory, listPath, taskTitle],
  );
  useShellBreadcrumbTrail(crumbs);

  if (!id) {
    return null;
  }

  return (
    <div className={styles.page}>
      <TaskDetailView taskId={id} />
    </div>
  );
}
