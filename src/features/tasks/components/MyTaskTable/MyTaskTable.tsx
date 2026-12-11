import { useMemo } from 'react';
import {
  DeleteOutlined,
  EditOutlined,
  StarOutlined,
  SyncOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { Table, Tag, Tooltip } from 'antd';
import type { MyTaskColumnKey } from '../../constants';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath, DATE_FORMAT } from '@/config/constants';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { PAGE_SIZE_STORAGE_KEYS, usePersistedPageSize } from '@/shared/hooks/usePersistedPageSize';
import { usePermission } from '@/shared/hooks/usePermission';
import { CompletionProgressCell } from '@/shared/ui/CompletionProgressCell/CompletionProgressCell';
import { DateWithRiskIndicator } from '@/shared/ui/DateWithRiskIndicator/DateWithRiskIndicator';
import { ProjectNameLink } from '@/shared/ui/ProjectNameLink/ProjectNameLink';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import {
  RowOverflowMenu,
  type RowOverflowMenuItem,
} from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import { StatusPill } from '@/shared/ui/StatusPill/StatusPill';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { EvaluationLevelBadge } from '@/features/projects/components/EvaluationLevelBadge/EvaluationLevelBadge';
import { ProjectStatusBadge } from '@/features/projects/components/ProjectStatusBadge/ProjectStatusBadge';
import { ProjectUrgencyBadge } from '@/features/projects/components/ProjectUrgencyBadge/ProjectUrgencyBadge';
import type { EvaluationLevel } from '@/features/projects/schemas/project.schema';
import { ClassificationLevelBadge } from '../ClassificationLevelBadge/ClassificationLevelBadge';
import { TaskConfirmationBadge } from '../TaskConfirmationBadge/TaskConfirmationBadge';
import { TaskStaffNameCell } from '../TaskStaffNameCell/TaskStaffNameCell';
import { TaskUrgencyColumnTitle } from '../TaskUrgencyColumnTitle/TaskUrgencyColumnTitle';
import { MY_TASKS_PAGE_SIZE, MY_TASKS_PAGE_SIZE_OPTIONS } from '../../constants';
import { useMyTaskColumns } from '../../hooks/useMyTaskColumns';
import type { ClassificationLevel, MyTask } from '../../schemas/task.schema';
import { resolveAssigneePlainLabel, resolveAssignedByDisplay } from '../../utils/assigneeDisplay';
import {
  inferParentTaskCodeFromSplit,
  isSplitChildTask,
  isSplitParentTask,
  SPLIT_CHILD_BADGE_HINT,
  SPLIT_CHILD_BADGE_LABEL,
  SPLIT_PARENT_BADGE_HINT,
  SPLIT_PARENT_BADGE_LABEL,
} from '../../utils/creativePipeline';
import { formatEvaluationBadgeLabel, hasCmEvaluation } from '../../utils/evaluationRemainder';
import {
  buildMyTaskDataColumns,
  getMyTaskActionsWidth,
  getMyTaskTableScrollWidth,
} from '../../utils/myTaskColumns';
import { getMyTaskCompletionProgressStatus, isMyTaskDateAtRisk } from '../../utils/taskDeadline';
import { getTaskDeadline } from '../../utils/taskDetail';
import type { CmProjectTaskScope } from '../../utils/taskListVisibility';
import {
  canEvaluateCmHandoffPackage,
  canEvaluateTaskLayer,
  EVALUATION_LAYER_BADGE_LABELS,
  EVALUATION_LAYER_TITLES,
  hasChEvaluation,
  hasHandoffEvaluation,
  isCreativePastChToCmHandoff,
  resolveEvaluateUnavailableReason,
} from '../../utils/taskEvaluation';
import {
  areParentActionsLockedByActiveRevision,
  formatHasRevisionChildrenLabel,
  formatRevisionLabel,
  hasActiveRevisionChildren,
  hasRevisionChildren,
  isRevisionTask,
  PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION,
} from '../../utils/taskRevision';
import {
  canChangeTaskStatus,
  isCancelledTask,
  TASK_STATUS_ASSIGNEE_ONLY_MESSAGE,
  TASK_STATUS_LOCKED_MESSAGE,
} from '../../utils/taskStatusLock';
import styles from './MyTaskTable.module.scss';

interface MyTaskTableProps {
  tasks: MyTask[];
  loading: boolean;
  total: number;
  onEdit?: (task: MyTask) => void;
  /** Per-row gate for Edit (Admin/Head/creator + not finished). */
  canEditTask?: (task: MyTask) => boolean;
  onAssign?: (task: MyTask) => void;
  onUpdateStatus?: (task: MyTask) => void;
  onEvaluate?: (task: MyTask) => void;
  onDelete?: (task: MyTask) => void;
  canAssign?: boolean;
  canEvaluate?: boolean;
  deletingTaskId?: string | null;
  /** CM Project Tasks tab. Picks which evaluation badge a whole-assign row shows. */
  evaluationScope?: CmProjectTaskScope;
}

