import { Alert, Spin, Tag } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath, DATE_FORMAT } from '@/config/constants';
import { usePermission } from '@/shared/hooks/usePermission';
import { TaskConfirmationBadge } from '../TaskConfirmationBadge/TaskConfirmationBadge';
import { useTaskRevisions } from '../../hooks/useTaskRevisions';
import type { MyTask } from '../../schemas/task.schema';
import { formatTaskDateTime } from '../../utils/taskDates';
import { formatTaskStaffNames } from '../../utils/staff';
import { canEvaluateTaskLayer } from '../../utils/taskEvaluation';
import {
  ACTIVE_REVISION_CONFIRMATIONS,
  formatRevisionLabel,
  inferParentTaskCodeFromRevision,
  isRevisionTask,
} from '../../utils/taskRevision';
import styles from './TaskRevisionHistoryTab.module.scss';

dayjs.extend(utc);

interface TaskRevisionHistoryTabProps {
  task: MyTask;
}

export function TaskRevisionHistoryTab({ task }: TaskRevisionHistoryTabProps) {
  const { can, role } = usePermission();
  const canRequest = can('EVALUATE_TASK') && canEvaluateTaskLayer(role, task);
  const isRevision = isRevisionTask(task);
  const revisionsQuery = useTaskRevisions(task.id, { enabled: !isRevision });
  const revisionItems = revisionsQuery.data?.items ?? [];

  if (isRevision) {
    const parentCode = inferParentTaskCodeFromRevision(task.taskCode);
    const parentLink = task.parentTaskId ? (
      <Link to={buildMyTaskDetailPath(task.parentTaskId, { from: task.id })}>
        {parentCode ?? 'parent task'}
      </Link>
    ) : null;
    return (
      <div className={styles.root}>
        <Alert
          type="info"
          showIcon
          message={`${formatRevisionLabel(task)} · ${task.taskCode}`}
          description={
            canRequest ? (
              parentLink ? (
                <span>
                  This is a revision of {parentLink}. Full history lives on the parent task.
                </span>
              ) : (
                'This is a revision subtask. Full history lives on the parent task.'
              )
            ) : parentLink ? (
              <span>
                This is a redo of {parentLink}. Confirm, work, and mark complete on this task. The
                revision list stays on the parent task.
              </span>
            ) : (
              'This is a redo task. Confirm, work, and mark complete here. The revision list stays on the parent task.'
            )
          }
        />
        {task.revisionReason ? (
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Revision reason</h3>
            <p className={styles.reason}>{task.revisionReason}</p>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h3 className={styles.sectionTitle}>Revision list</h3>
        <p className={styles.hint}>
          {canRequest
            ? 'Each request creates a separate redo task: same assignee, with its own deadline and workload. Update status / quantity / evaluation on the revision child.'
            : 'When a manager requests a redo, the system creates a separate revision task. The assignee stays the same. Deadline and workload are tracked for that redo. Confirm, work, and mark complete on the revision task.'}
        </p>
      </header>

      {revisionsQuery.isLoading ? (
        <div className={styles.loading}>
          <Spin size="small" />
        </div>
      ) : revisionsQuery.isError ? (
        <Alert type="error" showIcon message="Could not load revisions." />
      ) : revisionItems.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No revisions yet</p>
          <p className={styles.emptyBody}>
            {canRequest ? (
              <>
                Use <strong>Request revision</strong> to create the first redo.
              </>
            ) : (
              'When a manager requests a redo, the revision task appears here for you to confirm and complete.'
            )}
          </p>
        </div>
      ) : (
        <ul className={styles.list}>
          {revisionItems.map((item, index) => {
            const isActive = ACTIVE_REVISION_CONFIRMATIONS.has(item.staffConfirmation);
            const detailPath = buildMyTaskDetailPath(item.id);
            return (
              <li key={item.id} className={styles.item}>
                <div className={styles.itemHeader}>
                  <div className={styles.itemHeading}>
                    <Link to={detailPath} className={styles.itemTitle}>
                      {formatRevisionLabel(item)}
                      <span className={styles.itemCode}>{item.taskCode}</span>
                    </Link>
                    <div className={styles.itemTags}>
                      {index === 0 ? (
                        <Tag className={styles.latestTag} color="blue">
                          Latest
                        </Tag>
                      ) : null}
                      <TaskConfirmationBadge
                        status={item.staffConfirmation}
                        completionPercent={item.completionPercent}
                        pmEvaluation={item.pmEvaluation}
                      />
                    </div>
                  </div>
                  <Link to={detailPath} className={styles.openLink}>
                    {isActive ? 'Update' : 'View'}
                    <ArrowRightOutlined className={styles.openLinkIcon} />
                  </Link>
                </div>

                <dl className={styles.metaGrid}>
                  <div className={styles.metaItem}>
                    <dt>Assignee</dt>
                    <dd>{formatTaskStaffNames(item.staff, '—')}</dd>
                  </div>
                  <div className={styles.metaItem}>
                    <dt>Quantity</dt>
                    <dd>{item.quantity}</dd>
                  </div>
                  <div className={styles.metaItem}>
                    <dt>Deadline</dt>
                    <dd>
                      {formatTaskDateTime(item.creativeDeadline ?? item.deadline ?? item.date)}
                    </dd>
                  </div>
                  <div className={styles.metaItem}>
                    <dt>Capacity date</dt>
                    <dd>{dayjs.utc(item.date).format(DATE_FORMAT)}</dd>
                  </div>
                </dl>

                {item.revisionReason ? (
                  <p className={styles.reason}>
                    <span className={styles.reasonLabel}>Reason</span>
                    {item.revisionReason}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
