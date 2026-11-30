import { Alert, Tag, Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { getDepartmentLabel } from '@/features/departments/hooks/useDepartmentOptions';
import { usePermission } from '@/shared/hooks/usePermission';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { ClassificationLevelBadge } from '../ClassificationLevelBadge/ClassificationLevelBadge';
import { TaskConfirmationBadge } from '../TaskConfirmationBadge/TaskConfirmationBadge';
import { TaskDetailActions } from '../TaskDetailActions/TaskDetailActions';
import { TaskStaffNameCell } from '../TaskStaffNameCell/TaskStaffNameCell';
import { resolveAssigneePlainLabel, resolveAssignedByDisplay } from '../../utils/assigneeDisplay';
import {
  TASK_CATEGORY_DEPARTMENT_LABELS,
  TASK_DETAIL_URGENCY_LABELS,
  formatTaskDetailDeadline,
  formatTaskDetailQuantity,
  formatTaskDetailStartDate,
  formatTaskDisplayId,
  getTaskDeadline,
  getTaskStartDate,
} from '../../utils/taskDetail';
import {
  inferParentTaskCodeFromSplit,
  isCreativeDeptTask,
  isSplitChildTask,
  isSplitParentTask,
  SPLIT_CHILD_BADGE_LABEL,
  SPLIT_PARENT_BADGE_LABEL,
} from '../../utils/creativePipeline';
import { canViewCreativeDeadline } from '../../utils/creativeVisibility';
import {
  EVALUATED_BADGE_LABEL,
  EVALUATION_QUANTITY_TOOLTIP,
  formatEvaluationAcceptedLabel,
  formatEvaluationBadgeLabel,
  formatEvaluationQuantitySummary,
  formatFinishedQuantitySummary,
  hasCmEvaluation,
  WHOLE_TASK_QUANTITY_TOOLTIP,
} from '../../utils/evaluationRemainder';
import {
  formatHasRevisionChildrenLabel,
  formatRevisionLabel,
  hasActiveRevisionChildren,
  hasRevisionChildren,
  inferParentTaskCodeFromRevision,
  isRevisionTask,
  PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION,
} from '../../utils/taskRevision';
import type { ClassificationLevel, MyTask } from '../../schemas/task.schema';
import styles from './TaskDetailSummaryCard.module.scss';

interface TaskDetailSummaryCardProps {
  task: MyTask;
  onOpenRevisionTab?: () => void;
}

function formatTaskDepartment(task: MyTask): string {
  if (task.department) {
    return getDepartmentLabel(task.department);
  }
  return TASK_CATEGORY_DEPARTMENT_LABELS[task.taskCategory];
}

export function TaskDetailSummaryCard({ task, onOpenRevisionTab }: TaskDetailSummaryCardProps) {
  const { role } = usePermission();
  const assignedByDisplay = resolveAssignedByDisplay(task, role);
  /** Show Creative DL whenever set; otherwise keep empty hint for Creative viewers. */
  const showCreativeDeadline =
    Boolean(task.creativeDeadline?.trim()) ||
    (isCreativeDeptTask(task) && canViewCreativeDeadline(role ?? ROLES.EMPLOYEE, task.department));
  const revision = isRevisionTask(task);
  const splitChild = isSplitChildTask(task);
  const splitParent = isSplitParentTask(task);
  const parentHasRevisions = hasRevisionChildren(task);
  const parentHasActiveRevision = hasActiveRevisionChildren(task);
  const evaluationQuantitySummary = formatEvaluationQuantitySummary(task);
  const finishedQuantitySummary = formatFinishedQuantitySummary(task);
  const quantitySummary = evaluationQuantitySummary ?? finishedQuantitySummary;
  const quantityTooltip = evaluationQuantitySummary
    ? EVALUATION_QUANTITY_TOOLTIP
    : finishedQuantitySummary
      ? WHOLE_TASK_QUANTITY_TOOLTIP
      : undefined;
  const parentCode = revision
    ? inferParentTaskCodeFromRevision(task.taskCode)
    : splitChild
      ? inferParentTaskCodeFromSplit(task.taskCode)
      : null;
  const displayName = formatTaskDisplayId(task);
  const hasRevisionLabel = formatHasRevisionChildrenLabel(task.revisionChildCount ?? 0, {
    activeCount: task.activeRevisionChildCount ?? 0,
  });
  const evaluated = hasCmEvaluation(task);
  const evaluationAcceptedLabel = formatEvaluationAcceptedLabel(task);
  const remainderId = task.evaluationRemainderTaskId;
  const remainderCode = task.evaluationRemainderTaskCode;
  const remainderQty =
    task.evaluationRemainderQuantity != null ? Math.round(task.evaluationRemainderQuantity) : null;
  const urgencyLabel =
    task.urgency && task.urgency !== 'auto'
      ? (TASK_DETAIL_URGENCY_LABELS[task.urgency] ?? null)
      : null;
  const subtitle = [task.taskCode, task.projectName, task.taskName].filter(Boolean).join(' · ');
  const quantityDisplay = formatTaskDetailQuantity(task, quantitySummary);

  return (
    <section>
      <div className={styles.hero}>
        <div className={styles.header}>
          <h1 className={styles.taskTitle}>{displayName}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {parentHasActiveRevision ? (
            <Alert
              type="warning"
              showIcon
              className={styles.activeRevisionAlert}
              message="Đang có revision chưa hoàn tất"
              description={
                <span>
                  {PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION}{' '}
                  {onOpenRevisionTab ? (
                    <button
                      type="button"
                      className={styles.alertAction}
                      onClick={onOpenRevisionTab}
                    >
                      Mở tab Revision
                    </button>
                  ) : null}
                </span>
              }
            />
          ) : null}
          {revision && task.parentTaskId ? (
            <p className={styles.parentLink}>
              Revision của{' '}
              <Link to={buildMyTaskDetailPath(task.parentTaskId, { from: task.id })}>
                {parentCode ?? 'task gốc'}
              </Link>
            </p>
          ) : null}
          {splitChild && task.parentTaskId ? (
            <p className={styles.parentLink}>
              Task cha:{' '}
              <Link to={buildMyTaskDetailPath(task.parentTaskId, { from: task.id })}>
                {parentCode ?? 'task gốc'}
              </Link>
            </p>
          ) : null}
          {remainderId && remainderCode ? (
            <p className={styles.parentLink}>
              Đã tách phần còn lại →{' '}
              <Link to={buildMyTaskDetailPath(remainderId)}>
                {remainderCode}
                {remainderQty != null ? ` (SL ${remainderQty})` : ''}
              </Link>
            </p>
          ) : null}
        </div>

        <TaskDetailActions task={task} onOpenRevisionTab={onOpenRevisionTab} />
      </div>

      <div className={styles.badges}>
        {revision ? <Tag color="purple">{formatRevisionLabel(task)}</Tag> : null}
        {splitParent ? <Tag color="blue">{SPLIT_PARENT_BADGE_LABEL}</Tag> : null}
        {splitChild ? <Tag color="blue">{SPLIT_CHILD_BADGE_LABEL}</Tag> : null}
        <TaskConfirmationBadge
          status={task.staffConfirmation}
          completionPercent={task.completionPercent}
          pmEvaluation={task.pmEvaluation}
        />
        {urgencyLabel && task.urgency && task.urgency !== 'gray' ? (
          <Tag
            color={
              task.urgency === 'red'
                ? 'red'
                : task.urgency === 'orange'
                  ? 'orange'
                  : task.urgency === 'yellow'
                    ? 'gold'
                    : task.urgency === 'green'
                      ? 'green'
                      : 'default'
            }
          >
            {urgencyLabel}
          </Tag>
        ) : null}
        <ClassificationLevelBadge
          level={task.level as ClassificationLevel}
          className={styles.levelMuted}
        />
        {evaluated ? (
          <Tag color="green">
            {evaluationAcceptedLabel
              ? `${EVALUATED_BADGE_LABEL} · ${evaluationAcceptedLabel}`
              : formatEvaluationBadgeLabel(task)}
          </Tag>
        ) : null}
        {parentHasRevisions ? (
          <Tooltip
            title={
              parentHasActiveRevision ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION : 'Mở tab Revision'
            }
          >
            <Tag
              color={parentHasActiveRevision ? 'gold' : 'cyan'}
              className={onOpenRevisionTab ? styles.clickableTag : undefined}
              role={onOpenRevisionTab ? 'button' : undefined}
              tabIndex={onOpenRevisionTab ? 0 : undefined}
              onClick={onOpenRevisionTab}
              onKeyDown={(event) => {
                if (!onOpenRevisionTab) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpenRevisionTab();
                }
              }}
            >
              {hasRevisionLabel}
            </Tag>
          </Tooltip>
        ) : null}
      </div>

      <div className={styles.cards}>
        <article className={styles.infoCard}>
          <p className={styles.cardTitle}>Phân loại</p>
          <div className={styles.cardRows}>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Dự án</p>
              <p className={styles.metaValue}>{task.projectName}</p>
            </div>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Phòng ban</p>
              <p className={styles.metaValue}>{formatTaskDepartment(task)}</p>
            </div>
            <div className={styles.metaItem}>
              {quantityTooltip ? (
                <Tooltip title={quantityTooltip}>
                  <p className={`${styles.metaLabel} ${styles.quantityHint}`}>Số lượng</p>
                </Tooltip>
              ) : (
                <p className={styles.metaLabel}>Số lượng</p>
              )}
              <p className={styles.metaValue}>{quantityDisplay}</p>
            </div>
          </div>
        </article>

        <article className={styles.infoCard}>
          <p className={styles.cardTitle}>Nhân sự</p>
          <div className={styles.cardRows}>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Người nhận</p>
              <p className={styles.metaValue}>
                <TaskStaffNameCell
                  staff={task.staff}
                  showAvatarForFirst
                  plainLabel={resolveAssigneePlainLabel(role, task)}
                />
              </p>
            </div>
            {assignedByDisplay ? (
              <div className={styles.metaItem}>
                <p className={styles.metaLabel}>Người giao</p>
                <p className={styles.metaValue}>
                  <UserNameLink
                    name={assignedByDisplay.name}
                    userId={assignedByDisplay.userId}
                    showAvatar
                  />
                  {assignedByDisplay.roleLabel ? (
                    <span> ({assignedByDisplay.roleLabel})</span>
                  ) : null}
                </p>
              </div>
            ) : null}
            {task.creativeManager ? (
              <div className={styles.metaItem}>
                <p className={styles.metaLabel}>CM</p>
                <p className={styles.metaValue}>
                  <UserNameLink
                    name={task.creativeManager.name}
                    userId={task.creativeManager.userId}
                    showAvatar
                  />
                </p>
              </div>
            ) : null}
          </div>
        </article>

        <article className={styles.infoCard}>
          <p className={styles.cardTitle}>Thời gian</p>
          <div className={styles.cardRows}>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Bắt đầu</p>
              <p className={styles.metaValue}>
                {formatTaskDetailStartDate(getTaskStartDate(task))}
              </p>
            </div>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>
                {showCreativeDeadline ? 'Deadline PM' : 'Deadline'}
              </p>
              <p className={`${styles.metaValue} ${styles.deadline}`}>
                {formatTaskDetailDeadline(getTaskDeadline(task))}
              </p>
            </div>
            {showCreativeDeadline ? (
              <div className={styles.metaItem}>
                <p className={styles.metaLabel}>Deadline Creative</p>
                <p
                  className={
                    task.creativeDeadline
                      ? `${styles.metaValue} ${styles.deadline}`
                      : `${styles.metaValue} ${styles.metaEmpty}`
                  }
                >
                  {task.creativeDeadline
                    ? formatTaskDetailDeadline(task.creativeDeadline)
                    : 'Chưa có'}
                </p>
              </div>
            ) : null}
          </div>
        </article>
      </div>
    </section>
  );
}