const renderLevel = (level: ClassificationLevel) => <ClassificationLevelBadge level={level} />;

const renderWrapText = (value: string) => {
  if (!value) return <span className={styles.empty}>—</span>;
  return <span className={styles.wrapText}>{value}</span>;
};

const renderText = (value: string) => {
  if (!value) return <span className={styles.empty}>—</span>;
  return (
    <Tooltip title={value}>
      <span className={styles.truncate}>{value}</span>
    </Tooltip>
  );
};

const renderTaskDetailLink = (
  label: string,
  record: MyTask,
  evaluationScope?: CmProjectTaskScope,
) => {
  if (!label) return <span className={styles.empty}>—</span>;

  const isRevision = isRevisionTask(record);
  const splitParent = isSplitParentTask(record);
  const splitChild = isSplitChildTask(record);
  const parentHasRevisions = hasRevisionChildren(record);
  const parentHasActiveRevision = hasActiveRevisionChildren(record);
  const evaluated = hasCmEvaluation(record);
  const handoffPackage = canEvaluateCmHandoffPackage(record);
  const showStaffBadge = evaluated && !(evaluationScope === 'received' && handoffPackage);
  const showHandoffBadge =
    handoffPackage && hasHandoffEvaluation(record) && evaluationScope !== 'staff';
  const showChBadge =
    isCreativePastChToCmHandoff(record) && hasChEvaluation(record) && evaluationScope !== 'staff';
  const remainderHint =
    record.evaluationRemainderTaskCode != null
      ? `Split off ${record.evaluationRemainderTaskCode}${
          record.evaluationRemainderQuantity != null
            ? ` (SL ${Math.round(record.evaluationRemainderQuantity)})`
            : ''
        }`
      : null;
  const splitChildParentCode = splitChild ? inferParentTaskCodeFromSplit(record.taskCode) : null;

  return (
    <span className={styles.taskNameCell}>
      <Link
        to={buildMyTaskDetailPath(record.id)}
        state={{ from: record.taskCategory }}
        className={styles.taskNameLink}
      >
        <Tooltip title={label}>
          <span className={styles.truncate}>{label}</span>
        </Tooltip>
      </Link>
      {record.projectName ? (
        <span className={styles.taskProject} title={record.projectName}>
          {record.projectName}
        </span>
      ) : null}
      <span className={styles.taskNameBadges}>
        {record.overtimeRequestId ? (
          <Tag color="orange" className={styles.otBadge}>
            OT
          </Tag>
        ) : null}
        {isRevision ? (
          <Tooltip title={`This is a revision subtask · ${record.taskCode}`}>
            <Tag color="purple" className={styles.otBadge}>
              {formatRevisionLabel(record)}
            </Tag>
          </Tooltip>
        ) : null}
        {splitParent ? (
          <Tooltip title={SPLIT_PARENT_BADGE_HINT}>
            <Tag color="blue" className={styles.otBadge}>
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
            <Tag color="blue" className={styles.otBadge}>
              {SPLIT_CHILD_BADGE_LABEL}
            </Tag>
          </Tooltip>
        ) : null}
        {showChBadge ? (
          <Tooltip title={EVALUATION_LAYER_TITLES.ch}>
            <Tag color="geekblue" className={styles.otBadge}>
              {EVALUATION_LAYER_BADGE_LABELS.ch}
            </Tag>
          </Tooltip>
        ) : null}
        {showHandoffBadge ? (
          <Tooltip title={EVALUATION_LAYER_TITLES.handoff}>
            <Tag color="gold" className={styles.otBadge}>
              {EVALUATION_LAYER_BADGE_LABELS.handoff}
            </Tag>
          </Tooltip>
        ) : null}
        {showStaffBadge ? (
          <Tooltip title={remainderHint ?? EVALUATION_LAYER_TITLES.staff}>
            <Tag color="green" className={styles.otBadge}>
              {formatEvaluationBadgeLabel(record)}
            </Tag>
          </Tooltip>
        ) : null}
        {parentHasRevisions ? (
          <Tooltip
            title={
              parentHasActiveRevision
                ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION
                : 'Open the task and view the Revision tab'
            }
          >
            <Link
              to={buildMyTaskDetailPath(record.id, { tab: 'revision' })}
              state={{ from: record.taskCategory }}
              className={styles.revisionBadgeLink}
              onClick={(event) => event.stopPropagation()}
            >
              <Tag color={parentHasActiveRevision ? 'gold' : 'cyan'} className={styles.otBadge}>
                {formatHasRevisionChildrenLabel(record.revisionChildCount ?? 0, {
                  activeCount: record.activeRevisionChildCount ?? 0,
                })}
              </Tag>
            </Link>
          </Tooltip>
        ) : null}
      </span>
    </span>
  );
};

