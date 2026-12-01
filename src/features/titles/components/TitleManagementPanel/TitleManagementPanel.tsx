import { useState } from 'react';
import { Button, Tabs } from 'antd';
import { AppstoreOutlined, PlusOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { ROUTES } from '@/config/constants';
import { usePermission } from '@/shared/hooks/usePermission';
import { DepartmentList } from '@/features/departments/components/DepartmentList/DepartmentList';
import { CreateTaskScoreModal } from '@/features/task-scores/components/CreateTaskScoreModal/CreateTaskScoreModal';
import { EditTaskScoreModal } from '@/features/task-scores/components/EditTaskScoreModal/EditTaskScoreModal';
import { ManageTaskScoreGroupsModal } from '@/features/task-scores/components/ManageTaskScoreGroupsModal/ManageTaskScoreGroupsModal';
import { TaskScoreList } from '@/features/task-scores/components/TaskScoreList/TaskScoreList';
import type { TaskScore } from '@/features/task-scores/schemas/taskScore.schema';
import { CreateJobGroupModal } from '../CreateJobGroupModal/CreateJobGroupModal';
import { CreateJobLevelModal } from '../CreateJobLevelModal/CreateJobLevelModal';
import { CreateJobTitleModal } from '../CreateJobTitleModal/CreateJobTitleModal';
import { JobGroupList } from '../JobGroupList/JobGroupList';
import { JobLevelList } from '../JobLevelList/JobLevelList';
import { JobTitleList } from '../JobTitleList/JobTitleList';
import styles from './TitleManagementPanel.module.scss';

type CatalogTab = 'titles' | 'levels' | 'groups' | 'departments' | 'task-scores';

export function TitleManagementPanel() {
  const { can } = usePermission();
  const canManageDepartments = can('MANAGE_DEPARTMENTS');
  const canManageTaskScores = can('MANAGE_TASK_SCORES');

  const [activeKey, setActiveKey] = useState<CatalogTab>('titles');
  const resolvedActiveKey =
    (activeKey === 'departments' && !canManageDepartments) ||
    (activeKey === 'task-scores' && !canManageTaskScores)
      ? 'titles'
      : activeKey;
  const [createTitleOpen, setCreateTitleOpen] = useState(false);
  const [createLevelOpen, setCreateLevelOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [createDepartmentOpen, setCreateDepartmentOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [editTaskOpen, setEditTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskScore | null>(null);

  const primaryCreate =
    resolvedActiveKey === 'titles'
      ? { label: 'Add job title', onClick: () => setCreateTitleOpen(true) }
      : resolvedActiveKey === 'levels'
        ? { label: 'Add job level', onClick: () => setCreateLevelOpen(true) }
        : resolvedActiveKey === 'groups'
          ? { label: 'Add job title group', onClick: () => setCreateGroupOpen(true) }
          : resolvedActiveKey === 'departments' && canManageDepartments
            ? { label: 'Add department', onClick: () => setCreateDepartmentOpen(true) }
            : resolvedActiveKey === 'task-scores' && canManageTaskScores
              ? { label: 'Add task type', onClick: () => setCreateTaskOpen(true) }
              : null;

  const headerActions = (
    <>
      {resolvedActiveKey === 'task-scores' && canManageTaskScores ? (
        <Button
          icon={<AppstoreOutlined />}
          className={styles.secondaryButton}
          onClick={() => setGroupsOpen(true)}
        >
          Manage groups
        </Button>
      ) : null}
      {primaryCreate ? (
        <Button
          type="primary"
          icon={<PlusOutlined />}
          className={styles.createButton}
          onClick={primaryCreate.onClick}
        >
          {primaryCreate.label}
        </Button>
      ) : null}
    </>
  );

  const tabItems = [
    {
      key: 'titles',
      label: 'Job titles',
      children: <JobTitleList catalogLayout />,
    },
    {
      key: 'levels',
      label: 'Job levels',
      children: <JobLevelList catalogLayout />,
    },
    {
      key: 'groups',
      label: 'Job title groups',
      children: <JobGroupList catalogLayout />,
    },
    ...(canManageDepartments
      ? [
          {
            key: 'departments',
            label: 'Departments',
            children: (
              <DepartmentList
                catalogLayout
                createOpen={createDepartmentOpen}
                onCreateOpenChange={setCreateDepartmentOpen}
              />
            ),
          },
        ]
      : []),
    ...(canManageTaskScores
      ? [
          {
            key: 'task-scores',
            label: 'Task types & scores',
            children: (
              <TaskScoreList
                catalogLayout
                onEdit={(task) => {
                  setEditingTask(task);
                  setEditTaskOpen(true);
                }}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title="Catalog"
        subtitle="Shared lists used when creating projects, tasks, and employee profiles."
        breadcrumb={[{ label: 'Settings', path: ROUTES.SETTINGS_GENERAL }, { label: 'Catalog' }]}
        actions={headerActions}
      />

      <Tabs
        activeKey={resolvedActiveKey}
        onChange={(key) => setActiveKey(key as CatalogTab)}
        className={styles.tabs}
        destroyOnHidden
        items={tabItems}
      />

      <CreateJobTitleModal open={createTitleOpen} onClose={() => setCreateTitleOpen(false)} />
      <CreateJobLevelModal open={createLevelOpen} onClose={() => setCreateLevelOpen(false)} />
      <CreateJobGroupModal open={createGroupOpen} onClose={() => setCreateGroupOpen(false)} />
      {canManageTaskScores ? (
        <>
          <CreateTaskScoreModal open={createTaskOpen} onClose={() => setCreateTaskOpen(false)} />
          <ManageTaskScoreGroupsModal open={groupsOpen} onClose={() => setGroupsOpen(false)} />
          <EditTaskScoreModal
            open={editTaskOpen}
            task={editingTask}
            onClose={() => {
              setEditTaskOpen(false);
              setEditingTask(null);
            }}
          />
        </>
      ) : null}
    </div>
  );
}
