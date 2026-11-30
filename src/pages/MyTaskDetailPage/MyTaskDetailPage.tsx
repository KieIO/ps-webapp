import { Button } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { TaskDetailView } from '@/features/tasks/components/TaskDetailView/TaskDetailView';
import { useMyTask } from '@/features/tasks/hooks/useMyTask';
import type { TaskCategory } from '@/features/tasks/schemas/task.schema';
import { getTaskListBackLabel, getTaskListPath } from '@/features/tasks/utils/taskDetail';
import styles from './MyTaskDetailPage.module.scss';

interface TaskDetailLocationState {
  from?: TaskCategory;
  backTo?: string;
  backLabel?: string;
}

export default function MyTaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as TaskDetailLocationState | null;
  const { data: task } = useMyTask(id ?? '');

  const listCategory = locationState?.from ?? task?.taskCategory ?? 'project';
  const listPath = locationState?.backTo || getTaskListPath(listCategory);
  const backLabel = locationState?.backLabel || getTaskListBackLabel(listCategory);

  if (!id) {
    return null;
  }

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          className={styles.backBtn}
          onClick={() => navigate(listPath)}
        >
          {backLabel}
        </Button>
      </div>

      <TaskDetailView taskId={id} />
    </div>
  );
}
