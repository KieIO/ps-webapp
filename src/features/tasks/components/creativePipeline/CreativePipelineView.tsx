import { EditOutlined, EyeOutlined } from '@ant-design/icons';
import { Button, Segmented, Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import classNames from 'classnames';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { buildCreativeReviewPath, buildMyTaskDetailPath } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { ProjectUrgencyBadge } from '@/features/projects/components/ProjectUrgencyBadge/ProjectUrgencyBadge';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import controlStyles from '@/shared/ui/ControlChrome/ControlChrome.module.scss';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { RowOverflowMenu } from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import { StatusPill, type StatusPillVariant } from '@/shared/ui/StatusPill/StatusPill';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { PAGE_SIZE_STORAGE_KEYS, usePersistedPageSize } from '@/shared/hooks/usePersistedPageSize';
import type { AvatarRoleTone } from '@/shared/utils/avatarTone';
import { MY_TASKS_PAGE_SIZE, MY_TASKS_PAGE_SIZE_OPTIONS } from '../../constants';
import { useMyTaskList } from '../../hooks/useMyTaskList';
import { useRehandCreativeToCH } from '../../hooks/useRehandCreativeToCH';
import type { MyTask, TaskAssignee } from '../../schemas/task.schema';
import { CmStaffAssignSummaryBar } from '../CmStaffAssignSummaryBar/CmStaffAssignSummaryBar';
import { TaskStaffNameCell } from '../TaskStaffNameCell/TaskStaffNameCell';
import {
  canEditCreativePipelineTask,
  canProcessChQueue,
  canProcessCmQueue,
  canRehandCreativeToCH,
  CREATIVE_CM_QUEUE_FRAME_LABELS,
  CREATIVE_QUEUE_FRAME_PARAM,
  CREATIVE_QUEUE_VIEW_PARAM,
  filterCreativeQueue,
  isAwaitingCh,
  isAwaitingCm,
  isReturnedToPm,
  parseCreativeCmQueueFrame,
  parseCreativeQueueView,
  queueActionLabel,
  resolveCreativeQueueStatusDisplay,
  resolveEffectivePipelineStage,
  resolveWholeAssignStaff,
  type CreativeCmQueueFrame,
  type CreativeQueueView,
} from '../../utils/creativePipeline';
import {
  applyCreativeQueueFilters,
  EMPTY_CREATIVE_QUEUE_FILTERS,
  resolveCreativeQueueFilterVisibility,
  sanitizeCreativeQueueFilters,
  type CreativeQueueListFilters,
} from '../../utils/creativeQueueFilters';
import {
  computeCmStaffAssignSummary,
  formatCmStaffCompletedQuantityLabel,
  formatCmStaffCompletionStatusLabel,
  resolveCmStaffAssignBucket,
  resolveCmStaffCompletionBucket,
  type CmStaffAssignBucket,
} from '../../utils/cmStaffAssignSummary';
import { TASK_SUMMARY_BUCKET_VARIANT } from '../../utils/taskConfirmationSummary';
import { getTaskDeadline } from '../../utils/taskDetail';
import { isRevisionTask } from '../../utils/taskRevision';
import { resolveTaskUrgencyDisplay } from '../../utils/taskUrgency';
import { CreativeEditDrawer } from './CreativeEditDrawer';
import { CreativeHeadAssignDrawer } from './CreativeHeadAssignDrawer';
import { CreativeManagerAssignDrawer } from './CreativeManagerAssignDrawer';
import { CreativeQueueActionableList } from './CreativeQueueActionableList';
import { CreativeQueueFilters } from './CreativeQueueFilters';
import styles from './creativePipeline.module.scss';

dayjs.extend(utc);

const QUEUE_DATETIME = 'DD/MM, HH:mm';

/** Ant Tag colors from pipeline stages → StatusPill variants. */
const QUEUE_STATUS_VARIANT: Record<string, StatusPillVariant> = {
  orange: 'pending',
  gold: 'pending',
  red: 'overdue',
  blue: 'in-progress',
  green: 'completed',
};

const formatQueueDeadline = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  return dayjs.utc(iso).format(QUEUE_DATETIME);
};

const renderPersonCell = (name: string | null | undefined, role: AvatarRoleTone) => {
  const trimmed = name?.trim();
  if (!trimmed) return <span className={styles.personCell}>—</span>;
  return (
    <Tooltip title={trimmed}>
      <span className={styles.personWithAvatar}>
        <RoleInitialsAvatar name={trimmed} role={role} size={26} />
        <span className={styles.personName}>{trimmed}</span>
      </span>
    </Tooltip>
  );
};

