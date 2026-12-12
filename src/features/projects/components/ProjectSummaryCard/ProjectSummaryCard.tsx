import { useMemo, type ReactNode } from 'react';
import { Button, Dropdown, Tag, Tooltip } from 'antd';
import {
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  LayoutOutlined,
  InboxOutlined,
  MoreOutlined,
  PercentageOutlined,
  PlusOutlined,
  RollbackOutlined,
  StarOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { getDepartmentLabel } from '@/features/departments/hooks/useDepartmentOptions';
import { isSplitChildTask } from '@/features/tasks/utils/creativePipeline';
import { filterTasksAssignedToEmployee } from '@/features/tasks/utils/taskListVisibility';
import { useOvertimeList } from '@/features/overtime/hooks/useOvertime';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { ProjectStatusBadge } from '../ProjectStatusBadge/ProjectStatusBadge';
import { useProjectTasks } from '../../hooks/useProjectTasks';
import {
  DEPARTMENT_LABELS,
  PROJECT_DETAIL_STAT_LABELS,
  PROJECT_DETAIL_TYPE_QUANTITY_HINT,
  PROJECT_TABLE_COLUMN_HEADERS,
  PROJECT_URGENCY_STYLES,
} from '../../constants';
import { deleteProjectConfirmDescription } from '../../utils/projectConfirm';
import { canEditProjectMeta } from '../../utils/projectEditAuth';
import { resolveProjectDetailStats } from '../../utils/projectProgress';
import { resolveProjectUrgencyDisplay } from '../../utils/resolveProjectUrgencyDisplay';
import type { EvaluationLevel, Project, ProjectDepartment } from '../../schemas/project.schema';
import styles from './ProjectSummaryCard.module.scss';

interface ProjectSummaryCardProps {
  project: Project;
  onEdit?: () => void;
  onEvaluate?: () => void;
  onUpdateStatus?: () => void;
  onArchive?: () => void;
  onUnarchive?: () => void;
  onDelete?: () => void;
  onCreateTask?: () => void;
  isDeleting?: boolean;
  isArchiving?: boolean;
  isUnarchiving?: boolean;
}

const DETAIL_URGENCY_LABELS: Record<string, string> = {
  red: 'High',
  orange: 'Medium',
  yellow: 'Pending feedback',
  cyan: 'Pending brief',
  purple: 'Freelancer',
  green: 'Low',
  gray: 'Closed',
};

function formatRemainingDays(endDate: string): string {
  const end = dayjs(endDate).startOf('day');
  const today = dayjs().startOf('day');
  if (!end.isValid()) return '—';
  const days = end.diff(today, 'day');
  if (days > 0) return `${days} days left`;
  if (days === 0) return 'Due today';
  return `${Math.abs(days)} days overdue`;
}

function formatDepartment(code: string): string {
  const fromCatalog = getDepartmentLabel(code);
  if (fromCatalog) return fromCatalog;
  if (code in DEPARTMENT_LABELS) {
    return DEPARTMENT_LABELS[code as ProjectDepartment];
  }
  return code;
}

function LevelChip({ label, hot }: { label: string; hot?: boolean }) {
  return <span className={`${styles.levelChip} ${hot ? styles.levelChipHot : ''}`}>{label}</span>;
}

export function ProjectSummaryCard({
  project,
  onEdit,
  onEvaluate,
  onUpdateStatus,
  onArchive,
  onUnarchive,
  onDelete,
  onCreateTask,
  isDeleting = false,
  isArchiving = false,
  isUnarchiving = false,
}: ProjectSummaryCardProps) {
  const { can, role } = usePermission();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const canEdit =
    (can('EDIT_PROJECT') || can('EDIT_TRACKER_PROJECT')) &&
    canEditProjectMeta(project, role, userId);
  const canEvaluate = Boolean(onEvaluate) && can('EVALUATE_PROJECT') && !project.archivedAt;
  const canUpdateStatus = Boolean(onUpdateStatus) && canEdit && !project.archivedAt;
  const canArchive = can('ARCHIVE_PROJECT');
  const canDelete = can('DELETE_PROJECT');
  const canCreateTask = Boolean(onCreateTask) && can('CREATE_TASK') && !project.archivedAt;
  const canRequestOt = can('REQUEST_OT');
  const canViewAllTasks = can('VIEW_ALL_TASKS');
  const isArchived = Boolean(project.archivedAt);
  const showHeadEvaluation = role !== ROLES.EMPLOYEE;
  const evaluationScore = project.evaluation?.trim() ?? '';
  const evaluationNote = project.note?.trim() ?? '';

  const { data: taskList } = useProjectTasks(project.name);
  const { data: overtimeRows = [] } = useOvertimeList({ projectId: project.id }, canRequestOt);
  const visibleTasks = useMemo(
    () => filterTasksAssignedToEmployee(taskList?.items ?? [], role, userId),
    [taskList?.items, role, userId],
  );

  const stats = useMemo(
    () => resolveProjectDetailStats(project, canViewAllTasks ? visibleTasks : undefined),
    [canViewAllTasks, project, visibleTasks],
  );

  const taskBreakdown = useMemo(() => {
    const parents = visibleTasks.filter((task) => !isSplitChildTask(task)).length;
    const children = visibleTasks.filter((task) => isSplitChildTask(task)).length;
    return { parents, children };
  }, [visibleTasks]);

  const otHours = useMemo(
    () => overtimeRows.reduce((sum, row) => sum + (row.estimatedHours ?? 0), 0),
    [overtimeRows],
  );
  const otPending = overtimeRows.filter((row) => row.status === 'pending').length;

  const urgencyColor = resolveProjectUrgencyDisplay(project);
  const urgencyLabel =
    DETAIL_URGENCY_LABELS[urgencyColor] ?? PROJECT_URGENCY_STYLES[urgencyColor]?.label;

  const formatQty = (value: number) =>
    new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value);

  const subtitle = [
    project.code,
    project.client?.name ? `Client · ${project.client.name}` : null,
    `Dept · ${formatDepartment(project.department)}`,
    `${dayjs(project.startDate).format('DD/MM')} – ${dayjs(project.endDate).format(DATE_FORMAT)}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const moreItems = [
    canArchive && !isArchived && onArchive
      ? {
          key: 'archive',
          icon: <InboxOutlined />,
          label: 'Archive',
          onClick: () =>
            openConfirmModal({
              title: `Archive project ${project.name}?`,
              content:
                project.status === 'finish' || project.status === 'cancel'
                  ? 'The project moves to Archived. You can restore it later.'
                  : 'This project is still active. You can archive it now and restore it later.',
              okText: 'Archive',
              cancelText: 'Cancel',
              tone: 'default',
              onOk: onArchive,
            }),
        }
      : null,
    canArchive && isArchived && onUnarchive
      ? {
          key: 'unarchive',
          icon: <RollbackOutlined />,
          label: 'Restore',
          onClick: () =>
            openConfirmModal({
              title: `Restore project ${project.name}?`,
              content: 'The project returns to the active Projects list.',
              okText: 'Restore',
              cancelText: 'Cancel',
              tone: 'default',
              onOk: onUnarchive,
            }),
        }
      : null,
    canDelete && onDelete
      ? {
          key: 'delete',
          icon: <DeleteOutlined />,
          label: 'Delete project',
          danger: true,
          onClick: () =>
            openConfirmModal({
              title: `Delete project ${project.name}?`,
              content: deleteProjectConfirmDescription({
                ...project,
                taskCount: stats.taskCount,
              }),
              okText: 'Delete project',
              cancelText: 'Cancel',
              tone: 'danger',
              onOk: onDelete,
            }),
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    icon: ReactNode;
    label: string;
    danger?: boolean;
    onClick: () => void;
  }>;

  return (
    <section>
      <div className={styles.hero}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <h1 className={styles.name}>{project.name}</h1>
            {isArchived ? <Tag>Archived</Tag> : null}
            <ProjectStatusBadge status={project.status} />
            {project.status !== 'finish' && project.status !== 'cancel' ? (
              <Tag
                color={
                  urgencyColor === 'red'
                    ? 'red'
                    : urgencyColor === 'orange'
                      ? 'orange'
                      : urgencyColor === 'yellow'
                        ? 'gold'
                        : urgencyColor === 'green'
                          ? 'green'
                          : 'default'
                }
              >
                {urgencyLabel}
              </Tag>
            ) : null}
            {showHeadEvaluation && evaluationScore ? (
              <Tag color="blue">{`Evaluation ${evaluationScore}`}</Tag>
            ) : null}
          </div>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>

        <div className={styles.actions}>
          {/* TEMP: Milestones CTA hidden — re-enable when the flow is ready. */}
          {canUpdateStatus ? (
            <Button
              icon={<SyncOutlined />}
              onClick={onUpdateStatus}
              className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
            >
              Update status
            </Button>
          ) : null}
          {canEvaluate ? (
            <Button
              icon={<StarOutlined />}
              onClick={onEvaluate}
              className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
            >
              Evaluate
            </Button>
          ) : null}
          {canEdit && onEdit && !isArchived ? (
            <Button
              icon={<EditOutlined />}
              onClick={onEdit}
              className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
            >
              Edit project
            </Button>
          ) : null}
          {canCreateTask ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={onCreateTask}
              className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
            >
              Create task
            </Button>
          ) : null}
          {moreItems.length > 0 ? (
            <Dropdown
              menu={{
                items: moreItems.map((item) => ({
                  key: item.key,
                  icon: item.icon,
                  label: item.label,
                  danger: item.danger,
                  disabled:
                    (item.key === 'delete' && isDeleting) ||
                    (item.key === 'archive' && isArchiving) ||
                    (item.key === 'unarchive' && isUnarchiving),
                  onClick: item.onClick,
                })),
              }}
              trigger={['click']}
            >
              <Button
                icon={<MoreOutlined />}
                aria-label="More actions"
                className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
              />
            </Dropdown>
          ) : null}
        </div>
      </div>

      <div className={styles.cards}>
        <article className={styles.infoCard}>
          <p className={styles.cardTitle}>Details</p>
          <div className={styles.cardRows}>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Client</p>
              <p className={styles.metaValue}>{project.client.name}</p>
            </div>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Project code</p>
              <p className={styles.metaValue}>{project.code}</p>
            </div>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Department</p>
              <p className={styles.metaValue}>{formatDepartment(project.department)}</p>
            </div>
          </div>
        </article>

        <article className={styles.infoCard}>
          <p className={styles.cardTitle}>People</p>
          <div className={`${styles.cardRows} ${styles.cardRowsTight}`}>
            <div className={`${styles.metaItem} ${styles.metaItemCenter}`}>
              <p className={styles.metaLabel}>Project Manager</p>
              <p className={styles.metaValue}>
                <span className={styles.personRow}>
                  <RoleInitialsAvatar name={project.pm.name} role="pm" size={24} />
                  <UserNameLink name={project.pm.name} userId={project.pm.userId} />
                </span>
              </p>
            </div>
            <div className={`${styles.metaItem} ${styles.metaItemCenter}`}>
              <p className={styles.metaLabel}>Head</p>
              <p className={styles.metaValue}>
                <span className={styles.personRow}>
                  <RoleInitialsAvatar name={project.departmentHead.name} role="member" size={24} />
                  <UserNameLink
                    name={project.departmentHead.name}
                    userId={project.departmentHead.userId}
                  />
                </span>
              </p>
            </div>
            <div className={`${styles.metaItem} ${styles.metaItemCenter}`}>
              <p className={styles.metaLabel}>Sales</p>
              <p className={styles.metaValue}>{project.salesName?.trim() || '—'}</p>
            </div>
          </div>
        </article>

        <article className={styles.infoCard}>
          <p className={styles.cardTitle}>Schedule</p>
          <div className={styles.cardRows}>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Start</p>
              <p className={styles.metaValue}>{dayjs(project.startDate).format(DATE_FORMAT)}</p>
            </div>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>End</p>
              <p className={styles.metaValue}>{dayjs(project.endDate).format(DATE_FORMAT)}</p>
            </div>
            <div className={styles.metaItem}>
              <p className={styles.metaLabel}>Remaining</p>
              <p className={styles.metaValue}>{formatRemainingDays(project.endDate)}</p>
            </div>
            {isArchived && project.archivedAt ? (
              <div className={styles.metaItem}>
                <p className={styles.metaLabel}>Archived</p>
                <p className={styles.metaValue}>{dayjs(project.archivedAt).format(DATE_FORMAT)}</p>
              </div>
            ) : null}
          </div>
        </article>
      </div>

      <article className={styles.briefCard}>
        <div className={styles.briefHead}>
          <p className={styles.briefTitle}>Brief & difficulty</p>
          <LevelChip label={`Level ${project.projectLevel as EvaluationLevel}`} />
          <LevelChip label={`Volume ${project.volume}`} />
          <LevelChip label={`Nature ${project.nature}`} />
          <LevelChip label={`Time ${project.time}`} hot={project.time >= 5} />
        </div>
        <p className={`${styles.briefText} ${project.brief.trim() ? '' : styles.briefEmpty}`}>
          {project.brief.trim() || 'No brief yet'}
        </p>
      </article>

      {showHeadEvaluation ? (
        <article className={styles.briefCard}>
          <div className={styles.briefHead}>
            <p className={styles.briefTitle}>Head evaluation</p>
          </div>
          {evaluationScore || evaluationNote ? (
            <div className={styles.cardRows}>
              <div className={styles.metaItem}>
                <p className={styles.metaLabel}>{PROJECT_TABLE_COLUMN_HEADERS.evaluation}</p>
                <p className={styles.metaValue}>{evaluationScore || '—'}</p>
              </div>
              <div className={styles.metaItem}>
                <p className={styles.metaLabel}>{PROJECT_TABLE_COLUMN_HEADERS.note}</p>
                <p
                  className={`${styles.metaValue} ${evaluationNote ? styles.evaluationNote : styles.briefEmpty}`}
                >
                  {evaluationNote || '—'}
                </p>
              </div>
            </div>
          ) : (
            <p className={`${styles.briefText} ${styles.briefEmpty}`}>No evaluation yet</p>
          )}
        </article>
      ) : null}

      <div className={styles.metrics}>
        <article className={styles.metricCard}>
          <div className={styles.metricTop}>
            <span className={`${styles.metricIcon} ${styles.metricIconTasks}`} aria-hidden>
              <FileTextOutlined />
            </span>
            <p className={styles.metricLabel}>{PROJECT_DETAIL_STAT_LABELS.tasks}</p>
          </div>
          <p className={styles.metricValue}>{stats.taskCount}</p>
          <p className={styles.metricHint}>
            {`${taskBreakdown.parents} parent${taskBreakdown.parents === 1 ? '' : 's'} · ${taskBreakdown.children} subtask${taskBreakdown.children === 1 ? '' : 's'}`}
          </p>
        </article>

        {stats.quantityByType.map((row) => {
          const isSlides = row.name.toLowerCase() === 'slides';
          const valueLabel =
            isSlides && project.plannedSlides != null && project.plannedSlides > 0
              ? `${formatQty(row.quantity)} / ${formatQty(project.plannedSlides)}`
              : formatQty(row.quantity);
          return (
            <article className={styles.metricCard} key={row.name.toLowerCase()}>
              <div className={styles.metricTop}>
                <span className={`${styles.metricIcon} ${styles.metricIconType}`} aria-hidden>
                  <LayoutOutlined />
                </span>
                <p className={styles.metricLabel}>{row.name}</p>
              </div>
              <Tooltip title={`${PROJECT_DETAIL_TYPE_QUANTITY_HINT}: ${row.name}`}>
                <p className={styles.metricValue}>{valueLabel}</p>
              </Tooltip>
            </article>
          );
        })}

        <article className={styles.metricCard}>
          <div className={styles.metricTop}>
            <span className={`${styles.metricIcon} ${styles.metricIconCompletion}`} aria-hidden>
              <PercentageOutlined />
            </span>
            <p className={styles.metricLabel}>{PROJECT_DETAIL_STAT_LABELS.completion}</p>
          </div>
          <p className={styles.metricValue}>{Math.round(stats.averageCompletionPercent)}%</p>
          <p className={styles.metricHint}>Avg. of evaluated tasks</p>
        </article>

        <article className={styles.metricCard}>
          <div className={styles.metricTop}>
            <span className={`${styles.metricIcon} ${styles.metricIconOt}`} aria-hidden>
              <ClockCircleOutlined />
            </span>
            <p className={styles.metricLabel}>OT hours</p>
          </div>
          <p className={styles.metricValue}>
            {canRequestOt ? `${Math.round(otHours * 10) / 10}h` : '—'}
          </p>
          <p className={styles.metricHint}>
            {canRequestOt
              ? otPending > 0
                ? `${otPending} pending`
                : overtimeRows.length > 0
                  ? `${overtimeRows.length} request${overtimeRows.length === 1 ? '' : 's'}`
                  : 'No OT yet'
              : 'OT view not permitted'}
          </p>
        </article>
      </div>
    </section>
  );
}
