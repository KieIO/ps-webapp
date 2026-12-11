import { Button, Space, Table, Tag, Tooltip } from 'antd';
import { EditOutlined, EyeOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { buildMyTaskDetailPath, DATETIME_SHORT_FORMAT } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { ClassificationLevelBadge } from '@/features/tasks/components/ClassificationLevelBadge/ClassificationLevelBadge';
import { CreativeEditDrawer } from '@/features/tasks/components/creativePipeline/CreativeEditDrawer';
import { EditHeadTaskModal } from '@/features/tasks/components/EditHeadTaskModal/EditHeadTaskModal';
import { EditTaskModal } from '@/features/tasks/components/EditTaskModal/EditTaskModal';
import { TaskConfirmationBadge } from '@/features/tasks/components/TaskConfirmationBadge/TaskConfirmationBadge';
import { TaskStaffNameCell } from '@/features/tasks/components/TaskStaffNameCell/TaskStaffNameCell';
import {
  canOpenCreativePipelineEdit,
  inferParentTaskCodeFromSplit,
  isSplitChildTask,
  isSplitParentTask,
  shouldUseCreativePipelineEditDrawer,
  SPLIT_CHILD_BADGE_HINT,
  SPLIT_CHILD_BADGE_LABEL,
  SPLIT_PARENT_BADGE_HINT,
  SPLIT_PARENT_BADGE_LABEL,
} from '@/features/tasks/utils/creativePipeline';
import { formatCompletionPercentDisplay } from '@/features/tasks/utils/evaluationCompletion';
import { formatTaskCodeShort, getTaskDeadline } from '@/features/tasks/utils/taskDetail';
import { isMyTaskDateAtRisk } from '@/features/tasks/utils/taskDeadline';
import { resolveAssigneePlainLabel } from '@/features/tasks/utils/assigneeDisplay';
import { canEvaluateTaskLayer } from '@/features/tasks/utils/taskEvaluation';
import {
  areParentActionsLockedByActiveRevision,
  formatRevisionLabel,
  isRevisionTask,
  PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION,
} from '@/features/tasks/utils/taskRevision';
import { canEditTaskMeta, canOpenTaskMetaEdit } from '@/features/tasks/utils/taskStatusLock';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { PAGE_SIZE_STORAGE_KEYS, usePersistedPageSize } from '@/shared/hooks/usePersistedPageSize';
import { usePermission } from '@/shared/hooks/usePermission';
import { DateWithRiskIndicator } from '@/shared/ui/DateWithRiskIndicator/DateWithRiskIndicator';
import { PROJECT_TASKS_PAGE_SIZE, PROJECT_TASKS_PAGE_SIZE_OPTIONS } from '../../constants';
import { getMyTaskColumnSorter } from '@/features/tasks/utils/myTaskColumns';
import type { ClassificationLevel, MyTask } from '@/features/tasks/schemas/task.schema';
import styles from './ProjectDetailTaskTable.module.scss';

const COMPLETION_EMPTY_HINT = 'PM has not entered completion % for this task.';

/** Parent rows first, then their split children (Figma nest order). */
function orderTasksForDetailTable(tasks: MyTask[]): MyTask[] {
  const childrenByParent = new Map<string, MyTask[]>();
  const roots: MyTask[] = [];

  for (const task of tasks) {
    if (isSplitChildTask(task) && task.parentTaskId) {
      const list = childrenByParent.get(task.parentTaskId) ?? [];
      list.push(task);
      childrenByParent.set(task.parentTaskId, list);
    } else {
      roots.push(task);
    }
  }

  const ordered: MyTask[] = [];
  const seen = new Set<string>();

  for (const root of roots) {
    ordered.push(root);
    seen.add(root.id);
    for (const child of childrenByParent.get(root.id) ?? []) {
      ordered.push(child);
      seen.add(child.id);
    }
  }

  for (const task of tasks) {
    if (!seen.has(task.id)) ordered.push(task);
  }

  return ordered;
}

function TaskCell({ record }: { record: MyTask }) {
  const name = record.taskName?.trim() || '—';
  const isRevision = isRevisionTask(record);
  const splitParent = isSplitParentTask(record);
  const splitChild = isSplitChildTask(record);
  const splitChildParentCode = splitChild ? inferParentTaskCodeFromSplit(record.taskCode) : null;
  const code = formatTaskCodeShort(record.taskCode);

  return (
    <div className={styles.taskCell}>
      <div className={styles.taskNameRow}>
        {splitChild ? <span className={styles.nestMark}>↳</span> : null}
        <Link
          to={buildMyTaskDetailPath(record.id)}
          state={{ from: record.taskCategory }}
          className={styles.taskNameLink}
        >
          <Tooltip title={name}>
            <span className={styles.truncate}>{name}</span>
          </Tooltip>
        </Link>
      </div>
      {code ? <span className={styles.taskCode}>{code}</span> : null}
      <span className={styles.taskNameBadges}>
        {record.overtimeRequestId ? (
          <Tag color="orange" className={styles.shapeBadge}>
            OT
          </Tag>
        ) : null}
        {isRevision ? (
          <Tooltip title={`This is a revision subtask · ${record.taskCode}`}>
            <Tag color="purple" className={styles.shapeBadge}>
              {formatRevisionLabel(record)}
            </Tag>
          </Tooltip>
        ) : null}
        {splitParent ? (
          <Tooltip title={SPLIT_PARENT_BADGE_HINT}>
            <Tag color="blue" className={styles.shapeBadge}>
              {SPLIT_PARENT_BADGE_LABEL}
            </Tag>
          </Tooltip>
        ) : null}
        {splitChild ? (
          <Tooltip
            title={
              splitChildParentCode
                ? `${SPLIT_CHILD_BADGE_HINT} · Parent: ${splitChildParentCode}`
                : SPLIT_CHILD_BADGE_HINT
            }
          >
            <Tag color="cyan" className={styles.shapeBadge}>
              {SPLIT_CHILD_BADGE_LABEL}
            </Tag>
          </Tooltip>
        ) : null}
      </span>
    </div>
  );
}

interface ProjectDetailTaskTableProps {
  tasks: MyTask[];
  loading: boolean;
  total: number;
}

export function ProjectDetailTaskTable({ tasks, loading, total }: ProjectDetailTaskTableProps) {
  const currentUser = useAppSelector((state) => state.auth.user);
  const { can, role } = usePermission();
  const userId = currentUser?.id;
  const canEvaluate = can('EVALUATE_TASK');
  const [editingTask, setEditingTask] = useState<MyTask | null>(null);
  const [pageSize, setPageSize] = usePersistedPageSize(
    PAGE_SIZE_STORAGE_KEYS.projectTasks,
    PROJECT_TASKS_PAGE_SIZE_OPTIONS,
    PROJECT_TASKS_PAGE_SIZE,
  );

  const editingUsesCreativeDrawer = Boolean(
    editingTask && shouldUseCreativePipelineEditDrawer(editingTask, role, userId),
  );

  const orderedTasks = useMemo(() => orderTasksForDetailTable(tasks), [tasks]);

  const columns: ColumnsType<MyTask> = useMemo(() => {
    const canShowEdit = (task: MyTask) =>
      canOpenTaskMetaEdit(task, role, userId) || canOpenCreativePipelineEdit(task, role, userId);

    return [
      {
        title: 'Task',
        key: 'task',
        width: 240,
        ellipsis: true,
        sorter: getMyTaskColumnSorter('taskName'),
        render: (_: unknown, record) => <TaskCell record={record} />,
      },
      {
        title: 'Level',
        dataIndex: 'level',
        key: 'level',
        width: 88,
        align: 'center',
        sorter: getMyTaskColumnSorter('level'),
        render: (level: ClassificationLevel) => <ClassificationLevelBadge level={level} />,
      },
      {
        title: 'Assignees',
        key: 'staff',
        width: 180,
        sorter: getMyTaskColumnSorter('staffName'),
        render: (_, record) => (
          <TaskStaffNameCell
            staff={record.staff}
            showAvatarForFirst
            plainLabel={resolveAssigneePlainLabel(role, record)}
          />
        ),
      },
      {
        title: 'Deadline',
        key: 'deadline',
        width: 130,
        sorter: getMyTaskColumnSorter('date'),
        render: (_: unknown, record) => (
          <DateWithRiskIndicator
            date={getTaskDeadline(record)}
            atRisk={isMyTaskDateAtRisk(record, 'date')}
            format={DATETIME_SHORT_FORMAT}
          />
        ),
      },
      {
        title: 'SL',
        dataIndex: 'quantity',
        key: 'quantity',
        width: 64,
        align: 'right',
        sorter: getMyTaskColumnSorter('quantity'),
      },
      {
        title: 'Progress',
        dataIndex: 'completionPercent',
        key: 'completionPercent',
        width: 88,
        align: 'right',
        sorter: getMyTaskColumnSorter('completion'),
        render: (value?: number | null) =>
          value != null ? (
            formatCompletionPercentDisplay(value)
          ) : (
            <Tooltip title={COMPLETION_EMPTY_HINT} placement="topRight">
              <span className={styles.emptyHint}>—</span>
            </Tooltip>
          ),
      },
      {
        title: 'Status',
        dataIndex: 'staffConfirmation',
        key: 'staffConfirmation',
        width: 140,
        sorter: getMyTaskColumnSorter('confirmation'),
        render: (_status: MyTask['staffConfirmation'], record: MyTask) => (
          <TaskConfirmationBadge
            status={record.staffConfirmation}
            completionPercent={record.completionPercent}
            pmEvaluation={record.pmEvaluation}
            handoffCompletionPercent={record.handoffCompletionPercent}
            handoffEvaluation={record.handoffEvaluation}
            handoffNote={record.handoffNote}
            chCompletionPercent={record.chCompletionPercent}
            chEvaluation={record.chEvaluation}
            chNote={record.chNote}
          />
        ),
      },
      {
        title: '',
        key: 'action',
        width: 72,
        align: 'center',
        fixed: 'right',
        render: (_, record) => {
          const lockedByActiveRevision = areParentActionsLockedByActiveRevision(record);
          const showEdit = canShowEdit(record);
          const editTooltip = lockedByActiveRevision
            ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION
            : canEditTaskMeta(record, role, userId) ||
                canOpenCreativePipelineEdit(record, role, userId)
              ? 'Edit task'
              : 'View / edit task';

          return (
            <Space size={0} className={styles.actions}>
              <Tooltip title="View task details">
                <Link
                  to={buildMyTaskDetailPath(record.id)}
                  state={{ from: record.taskCategory }}
                  aria-label={`View task ${record.taskName}`}
                >
                  <Button type="text" size="small" icon={<EyeOutlined />} />
                </Link>
              </Tooltip>
              {showEdit ? (
                <Tooltip title={editTooltip}>
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    aria-label={`Edit task ${record.taskName}`}
                    disabled={lockedByActiveRevision}
                    onClick={() => {
                      if (!lockedByActiveRevision) setEditingTask(record);
                    }}
                  />
                </Tooltip>
              ) : null}
            </Space>
          );
        },
      },
    ];
  }, [role, userId]);

  return (
    <>
      <TableWrapper
        loading={loading}
        isEmpty={!loading && tasks.length === 0}
        emptyTitle="No tasks yet"
        emptyDescription="Create a task to start work on this project."
      >
        <Table
          rowKey="id"
          className={styles.table}
          columns={columns}
          dataSource={orderedTasks}
          scroll={{ x: 980 }}
          pagination={{
            pageSize,
            total,
            showSizeChanger: { showSearch: false },
            pageSizeOptions: [...PROJECT_TASKS_PAGE_SIZE_OPTIONS],
            showTotal: (count, range) =>
              `Showing ${range[0]}–${range[1]} of ${count} task${count === 1 ? '' : 's'}`,
            onChange: (_page, size) => {
              if (size !== pageSize) setPageSize(size);
            },
          }}
        />
      </TableWrapper>

      {role === ROLES.HEAD ? (
        <EditHeadTaskModal
          open={editingTask !== null}
          task={editingTask}
          onClose={() => setEditingTask(null)}
        />
      ) : null}
      {role !== ROLES.HEAD && editingUsesCreativeDrawer ? (
        <CreativeEditDrawer
          open={editingTask !== null}
          task={editingTask}
          onClose={() => setEditingTask(null)}
        />
      ) : null}
      {role !== ROLES.HEAD && !editingUsesCreativeDrawer ? (
        <EditTaskModal
          open={editingTask !== null}
          task={editingTask}
          role={role ?? ROLES.EMPLOYEE}
          canEvaluate={Boolean(
            canEvaluate && editingTask && canEvaluateTaskLayer(role, editingTask),
          )}
          onClose={() => setEditingTask(null)}
        />
      ) : null}
    </>
  );
}