const resolveAssignedStaff = (task: MyTask, allTasks: MyTask[]): TaskAssignee[] => {
  const stage = resolveEffectivePipelineStage(task);
  if (stage === 'awaiting_ch' || stage === 'awaiting_cm') return [];
  let staff = resolveWholeAssignStaff(task);
  if (stage === 'split' && staff.length === 0 && allTasks.length) {
    staff = allTasks
      .filter((entry) => entry.parentTaskId === task.id && !isRevisionTask(entry))
      .flatMap((entry) => resolveWholeAssignStaff(entry));
  }
  return staff;
};

export function CreativePipelineView() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAppSelector((state) => state.auth.user);
  const role = user?.role;
  const view = parseCreativeQueueView(searchParams.get(CREATIVE_QUEUE_VIEW_PARAM), role);
  const cmFrame = parseCreativeCmQueueFrame(searchParams.get(CREATIVE_QUEUE_FRAME_PARAM));
  const [selected, setSelected] = useState<MyTask | null>(null);
  const [listFilters, setListFilters] = useState<CreativeQueueListFilters>(() => ({
    ...EMPTY_CREATIVE_QUEUE_FILTERS,
  }));
  const [staffAssignBucket, setStaffAssignBucket] = useState<CmStaffAssignBucket | undefined>();
  const [assignedCurrentPage, setAssignedCurrentPage] = useState(1);
  const [assignedPageSize, setAssignedPageSize] = usePersistedPageSize(
    PAGE_SIZE_STORAGE_KEYS.creativeAssigned,
    MY_TASKS_PAGE_SIZE_OPTIONS,
    MY_TASKS_PAGE_SIZE,
  );

  const setView = (next: CreativeQueueView) => {
    setSearchParams(
      (prev) => {
        const nextParams = new URLSearchParams(prev);
        nextParams.set(CREATIVE_QUEUE_VIEW_PARAM, next);
        if (next !== 'cm') nextParams.delete(CREATIVE_QUEUE_FRAME_PARAM);
        return nextParams;
      },
      { replace: true },
    );
  };

  const setCmFrame = (next: CreativeCmQueueFrame) => {
    setSearchParams(
      (prev) => {
        const nextParams = new URLSearchParams(prev);
        if (next === 'execution') nextParams.set(CREATIVE_QUEUE_FRAME_PARAM, 'execution');
        else nextParams.delete(CREATIVE_QUEUE_FRAME_PARAM);
        return nextParams;
      },
      { replace: true },
    );
  };

  const reviewBackTo = useMemo(
    () =>
      buildCreativeReviewPath({
        view,
        frame: view === 'cm' ? cmFrame : undefined,
      }),
    [view, cmFrame],
  );

  useEffect(() => {
    setListFilters((current) =>
      sanitizeCreativeQueueFilters(
        current,
        resolveCreativeQueueFilterVisibility(view, cmFrame, current),
      ),
    );
    if (cmFrame !== 'execution') setStaffAssignBucket(undefined);
  }, [view, cmFrame]);

  const { data, isLoading } = useMyTaskList({ taskCategory: 'project' });
  const tasks = useMemo(() => data?.items ?? [], [data?.items]);
  const rehandCreative = useRehandCreativeToCH();

  const scopedQueue = useMemo(
    () => filterCreativeQueue(tasks, view, user?.id, role, cmFrame),
    [tasks, view, user?.id, role, cmFrame],
  );
  const filterVisibility = useMemo(
    () => resolveCreativeQueueFilterVisibility(view, cmFrame, listFilters),
    [view, cmFrame, listFilters],
  );
  const filteredQueue = useMemo(
    () => applyCreativeQueueFilters(scopedQueue, listFilters, filterVisibility),
    [scopedQueue, listFilters, filterVisibility],
  );
  const staffAssignSummary = useMemo(
    () =>
      view === 'cm' && cmFrame === 'execution'
        ? computeCmStaffAssignSummary(scopedQueue, tasks)
        : null,
    [view, cmFrame, scopedQueue, tasks],
  );
  const queue = useMemo(() => {
    if (!staffAssignBucket || view !== 'cm' || cmFrame !== 'execution') return filteredQueue;
    return filteredQueue.filter(
      (task) => resolveCmStaffAssignBucket(task, tasks) === staffAssignBucket,
    );
  }, [filteredQueue, staffAssignBucket, view, cmFrame, tasks]);

  const { actionableQueue, assignedQueue } = useMemo(() => {
    const actionable: MyTask[] = [];
    const assigned: MyTask[] = [];
    for (const task of queue) {
      let isActionable = false;
      if (view === 'ch') {
        isActionable = isAwaitingCh(task)
          ? canProcessChQueue(role)
          : isReturnedToPm(task) && canRehandCreativeToCH(role);
      } else if (cmFrame === 'intake') {
        isActionable = isAwaitingCm(task);
      } else {
        isActionable = resolveCmStaffAssignBucket(task, tasks) === 'needsAssign';
      }
      (isActionable ? actionable : assigned).push(task);
    }
    return { actionableQueue: actionable, assignedQueue: assigned };
  }, [queue, view, cmFrame, role, tasks]);

  // New filter/view scope → start at page 1 (avoid stale deep pages).
  useEffect(() => {
    setAssignedCurrentPage(1);
  }, [view, cmFrame, listFilters, staffAssignBucket]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(assignedQueue.length / assignedPageSize));
    if (assignedCurrentPage > maxPage) {
      setAssignedCurrentPage(maxPage);
    }
  }, [assignedQueue.length, assignedCurrentPage, assignedPageSize]);

  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    for (const task of scopedQueue) {
      if (task.projectName?.trim()) names.add(task.projectName);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [scopedQueue]);

  const showViewToggle = role === ROLES.ADMIN || role === ROLES.PM;
  const chEnabled = canProcessChQueue(role);
  const cmEnabled = canProcessCmQueue(role);

  const confirmRehandToCH = (task: MyTask) => {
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

  const openTask = (task: MyTask) => {
    if (view === 'ch' && isReturnedToPm(task) && canRehandCreativeToCH(role)) {
      confirmRehandToCH(task);
      return;
    }
    if (view === 'ch' && isAwaitingCh(task) && !canProcessChQueue(role)) {
      navigate(buildMyTaskDetailPath(task.id), {
        state: { backTo: reviewBackTo },
      });
      return;
    }
    setSelected(task);
  };
  const closeDrawer = () => setSelected(null);

  const openHeadAssign = Boolean(selected && chEnabled && view === 'ch' && isAwaitingCh(selected));
  const openManagerAssign = Boolean(selected && view === 'cm' && isAwaitingCm(selected));
  const openEdit = Boolean(
    selected &&
      !openHeadAssign &&
      !openManagerAssign &&
      !isReturnedToPm(selected) &&
      (canEditCreativePipelineTask(selected, role, user?.id) ||
        resolveEffectivePipelineStage(selected) !== 'awaiting_ch'),
  );

  const title = view === 'cm' ? 'Creative Manager Queue' : 'Creative Head Queue';
  const subtitle =
    view === 'cm'
      ? cmFrame === 'intake'
        ? 'Intake from Creative Head / PM — split into parts, then assign Staff.'
        : 'Track Staff assignment, completion, and evaluation.'
      : 'Receive handoffs from PM, complete the brief if needed, then assign a Creative Manager.';
  const showStaffAssignBoard = view === 'cm' && cmFrame === 'execution';
  const assignedTitle =
    view === 'ch'
      ? 'Assigned to CM'
      : cmFrame === 'intake'
        ? 'Assigned to Staff'
        : 'Staff progress';

  const columns: ColumnsType<MyTask> = useMemo(
    () => [
      {
        title: 'Task',
        key: 'identity',
        width: 280,
        render: (_, record) => {
          const subtitleParts = [record.taskName, record.projectName].filter(Boolean);
          return (
            <div className={styles.identityCell}>
              <Tooltip title={record.taskName}>
                <Link
                  to={buildMyTaskDetailPath(record.id)}
                  state={{ backTo: reviewBackTo }}
                  className={styles.identityLink}
                  onClick={(event) => event.stopPropagation()}
                >
                  <span className={styles.identityCodeStrong}>{record.taskCode}</span>
                  {subtitleParts.length > 0 ? (
                    <span className={styles.identityMeta}>{subtitleParts.join(' · ')}</span>
                  ) : null}
                </Link>
              </Tooltip>
            </div>
          );
        },
      },
      {
        title: 'SL',
        key: 'quantity',
        width: 56,
        align: 'right',
        render: (_, record) => (
          <span className={styles.qtyCell}>{record.quantity > 0 ? record.quantity : '—'}</span>
        ),
      },
      {
        title: 'Deadline',
        key: 'deadlines',
        width: 118,
        render: (_, record) => {
          const pmLabel = formatQueueDeadline(getTaskDeadline(record));
          const creativeLabel = record.creativeDeadline
            ? formatQueueDeadline(record.creativeDeadline)
            : null;
          return (
            <div className={styles.deadlineCell}>
              <Tooltip title={`PM deadline: ${pmLabel}`}>
                <span className={styles.deadlinePrimary}>{pmLabel}</span>
              </Tooltip>
              {creativeLabel ? (
                <Tooltip title={`Creative deadline: ${creativeLabel}`}>
                  <span className={styles.deadlineCreative}>CR {creativeLabel}</span>
                </Tooltip>
              ) : (
                <span className={styles.deadlineCreativeMuted}>CR —</span>
              )}
            </div>
          );
        },
      },
      {
        title: 'Priority',
        key: 'urgency',
        width: 88,
        render: (_, record) => (
          <ProjectUrgencyBadge urgency={resolveTaskUrgencyDisplay(record)} compact />
        ),
      },
      {
        title: 'CM',
        key: 'cm',
        width: 160,
        ellipsis: true,
        render: (_, record) => renderPersonCell(record.creativeManager?.name, 'cm'),
      },
      {
        title: 'Assignees',
        key: 'staff',
        width: 120,
        render: (_, record) => {
          const staff = resolveAssignedStaff(record, tasks);
          if (staff.length === 0) {
            return <span className={styles.unassigned}>Unassigned</span>;
          }
          return <TaskStaffNameCell staff={staff} variant="avatars" />;
        },
      },
      {
        title: 'Status',
        key: 'pipelineStage',
        width: 150,
        render: (_, record) => {
          const status = resolveCreativeQueueStatusDisplay(record);
          if (!status) return '—';
          return (
            <StatusPill
              label={status.label}
              variant={QUEUE_STATUS_VARIANT[status.color] ?? 'pending'}
            />
          );
        },
      },
      ...(showStaffAssignBoard
        ? ([
            {
              title: (
                <Tooltip title="Staff completion status (confirmation / evaluation)">
                  <span>Completion</span>
                </Tooltip>
              ),
              key: 'completionStatus',
              width: 118,
              render: (_: unknown, record: MyTask) => {
                if (isAwaitingCm(record)) return '—';
                const bucket = resolveCmStaffCompletionBucket(record, tasks);
                return (
                  <StatusPill
                    label={formatCmStaffCompletionStatusLabel(record, tasks)}
                    variant={TASK_SUMMARY_BUCKET_VARIANT[bucket]}
                  />
                );
              },
            },
            {
              title: (
                <Tooltip title="Whole task: completed SL / assigned SL. Split task: finished subtasks / total subtasks.">
                  <span>SL completed</span>
                </Tooltip>
              ),
              key: 'completedQuantity',
              width: 100,
              render: (_: unknown, record: MyTask) => (
                <span className={styles.completedQtyCell}>
                  {formatCmStaffCompletedQuantityLabel(record, tasks)}
                </span>
              ),
            },
          ] as ColumnsType<MyTask>)
        : []),
      {
        title: '',
        key: 'action',
        width: 116,
        render: (_, record) => (
          <div className={styles.assignedActions}>
            <Button
              className={styles.editBtn}
              icon={<EditOutlined />}
              onClick={(event) => {
                event.stopPropagation();
                openTask(record);
              }}
            >
              Edit
            </Button>
            <RowOverflowMenu
              ariaLabel={`Actions for ${record.taskName}`}
              items={[
                {
                  key: 'detail',
                  label: 'View details',
                  icon: <EyeOutlined />,
                  onClick: () =>
                    navigate(buildMyTaskDetailPath(record.id), {
                      state: { backTo: reviewBackTo },
                    }),
                },
              ]}
            />
          </div>
        ),
      },
    ],
    [tasks, showStaffAssignBoard, reviewBackTo, view, role, user?.id, navigate],
  );

  const headReadOnly = !selected || !chEnabled || !isAwaitingCh(selected) || view !== 'ch';
  const managerReadOnly = !selected || !cmEnabled || !isAwaitingCm(selected) || view !== 'cm';

  const viewToggle = showViewToggle ? (
    <Segmented
      className={classNames(controlStyles.segmented, styles.viewToggle)}
      value={view}
      onChange={(value) => setView(value as CreativeQueueView)}
      options={[
        { label: 'CH Queue', value: 'ch' },
        { label: 'CM Queue', value: 'cm' },
      ]}
    />
  ) : null;

  const cmFrameToggle =
    view === 'cm' ? (
      <Segmented
        className={classNames(controlStyles.segmented, styles.cmFrameToggle)}
        value={cmFrame}
        onChange={(value) => setCmFrame(value as CreativeCmQueueFrame)}
        options={[
          { label: CREATIVE_CM_QUEUE_FRAME_LABELS.intake, value: 'intake' },
          { label: CREATIVE_CM_QUEUE_FRAME_LABELS.execution, value: 'execution' },
        ]}
      />
    ) : null;

  return (
    <div className={styles.page}>
      <PageHeader title={title} subtitle={subtitle} />

      <div className={styles.controlBar}>
        <CreativeQueueFilters
          filters={listFilters}
          visibility={filterVisibility}
          projectOptions={projectOptions}
          onChange={setListFilters}
          afterSearch={
            <>
              {viewToggle}
              {cmFrameToggle}
            </>
          }
        />
      </div>

      <div className={styles.body}>
        <CreativeQueueActionableList
          title="Needs action"
          tasks={actionableQueue}
          actionLabel={(task) => queueActionLabel(task, view, role, user?.id)}
          onAction={openTask}
        />

        <section className={styles.assignedSection} aria-label={assignedTitle}>
          <header className={styles.assignedHeader}>
            <h2 className={styles.assignedTitle}>{assignedTitle}</h2>
            <span className={styles.countBadge}>{assignedQueue.length}</span>
          </header>

          {showStaffAssignBoard && staffAssignSummary ? (
            <CmStaffAssignSummaryBar
              summary={staffAssignSummary}
              activeBucket={staffAssignBucket}
              onBucketChange={setStaffAssignBucket}
            />
          ) : null}

          <div className={styles.tableRegion}>
            <TableWrapper
              className={styles.tableShell}
              loading={isLoading}
              isEmpty={!isLoading && assignedQueue.length === 0 && actionableQueue.length === 0}
              emptyTitle="No tasks in this queue"
              emptyDescription={
                scopedQueue.length > 0 && queue.length === 0
                  ? 'No tasks match the current filters. Clear filters or category chips and try again.'
                  : view === 'ch'
                    ? 'Creative handoffs from PM appear here when they need Creative Head action.'
                    : cmFrame === 'intake'
                      ? 'Tasks assigned to you by Creative Head appear here.'
                      : 'Tasks awaiting Staff assignment or already assigned appear here.'
              }
            >
              {!isLoading && assignedQueue.length === 0 && actionableQueue.length > 0 ? (
                <p className={styles.assignedEmpty}>No tasks in this section.</p>
              ) : assignedQueue.length > 0 ? (
                <Table
                  className={styles.table}
                  rowKey="id"
                  pagination={{
                    // Omit Table size="middle" — it maps to medium and forces mini pagination.
                    current: assignedCurrentPage,
                    pageSize: assignedPageSize,
                    total: assignedQueue.length,
                    showSizeChanger: { showSearch: false },
                    pageSizeOptions: [...MY_TASKS_PAGE_SIZE_OPTIONS],
                    showTotal: (count, range) =>
                      `Showing ${range[0]}-${range[1]} of ${count} tasks`,
                    onChange: (page, pageSize) => {
                      setAssignedCurrentPage(page);
                      setAssignedPageSize(pageSize);
                    },
                  }}
                  tableLayout="fixed"
                  columns={columns}
                  dataSource={assignedQueue}
                  onRow={(record) => ({
                    onClick: () => openTask(record),
                  })}
                />
              ) : null}
            </TableWrapper>
          </div>
        </section>
      </div>

      <CreativeHeadAssignDrawer
        open={openHeadAssign}
        task={openHeadAssign ? selected : null}
        readOnly={headReadOnly}
        onClose={closeDrawer}
      />
      <CreativeManagerAssignDrawer
        open={openManagerAssign}
        task={openManagerAssign ? selected : null}
        readOnly={managerReadOnly}
        onClose={closeDrawer}
        onAssigned={() => setCmFrame('execution')}
      />
      <CreativeEditDrawer open={openEdit} task={openEdit ? selected : null} onClose={closeDrawer} />
    </div>
  );
}
