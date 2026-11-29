import { Alert, Button, Modal, Segmented, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import classNames from 'classnames';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { buildCreativeReviewPath, buildMyTaskDetailPath } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { ProjectUrgencyBadge } from '@/features/projects/components/ProjectUrgencyBadge/ProjectUrgencyBadge';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import controlStyles from '@/shared/ui/ControlChrome/ControlChrome.module.scss';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { StatusPill, type StatusPillVariant } from '@/shared/ui/StatusPill/StatusPill';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import type { AvatarRoleTone } from '@/shared/utils/avatarTone';
import { useMyTaskList } from '../../hooks/useMyTaskList';
import { useRehandCreativeToCH } from '../../hooks/useRehandCreativeToCH';
import type { MyTask } from '../../schemas/task.schema';
import { CmStaffAssignSummaryBar } from '../CmStaffAssignSummaryBar/CmStaffAssignSummaryBar';
import {
  canEditCreativePipelineTask,
  canProcessChQueue,
  canProcessCmQueue,
  canRehandCreativeToCH,
  countActionableQueueItems,
  CREATIVE_CM_QUEUE_FRAME_LABELS,
  CREATIVE_QUEUE_FRAME_PARAM,
  CREATIVE_QUEUE_VIEW_PARAM,
  filterCreativeQueue,
  inferParentTaskCodeFromSplit,
  isAwaitingCh,
  isAwaitingCm,
  isReturnedToPm,
  isSplitChildTask,
  needsChBrief,
  parseCreativeCmQueueFrame,
  parseCreativeQueueView,
  pipelineAssigneeLabel,
  queueActionLabel,
  resolveCreativeQueueStatusDisplay,
  resolveEffectivePipelineStage,
  SPLIT_CHILD_BADGE_HINT,
  SPLIT_CHILD_BADGE_LABEL,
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
import { resolveTaskUrgencyDisplay } from '../../utils/taskUrgency';
import { CreativeEditDrawer } from './CreativeEditDrawer';
import { CreativeHeadAssignDrawer } from './CreativeHeadAssignDrawer';
import { CreativeManagerAssignDrawer } from './CreativeManagerAssignDrawer';
import { CreativeQueueFilters } from './CreativeQueueFilters';
import styles from './creativePipeline.module.scss';

dayjs.extend(utc);

const QUEUE_DATETIME = 'DD/MM HH:mm';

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
  const projectOptions = useMemo(() => {
    const names = new Set<string>();
    for (const task of scopedQueue) {
      if (task.projectName?.trim()) names.add(task.projectName);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [scopedQueue]);
  const actionableCount = useMemo(
    () => countActionableQueueItems(tasks, view, user?.id, role, cmFrame),
    [tasks, view, user?.id, role, cmFrame],
  );

  const showViewToggle = role === ROLES.ADMIN || role === ROLES.PM;
  const chEnabled = canProcessChQueue(role);
  const cmEnabled = canProcessCmQueue(role);

  const confirmRehandToCH = (task: MyTask) => {
    Modal.confirm({
      title: 'Đưa lại hàng chờ CH?',
      content: 'Task sẽ vào lại hàng chờ để các Creative Head nhận và giao CM.',
      okText: 'Đưa lại CH',
      cancelText: 'Quay lại',
      centered: true,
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
        state: { backTo: reviewBackTo, backLabel: 'Back to Creative queue' },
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

  const title = view === 'cm' ? 'Hàng chờ Creative Manager' : 'Hàng chờ Creative Head';
  const subtitle =
    view === 'cm'
      ? cmFrame === 'intake'
        ? 'Task nhận từ Creative Head / PM — chia task con (ít nhất 1 phần) rồi giao Staff.'
        : 'Task chờ giao / đã giao Staff — theo dõi hoàn thành và đánh giá.'
      : 'Nhận task từ PM, bổ sung brief nếu cần, rồi giao cho Creative Manager.';
  const showStaffAssignBoard = view === 'cm' && cmFrame === 'execution';

  const columns: ColumnsType<MyTask> = useMemo(
    () => [
      {
        title: 'Task',
        key: 'identity',
        width: 220,
        fixed: 'left',
        render: (_, record) => {
          // Parent “Đã chia nhỏ” already appears in Stage column — only badge children here.
          const splitChild = isSplitChildTask(record);
          const parentCode = splitChild ? inferParentTaskCodeFromSplit(record.taskCode) : null;
          return (
            <div className={styles.identityCell}>
              <Tooltip title={record.taskName}>
                <Link
                  to={buildMyTaskDetailPath(record.id)}
                  state={{ backTo: reviewBackTo, backLabel: 'Back to Creative queue' }}
                  className={styles.identityLink}
                  onClick={(event) => event.stopPropagation()}
                >
                  <span className={styles.identityCode}>{record.taskCode}</span>
                  <span className={styles.identityName}>{record.taskName}</span>
                </Link>
              </Tooltip>
              {splitChild ? (
                <span className={styles.identityBadges}>
                  <Tooltip
                    title={
                      parentCode
                        ? `${SPLIT_CHILD_BADGE_HINT} · Task cha: ${parentCode}`
                        : SPLIT_CHILD_BADGE_HINT
                    }
                  >
                    <Tag color="blue">{SPLIT_CHILD_BADGE_LABEL}</Tag>
                  </Tooltip>
                </span>
              ) : null}
              {record.projectName ? (
                <Tooltip title={record.projectName}>
                  <span className={styles.identityMeta}>{record.projectName}</span>
                </Tooltip>
              ) : null}
            </div>
          );
        },
      },
      {
        title: 'PM',
        key: 'pm',
        width: 120,
        ellipsis: true,
        render: (_, record) => renderPersonCell(record.projectManager?.name, 'pm'),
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
              <Tooltip title={`Deadline PM: ${pmLabel}`}>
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
        title: 'Ưu tiên',
        key: 'urgency',
        width: 88,
        render: (_, record) => (
          <ProjectUrgencyBadge urgency={resolveTaskUrgencyDisplay(record)} compact />
        ),
      },
      {
        title: 'CM',
        key: 'cm',
        width: 120,
        ellipsis: true,
        render: (_, record) => renderPersonCell(record.creativeManager?.name, 'cm'),
      },
      {
        title: 'Staff',
        key: 'staff',
        width: 130,
        ellipsis: true,
        render: (_, record) => {
          const label = pipelineAssigneeLabel(record, tasks);
          if (label === '—') return <span className={styles.personCell}>—</span>;
          const firstName = label.split(',')[0]?.trim() || label;
          return (
            <Tooltip title={label}>
              <span className={styles.personWithAvatar}>
                <RoleInitialsAvatar name={firstName} role="member" size={26} />
                <span className={styles.personName}>{label}</span>
              </span>
            </Tooltip>
          );
        },
      },
      {
        title: 'Brief',
        width: 80,
        render: (_, record) =>
          needsChBrief(record) ? (
            <StatusPill label="Thiếu" variant="pending" />
          ) : (
            <StatusPill label="Đủ" variant="completed" />
          ),
      },
      {
        title: 'Trạng thái',
        key: 'pipelineStage',
        width: 140,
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
                <Tooltip title="Trạng thái hoàn thành theo Staff (xác nhận / đánh giá)">
                  <span>TT hoàn thành</span>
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
                <Tooltip title="Task nguyên: SL đạt / SL giao. Task đã chia: số task con đã hoàn thành / tổng task con.">
                  <span>SL hoàn thành</span>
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
        width: 108,
        fixed: 'right',
        render: (_, record) => (
          <Button
            type="link"
            className={styles.actionLink}
            onClick={(event) => {
              event.stopPropagation();
              openTask(record);
            }}
          >
            {queueActionLabel(record, view, role, user?.id)}
          </Button>
        ),
      },
    ],
    [tasks, view, role, user?.id, showStaffAssignBoard, reviewBackTo],
  );

  const headReadOnly = !selected || !chEnabled || !isAwaitingCh(selected) || view !== 'ch';
  const managerReadOnly = !selected || !cmEnabled || !isAwaitingCm(selected) || view !== 'cm';

  return (
    <div className={styles.page}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          showViewToggle ? (
            <Segmented
              className={classNames(controlStyles.segmented, styles.viewToggle)}
              value={view}
              onChange={(value) => setView(value as CreativeQueueView)}
              options={[
                { label: 'Hàng chờ CH', value: 'ch' },
                { label: 'Hàng chờ CM', value: 'cm' },
              ]}
            />
          ) : null
        }
      />

      {view === 'cm' ? (
        <Segmented
          className={classNames(controlStyles.segmented, styles.cmFrameToggle)}
          value={cmFrame}
          onChange={(value) => setCmFrame(value as CreativeCmQueueFrame)}
          options={[
            { label: CREATIVE_CM_QUEUE_FRAME_LABELS.intake, value: 'intake' },
            { label: CREATIVE_CM_QUEUE_FRAME_LABELS.execution, value: 'execution' },
          ]}
        />
      ) : null}

      {actionableCount > 0 ? (
        <Alert
          className={styles.pageAlert}
          type="info"
          showIcon
          message={
            view === 'ch'
              ? chEnabled
                ? `${actionableCount} task cần xử lý và giao cho CM`
                : `${actionableCount} task CH đã trả về — đưa lại hàng chờ CH`
              : cmFrame === 'intake'
                ? `${actionableCount} task cần giao cho Staff`
                : `${actionableCount} task Staff chưa cập nhật`
          }
        />
      ) : null}

      <CardWrapper className={styles.listCard}>
        <CreativeQueueFilters
          filters={listFilters}
          visibility={filterVisibility}
          projectOptions={projectOptions}
          onChange={setListFilters}
          onReset={() => {
            setListFilters({ ...EMPTY_CREATIVE_QUEUE_FILTERS });
            setStaffAssignBucket(undefined);
          }}
        />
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
            isEmpty={!isLoading && queue.length === 0}
            emptyTitle="Chưa có task trong hàng chờ"
            emptyDescription={
              scopedQueue.length > 0 && queue.length === 0
                ? 'Không có task khớp bộ lọc hiện tại. Thử Reset filter hoặc bỏ chọn phân loại.'
                : view === 'ch'
                  ? 'Task Creative từ PM sẽ xuất hiện tại đây khi cần bạn xử lý.'
                  : cmFrame === 'intake'
                    ? 'Task Creative Head giao cho bạn sẽ xuất hiện tại đây.'
                    : 'Task chờ giao hoặc đã giao Staff sẽ xuất hiện tại đây.'
            }
          >
            <Table
              className={styles.table}
              rowKey="id"
              size="middle"
              pagination={false}
              tableLayout="fixed"
              scroll={{ x: showStaffAssignBoard ? 1400 : 1200 }}
              columns={columns}
              dataSource={queue}
              rowClassName={(record) => {
                if (isAwaitingCh(record) && needsChBrief(record)) return styles.rowNeedsBrief;
                if (isAwaitingCh(record)) return styles.rowHasBrief;
                return '';
              }}
              onRow={(record) => ({
                onClick: () => openTask(record),
              })}
            />
          </TableWrapper>
        </div>
      </CardWrapper>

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
      />
      <CreativeEditDrawer open={openEdit} task={openEdit ? selected : null} onClose={closeDrawer} />
    </div>
  );
}
