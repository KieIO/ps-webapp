import { Alert, Spin, Table, Tag } from 'antd';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { usePermission } from '@/shared/hooks/usePermission';
import { useCreativeSplitChildren } from '../../hooks/useCreativeSplitChildren';
import type { MyTask } from '../../schemas/task.schema';
import { isSplitParentTask } from '../../utils/creativePipeline';
import { canViewCreativeDeadline } from '../../utils/creativeVisibility';
import { formatSplitChildQuantityLabel } from '../../utils/evaluationRemainder';
import { formatTaskDetailDeadline } from '../../utils/taskDetail';
import { TaskConfirmationBadge } from '../TaskConfirmationBadge/TaskConfirmationBadge';
import { TaskStaffNameCell } from '../TaskStaffNameCell/TaskStaffNameCell';
import styles from './TaskDetailSplitChildren.module.scss';

interface TaskDetailSplitChildrenProps {
  task: MyTask;
}

export function TaskDetailSplitChildren({ task }: TaskDetailSplitChildrenProps) {
  const { role } = usePermission();
  const showCreativeDeadline = canViewCreativeDeadline(role ?? ROLES.EMPLOYEE, task.department);
  const isSplitParent = isSplitParentTask(task);
  const {
    data: children = [],
    isLoading,
    isError,
  } = useCreativeSplitChildren(task.id, {
    enabled: isSplitParent,
  });

  if (!isSplitParent) return null;

  const childQtySum = children.reduce((sum, child) => sum + (child.quantity ?? 0), 0);
  const splitBadgeLabel =
    children.length > 0
      ? `${children.length} part${children.length === 1 ? '' : 's'} · ${childQtySum}/${task.quantity}`
      : `${children.length} parts`;

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <p className={styles.title}>Subtasks</p>
        <Tag className={styles.splitBadge}>{splitBadgeLabel}</Tag>
      </div>

      {isLoading ? (
        <div className={styles.loading}>
          <Spin size="small" /> Loading subtasks…
        </div>
      ) : null}

      {isError ? <Alert type="warning" showIcon message="Could not load subtasks." /> : null}

      {!isLoading && !isError && children.length === 0 ? (
        <div className={styles.empty}>No subtasks yet</div>
      ) : null}

      {!isLoading && !isError && children.length > 0 ? (
        <Table
          size="small"
          pagination={false}
          rowKey="id"
          dataSource={children}
          className={styles.table}
          columns={[
            {
              title: 'Code',
              dataIndex: 'taskCode',
              key: 'taskCode',
              render: (code: string, row: MyTask) => (
                <Link to={buildMyTaskDetailPath(row.id)} className={styles.codeLink}>
                  {code}
                </Link>
              ),
            },
            {
              title: 'Name',
              dataIndex: 'taskName',
              key: 'taskName',
              ellipsis: true,
            },
            {
              title: 'SL',
              key: 'quantity',
              width: 88,
              align: 'right',
              render: (_: unknown, row: MyTask) => formatSplitChildQuantityLabel(row),
            },
            {
              title: 'Staff',
              key: 'staff',
              ellipsis: true,
              render: (_: unknown, row: MyTask) => (
                <TaskStaffNameCell staff={row.staff} showAvatarForFirst />
              ),
            },
            ...(showCreativeDeadline
              ? [
                  {
                    title: 'Creative deadline',
                    key: 'creativeDeadline',
                    width: 140,
                    render: (_: unknown, row: MyTask) =>
                      row.creativeDeadline ? (
                        formatTaskDetailDeadline(row.creativeDeadline)
                      ) : (
                        <span className={styles.emptyMuted}>Not set</span>
                      ),
                  },
                ]
              : []),
            {
              title: 'Status',
              key: 'status',
              width: 140,
              render: (_: unknown, row: MyTask) => (
                <TaskConfirmationBadge
                  status={row.staffConfirmation}
                  completionPercent={row.completionPercent}
                  pmEvaluation={row.pmEvaluation}
                />
              ),
            },
          ]}
        />
      ) : null}
    </section>
  );
}
