import { useState } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ROLES } from '@/config/permissions';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { CreateTaskDrawer } from '../CreateTaskDrawer/CreateTaskDrawer';
import { CreateTaskModal } from '../CreateTaskModal/CreateTaskModal';
import { MyTasksList } from '../MyTasksList/MyTasksList';
import type { TaskCategory } from '../../schemas/task.schema';
import styles from './TaskManagementView.module.scss';

interface TaskManagementViewProps {
  title: string;
  subtitle: string;
  taskCategory: TaskCategory;
}

export function TaskManagementView({ title, subtitle, taskCategory }: TaskManagementViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const { can } = usePermission();
  const role = useAppSelector((state) => state.auth.user?.role);
  const isProjectList = taskCategory === 'project';
  // Temporary: hide create on /tasks/project for Admin (PM still creates).
  const canCreate = can('CREATE_TASK') && !(isProjectList && role === ROLES.ADMIN);

  return (
    <div className={styles.page}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          canCreate ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              className={styles.createButton}
              onClick={() => setCreateOpen(true)}
            >
              {isProjectList ? 'Tạo task' : 'Create task'}
            </Button>
          ) : undefined
        }
      />

      <MyTasksList taskCategory={taskCategory} cardClassName={styles.listCard} />

      {canCreate && isProjectList ? (
        <CreateTaskDrawer open={createOpen} onClose={() => setCreateOpen(false)} />
      ) : null}

      {canCreate && !isProjectList ? (
        <CreateTaskModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          taskCategory={taskCategory}
        />
      ) : null}
    </div>
  );
}