const DEADLINE_PRIMARY_FORMAT = 'DD/MM, HH:mm';
const CREATIVE_DEADLINE_FORMAT = 'DD/MM';

const formatCreativeDeadlineSecondary = (iso: string | null | undefined): string => {
  if (!iso || !dayjs.utc(iso).isValid()) return 'Creative —';
  return `Creative ${dayjs.utc(iso).format(CREATIVE_DEADLINE_FORMAT)}`;
};

const renderDate = (value: string, record: MyTask, columnKey: MyTaskColumnKey) => {
  if (columnKey === 'date') {
    const deadline = getTaskDeadline(record);
    // Figma: primary `15/10, 15:30` + `Creative DD/MM` underneath.
    return (
      <div className={styles.deadlineCell}>
        <DateWithRiskIndicator
          date={deadline}
          atRisk={isMyTaskDateAtRisk(record, columnKey)}
          format={DEADLINE_PRIMARY_FORMAT}
        />
        <span className={styles.deadlineSecondary}>
          {formatCreativeDeadlineSecondary(record.creativeDeadline)}
        </span>
      </div>
    );
  }

  return (
    <DateWithRiskIndicator
      date={value}
      atRisk={isMyTaskDateAtRisk(record, columnKey)}
      format={DATE_FORMAT}
    />
  );
};

const renderCompletion = (value: number | undefined, record: MyTask) => {
  if (value == null) {
    return <span className={styles.empty}>Not evaluated</span>;
  }
  const score = record.pmEvaluation?.trim();
  return (
    <div className={styles.resultCell}>
      <CompletionProgressCell
        percent={value}
        status={getMyTaskCompletionProgressStatus(record)}
        tone="neutral"
        detail={score ? `Score ${score}` : undefined}
      />
    </div>
  );
};

const renderStatus = (record: MyTask) => (
  <span className={styles.statusCell}>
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
    {isMyTaskDateAtRisk(record, 'date') ? <StatusPill label="Overdue" variant="overdue" /> : null}
  </span>
);

const renderEvaluationLevel = (level: EvaluationLevel) => <EvaluationLevelBadge level={level} />;

