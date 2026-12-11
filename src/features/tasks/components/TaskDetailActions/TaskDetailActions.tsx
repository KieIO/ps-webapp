import { useMemo, useState, type ReactNode } from 'react';
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  RetweetOutlined,
  StarOutlined,
  SyncOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ROLES } from '@/config/permissions';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { CreativeEditDrawer } from '../creativePipeline/CreativeEditDrawer';
import { CreativeHeadAssignDrawer } from '../creativePipeline/CreativeHeadAssignDrawer';
import { CreativeManagerAssignDrawer } from '../creativePipeline/CreativeManagerAssignDrawer';
import { EditHeadTaskModal } from '../EditHeadTaskModal/EditHeadTaskModal';
import { EditTaskModal } from '../EditTaskModal/EditTaskModal';
import { EvaluateTaskModal } from '../EvaluateTaskModal/EvaluateTaskModal';
import { RequestRevisionDrawer } from '../RequestRevisionDrawer/RequestRevisionDrawer';
import { UpdateTaskStatusModal } from '../UpdateTaskStatusModal/UpdateTaskStatusModal';
import { useDeleteMyTask } from '../../hooks/useDeleteMyTask';
import { useRehandCreativeToCH } from '../../hooks/useRehandCreativeToCH';
import { useTaskRevisions } from '../../hooks/useTaskRevisions';
import { useUpdateMyTaskStatus } from '../../hooks/useUpdateMyTaskStatus';
import type { MyTask } from '../../schemas/task.schema';
import {
  canChRefuseCreativeHandoff,
  canCmRefuseCreativeAssignment,
  canOpenCreativePipelineEdit,
  canProcessChQueue,
  canProcessCmQueue,
  canStaffConfirmOrDeclineCreative,
  resolveCreativeDetailPipelineAction,
  shouldUseCreativePipelineEditDrawer,
} from '../../utils/creativePipeline';
import { openDeclineReasonModal } from '../../utils/declineReasonModal';
import { getTaskListPath } from '../../utils/taskDetail';
import { canEvaluateTaskLayer, resolveEvaluateUnavailableReason } from '../../utils/taskEvaluation';
import {
  canRequestRevision,
  getRequestRevisionBlockReason,
  isRevisionTask,
  areParentActionsLockedByActiveRevision,
  PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION,
  REQUEST_REVISION_BLOCK_MESSAGES,
} from '../../utils/taskRevision';
import {
  canChangeTaskStatus,
  canDeleteTask,
  canEditTaskMeta,
  canOpenTaskMetaEdit,
} from '../../utils/taskStatusLock';
import styles from './TaskDetailActions.module.scss';

interface TaskDetailActionsProps {
  task: MyTask;
  onOpenRevisionTab?: () => void;
  onOpenEvaluationTab?: () => void;
}