export function MyTaskTable({
  tasks,
  loading,
  total,
  onEdit,
  canEditTask: canEditTaskRow,
  onAssign,
  onUpdateStatus,
  onEvaluate,
  onDelete,
  canAssign = false,
  canEvaluate = false,
  deletingTaskId = null,
  evaluationScope,
}: MyTaskTableProps) {
  const { columnDefs } = useMyTaskColumns();
  const { role } = usePermission();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const [pageSize, setPageSize] = usePersistedPageSize(
    PAGE_SIZE_STORAGE_KEYS.tasks,
    MY_TASKS_PAGE_SIZE_OPTIONS,
    MY_TASKS_PAGE_SIZE,
  );
  const actionsWidth = getMyTaskActionsWidth({
    hasUpdateStatus: Boolean(onUpdateStatus),
    canAssign: canAssign && Boolean(onAssign),
    hasEdit: Boolean(onEdit),
    canEvaluate: canEvaluate && Boolean(onEvaluate),
    hasDelete: Boolean(onDelete),
  });
  const scrollX = getMyTaskTableScrollWidth(columnDefs, actionsWidth);

  const columns: ColumnsType<MyTask> = useMemo(() => {
    const dataColumns = buildMyTaskDataColumns(columnDefs, {
      renderLevel,
      renderEvaluationLevel,
      renderText,
      renderTaskName: (name, record) => renderTaskDetailLink(name, record, evaluationScope),
      renderConfirmation: (record) => renderStatus(record),
      renderProjectStatus: (status) => <ProjectStatusBadge status={status} />,
      renderProjectName: (record) => (
        <ProjectNameLink
          name={record.projectName}
          projectId={record.projectId}
          emptyClassName={styles.empty}
        />
      ),
      renderProjectManager: (record) => (
        <UserNameLink
          name={record.projectManager.name}
          userId={record.projectManager.userId}
          showAvatar
        />
      ),
      renderAssignedBy: (record) => {
        const display = resolveAssignedByDisplay(record, role);
        if (!display) return <span className={styles.empty}>—</span>;
        return (
          <UserNameLink
            name={display.name}
            userId={display.userId}
            showAvatar
            avatarRole="member"
          />
        );
      },
      renderStaffName: (record) => (
        <TaskStaffNameCell
          staff={record.staff}
          plainLabel={resolveAssigneePlainLabel(role, record)}
          variant="avatars"
        />
      ),
      renderDate,
      renderCompletion,
      renderUrgency: (urgency) => <ProjectUrgencyBadge urgency={urgency} compact />,
      renderUrgencyTitle: () => <TaskUrgencyColumnTitle />,
      renderDescription: (record) => renderWrapText(record.description),
    });

    return [
      ...dataColumns,
      {
        title: '',
        key: 'actions',
        width: actionsWidth,
        render: (_, record) => {
          const lockedByActiveRevision = areParentActionsLockedByActiveRevision(record);
          const canUpdateStatus =
            Boolean(onUpdateStatus) &&
            canChangeTaskStatus(record, role, userId) &&
            !lockedByActiveRevision;
          const canEditRow =
            Boolean(onEdit) &&
            (!canEditTaskRow || canEditTaskRow(record)) &&
            !lockedByActiveRevision;
          const canEvaluateRow =
            Boolean(canEvaluate && onEvaluate) &&
            canEvaluateTaskLayer(role, record) &&
            !lockedByActiveRevision;
          const evaluateBlockedReason = lockedByActiveRevision
            ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION
            : resolveEvaluateUnavailableReason(role, record);

          const items: RowOverflowMenuItem[] = [];
          if (onUpdateStatus) {
            items.push({
              key: 'status',
              icon: <SyncOutlined />,
              label: 'Update status',
              disabled: !canUpdateStatus,
              title: canUpdateStatus
                ? undefined
                : lockedByActiveRevision
                  ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION
                  : isCancelledTask(record)
                    ? TASK_STATUS_LOCKED_MESSAGE
                    : TASK_STATUS_ASSIGNEE_ONLY_MESSAGE,
              onClick: () => onUpdateStatus(record),
            });
          }
          if (canAssign && onAssign) {
            items.push({
              key: 'assign',
              icon: <UserAddOutlined />,
              label: 'Assign staff',
              onClick: () => onAssign(record),
            });
          }
          if (onEdit && (!canEditTaskRow || canEditTaskRow(record))) {
            items.push({
              key: 'edit',
              icon: <EditOutlined />,
              label: 'Edit',
              disabled: !canEditRow,
              title: lockedByActiveRevision ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION : undefined,
              onClick: () => onEdit(record),
            });
          }
          if (canEvaluate && onEvaluate) {
            items.push({
              key: 'evaluate',
              icon: <StarOutlined />,
              label: 'Evaluate',
              disabled: !canEvaluateRow,
              title: canEvaluateRow ? undefined : (evaluateBlockedReason ?? undefined),
              onClick: () => onEvaluate(record),
            });
          }

          const destructiveItems: RowOverflowMenuItem[] = [];
          if (onDelete) {
            destructiveItems.push({
              key: 'delete',
              icon: <DeleteOutlined />,
              label: 'Delete',
              danger: true,
              disabled: deletingTaskId != null && deletingTaskId !== record.id,
              onClick: () => {
                openConfirmModal({
                  title: 'Delete this task?',
                  content:
                    'Are you sure you want to delete this data? This action cannot be undone.',
                  okText: 'Delete task',
                  cancelText: 'Cancel',
                  tone: 'danger',
                  onOk: () => onDelete(record),
                });
              },
            });
          }

          if (items.length === 0 && destructiveItems.length === 0) return null;

          return (
            <div className={styles.actions}>
              <RowOverflowMenu
                ariaLabel={`Actions for ${record.taskName}`}
                items={items}
                destructiveItems={destructiveItems}
                busy={deletingTaskId === record.id}
                disabled={deletingTaskId != null && deletingTaskId !== record.id}
              />
            </div>
          );
        },
      },
    ];
  }, [
    actionsWidth,
    canAssign,
    canEditTaskRow,
    canEvaluate,
    columnDefs,
    deletingTaskId,
    evaluationScope,
    onAssign,
    onDelete,
    onEdit,
    onEvaluate,
    onUpdateStatus,
    role,
    userId,
  ]);

  return (
    <TableWrapper
      className={styles.tableShell}
      loading={loading}
      isEmpty={!loading && tasks.length === 0}
      emptyTitle="No tasks found"
      emptyDescription="You have no assigned tasks matching your filters."
    >
      <Table
        className={styles.table}
        rowKey="id"
        columns={columns}
        dataSource={tasks}
        scroll={{ x: scrollX }}
        pagination={{
          pageSize,
          total,
          showSizeChanger: { showSearch: false },
          pageSizeOptions: [...MY_TASKS_PAGE_SIZE_OPTIONS],
          showTotal: (count, range) => `Showing ${range[0]}-${range[1]} / ${count} tasks`,
          onChange: (_page, size) => {
            if (size !== pageSize) setPageSize(size);
          },
        }}
      />
    </TableWrapper>
  );
}