export function TaskDetailActions({
  task,
  onOpenRevisionTab,
  onOpenEvaluationTab,
}: TaskDetailActionsProps) {
  const navigate = useNavigate();
  const { can, role } = usePermission();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const hasEvaluatePermission = can('EVALUATE_TASK');
  const canEvaluate = hasEvaluatePermission && canEvaluateTaskLayer(role, task);
  const evaluateUnavailableReason = resolveEvaluateUnavailableReason(role, task);
  const canEdit = canEditTaskMeta(task, role, userId);
  const canOpenEdit =
    canOpenTaskMetaEdit(task, role, userId) || canOpenCreativePipelineEdit(task, role, userId);
  const canDelete = canDeleteTask(role);
  const updateStatus = useUpdateMyTaskStatus();
  const isAssignee = Boolean(userId && task.staff.some((member) => member.userId === userId));

  const pipelineAction = useMemo(
    () => resolveCreativeDetailPipelineAction(task, role, userId),
    [task, role, userId],
  );
  const parentLockedByRevision = areParentActionsLockedByActiveRevision(task);
  const showStaffConfirmDecline = useMemo(
    () => canStaffConfirmOrDeclineCreative(task, userId, role) && !parentLockedByRevision,
    [task, userId, role, parentLockedByRevision],
  );
  const showCmRefuse = useMemo(
    () => canCmRefuseCreativeAssignment(task, userId, role) && !parentLockedByRevision,
    [task, userId, role, parentLockedByRevision],
  );
  const showChRefuse = useMemo(
    () => canChRefuseCreativeHandoff(task, role) && !parentLockedByRevision,
    [task, role, parentLockedByRevision],
  );
  /** After Confirm — next step is Finish (OT still needs the status modal for hours). */
  const showStaffFinish =
    isAssignee && task.staffConfirmation === 'confirmed' && !parentLockedByRevision;
  /**
   * Guided CTAs replace the generic status picker so Confirm/Từ chối/Hoàn thành
   * are not duplicated inside Update status.
   */
  const showUpdateStatus =
    canChangeTaskStatus(task, role, userId) &&
    !showStaffConfirmDecline &&
    !showCmRefuse &&
    !showChRefuse &&
    !showStaffFinish;

  const revisionsQuery = useTaskRevisions(task.id, {
    enabled: !isRevisionTask(task),
  });
  const revisionChildren = revisionsQuery.data?.items ?? [];

  const revisionBlockReason = useMemo(
    () => getRequestRevisionBlockReason(task, revisionChildren, canEvaluate),
    [task, revisionChildren, canEvaluate],
  );
  const revisionAllowed = canRequestRevision(task, revisionChildren, canEvaluate);
  const parentLockReason = parentLockedByRevision
    ? PARENT_ACTIONS_LOCKED_BY_ACTIVE_REVISION
    : undefined;

  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  /** 'finish' = Hoàn thành CTA → modal with note, status locked to finished. */
  const [statusModalMode, setStatusModalMode] = useState<'update' | 'finish'>('update');
  const [evaluateOpen, setEvaluateOpen] = useState(false);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  /** Edit task button → CreativeEditDrawer (even when primary CTA is assign). */
  const [creativeEditOpen, setCreativeEditOpen] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);

  const { mutate: deleteTask, isPending: isDeleting } = useDeleteMyTask();
  const rehandCreative = useRehandCreativeToCH();
  const statusPending = updateStatus.isPending && updateStatus.variables?.id === task.id;
  const rehandPending = rehandCreative.isPending && rehandCreative.variables === task.id;

  const handleDelete = () => {
    deleteTask(task.id, {
      onSuccess: () => {
        navigate(getTaskListPath(task.taskCategory));
      },
    });
  };

  const runStaffStatus = (
    staffConfirmation: 'confirmed' | 'decline',
    staffNote = task.staffNote ?? '',
  ) => {
    updateStatus.mutate({
      id: task.id,
      staffConfirmation,
      staffNote,
    });
  };

  const openFinishModal = () => {
    setStatusModalMode('finish');
    setStatusOpen(true);
  };

  const openUpdateStatusModal = () => {
    setStatusModalMode('update');
    setStatusOpen(true);
  };

  const confirmStaffDecline = () => {
    openDeclineReasonModal({
      title: 'Decline this task?',
      description: 'The task will return to the Creative Manager for reassignment.',
      onConfirm: (reason) => runStaffStatus('decline', reason),
    });
  };

  const confirmCmRefuse = () => {
    openDeclineReasonModal({
      title: 'Decline this task?',
      description: 'The task returns to the Creative Head Queue for Creative Manager reassignment.',
      onConfirm: (reason) => runStaffStatus('decline', reason),
    });
  };

  const confirmChRefuse = () => {
    openDeclineReasonModal({
      title: 'Decline this task?',
      description: 'The task returns to PM as Declined and leaves the Creative Queue.',
      onConfirm: (reason) => runStaffStatus('decline', reason),
    });
  };

  const confirmRehandToCH = () => {
    openConfirmModal({
      title: 'Return to Creative Head Queue?',
      content:
        'The task re-enters the queue so Creative Heads can take it and assign a Creative Manager.',
      okText: 'Return to CH',
      cancelText: 'Cancel',
      tone: 'default',
      onOk: () => rehandCreative.mutateAsync(task.id),
    });
  };

  const confirmDeleteTask = () => {
    openConfirmModal({
      title: 'Delete this task?',
      content: 'Are you sure you want to delete this data? This cannot be undone.',
      okText: 'Delete task',
      cancelText: 'Cancel',
      tone: 'danger',
      onOk: handleDelete,
    });
  };

  const handleCloseEdit = () => setEditOpen(false);
  const handleCloseStatus = () => {
    setStatusOpen(false);
    setStatusModalMode('update');
  };
  const handleCloseEvaluate = () => setEvaluateOpen(false);
  const handleClosePipeline = () => {
    setPipelineOpen(false);
    setCreativeEditOpen(false);
  };
  const handleCloseRevision = () => setRevisionOpen(false);

  const useCreativeEditDrawer = shouldUseCreativePipelineEditDrawer(task, role, userId);
  const isPipelineEdit = pipelineAction?.action === 'edit';
  /** Assign / rehand stay as leading primary; edit moves after Update / Đánh giá (Figma). */
  const pipelineLeadingAction = pipelineAction && !isPipelineEdit ? pipelineAction : null;
  /** Hide duplicate Edit when primary CTA already opens CreativeEditDrawer. */
  const showGenericEditButton = canOpenEdit && !isPipelineEdit;
  const editReadOnly = canOpenEdit && !canEdit;
  const figmaEditLabel =
    isPipelineEdit && pipelineAction.label.startsWith('Edit')
      ? 'Edit / split task'
      : isPipelineEdit
        ? pipelineAction.label
        : 'Edit / split task';

  const openAssignCm = pipelineOpen && pipelineAction?.action === 'assign_cm';
  const openAssignStaff = pipelineOpen && pipelineAction?.action === 'assign_staff';
  const openPipelineEdit = creativeEditOpen || (pipelineOpen && pipelineAction?.action === 'edit');

  const handlePipelineActionClick = () => {
    if (pipelineAction?.action === 'rehand_ch') {
      confirmRehandToCH();
      return;
    }
    setPipelineOpen(true);
  };

  const openEditAction = () => {
    if (useCreativeEditDrawer) {
      setCreativeEditOpen(true);
      return;
    }
    setEditOpen(true);
  };
  const headReadOnly = !canProcessChQueue(role);
  const managerReadOnly = !canProcessCmQueue(role);

  const showRevisionCta = canEvaluate && !isRevisionTask(task);
  // Only treat "no cached revisions yet" as pending — avoid disable flicker on background refetch.
  const revisionsPending = revisionsQuery.isLoading;
  const revisionDisabledReason =
    revisionBlockReason != null ? REQUEST_REVISION_BLOCK_MESSAGES[revisionBlockReason] : undefined;

  const renderLockedAction = (
    label: string,
    icon: ReactNode,
    onClick: () => void,
    variant: 'secondary' | 'primary' = 'secondary',
  ) => (
    <Tooltip
      title={
        parentLockReason ? (
          <span>
            {parentLockReason}{' '}
            {onOpenRevisionTab ? (
              <button
                type="button"
                className={styles.lockTooltipAction}
                onClick={onOpenRevisionTab}
              >
                Open Revision tab
              </button>
            ) : null}
          </span>
        ) : undefined
      }
    >
      <span className={styles.revisionCtaWrap}>
        <Button
          type={variant === 'primary' ? 'primary' : 'default'}
          icon={icon}
          onClick={onClick}
          disabled={parentLockedByRevision}
          className={`${styles.actionBtn} ${
            variant === 'primary' ? styles.actionBtnPrimary : styles.actionBtnSecondary
          }`}
        >
          {label}
        </Button>
      </span>
    </Tooltip>
  );

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.primaryActions}>
          {pipelineLeadingAction ? (
            <Button
              type="primary"
              icon={<TeamOutlined />}
              loading={pipelineLeadingAction.action === 'rehand_ch' ? rehandPending : false}
              disabled={
                pipelineLeadingAction.action === 'rehand_ch' ? rehandCreative.isPending : false
              }
              onClick={handlePipelineActionClick}
              className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
            >
              {pipelineLeadingAction.label}
            </Button>
          ) : null}
          {showStaffConfirmDecline ? (
            <>
              <Button
                type="primary"
                icon={<CheckOutlined />}
                loading={statusPending}
                disabled={updateStatus.isPending}
                onClick={() => runStaffStatus('confirmed')}
                className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
              >
                Confirm
              </Button>
              <Button
                danger
                icon={<CloseOutlined />}
                loading={statusPending}
                disabled={updateStatus.isPending}
                onClick={confirmStaffDecline}
                className={styles.actionBtn}
              >
                Decline
              </Button>
            </>
          ) : null}
          {showStaffFinish ? (
            <Button
              type="primary"
              icon={<CheckOutlined />}
              loading={statusPending}
              disabled={updateStatus.isPending}
              onClick={openFinishModal}
              className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
            >
              Complete
            </Button>
          ) : null}
          {showCmRefuse ? (
            <Button
              danger
              icon={<CloseOutlined />}
              loading={statusPending}
              disabled={updateStatus.isPending}
              onClick={confirmCmRefuse}
              className={styles.actionBtn}
            >
              Decline receipt
            </Button>
          ) : null}
          {showChRefuse ? (
            <Button
              danger
              icon={<CloseOutlined />}
              loading={statusPending}
              disabled={updateStatus.isPending}
              onClick={confirmChRefuse}
              className={styles.actionBtn}
            >
              Decline receipt
            </Button>
          ) : null}
          {showUpdateStatus
            ? renderLockedAction('Update status', <SyncOutlined />, openUpdateStatusModal)
            : null}
          {canEvaluate
            ? renderLockedAction('Evaluate', <StarOutlined />, () => setEvaluateOpen(true))
            : null}
          {isPipelineEdit
            ? renderLockedAction(
                figmaEditLabel,
                <EditOutlined />,
                handlePipelineActionClick,
                'primary',
              )
            : null}
          {showGenericEditButton
            ? renderLockedAction(figmaEditLabel, <EditOutlined />, openEditAction, 'primary')
            : null}
          {hasEvaluatePermission && !canEvaluate ? (
            <Tooltip title={evaluateUnavailableReason ?? undefined}>
              <span className={styles.revisionCtaWrap}>
                <Button
                  icon={<StarOutlined />}
                  disabled
                  className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
                >
                  Evaluate
                </Button>
              </span>
            </Tooltip>
          ) : null}
          {showRevisionCta ? (
            <Tooltip
              title={!revisionAllowed && !revisionsPending ? revisionDisabledReason : undefined}
            >
              <span className={styles.revisionCtaWrap}>
                <Button
                  icon={<RetweetOutlined />}
                  onClick={() => setRevisionOpen(true)}
                  loading={revisionsPending}
                  disabled={!revisionAllowed}
                  className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
                >
                  Request revision
                </Button>
              </span>
            </Tooltip>
          ) : null}
          {canDelete ? (
            <Button
              danger
              icon={<DeleteOutlined />}
              loading={isDeleting}
              disabled={isDeleting}
              className={styles.deleteBtn}
              onClick={confirmDeleteTask}
            >
              Delete task
            </Button>
          ) : null}
        </div>
      </div>

      {canOpenEdit && role === ROLES.HEAD ? (
        <EditHeadTaskModal
          open={editOpen}
          task={task}
          readOnly={editReadOnly}
          onClose={handleCloseEdit}
        />
      ) : null}
      {canOpenEdit && role !== ROLES.HEAD && !useCreativeEditDrawer ? (
        <EditTaskModal
          open={editOpen}
          task={task}
          role={role ?? ROLES.EMPLOYEE}
          canEvaluate={canEvaluate}
          readOnly={editReadOnly}
          onClose={handleCloseEdit}
        />
      ) : null}

      <UpdateTaskStatusModal
        open={statusOpen}
        task={task}
        onClose={handleCloseStatus}
        lockedStatus={statusModalMode === 'finish' ? 'finished' : undefined}
      />

      {canEvaluate ? (
        <EvaluateTaskModal
          open={evaluateOpen}
          task={task}
          onClose={handleCloseEvaluate}
          onSuccess={onOpenEvaluationTab}
        />
      ) : null}

      {showRevisionCta ? (
        <RequestRevisionDrawer
          open={revisionOpen}
          task={task}
          revisionChildren={revisionChildren}
          onClose={handleCloseRevision}
        />
      ) : null}

      {/* Mount only the matching drawer to avoid extra capacity/staff fetches. */}
      <CreativeHeadAssignDrawer
        open={openAssignCm}
        task={openAssignCm ? task : null}
        readOnly={headReadOnly}
        onClose={handleClosePipeline}
      />
      <CreativeManagerAssignDrawer
        open={openAssignStaff}
        task={openAssignStaff ? task : null}
        readOnly={managerReadOnly}
        onClose={handleClosePipeline}
      />
      <CreativeEditDrawer
        open={openPipelineEdit}
        task={openPipelineEdit ? task : null}
        onClose={handleClosePipeline}
      />
    </>
  );
}
