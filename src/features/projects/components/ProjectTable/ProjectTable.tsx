import { Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useQueries } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { DATE_FORMAT } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { clientNoteApi } from '@/features/client-notes/api';
import { clientNotesQueryKey } from '@/features/client-notes/hooks/useClientNotes';
import { ProjectNameLink } from '@/shared/ui/ProjectNameLink/ProjectNameLink';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { PAGE_SIZE_STORAGE_KEYS, usePersistedPageSize } from '@/shared/hooks/usePersistedPageSize';
import { usePermission } from '@/shared/hooks/usePermission';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { CompletionProgressCell } from '@/shared/ui/CompletionProgressCell/CompletionProgressCell';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { EvaluationLevelBadge } from '../EvaluationLevelBadge/EvaluationLevelBadge';
import { ProjectStatusBadge } from '../ProjectStatusBadge/ProjectStatusBadge';
import { ProjectRowActions } from '../ProjectRowActions/ProjectRowActions';
import { canEditProjectMeta } from '../../utils/projectEditAuth';
import {
  PROJECT_EVALUATION_COLUMN_HEADERS,
  PROJECT_TABLE_COLUMN_HEADERS,
  PROJECTS_PAGE_SIZE,
  PROJECTS_PAGE_SIZE_OPTIONS,
} from '../../constants';
import { DepartmentBadge } from '../DepartmentBadge/DepartmentBadge';
import { ProjectUrgencyBadge } from '../ProjectUrgencyBadge/ProjectUrgencyBadge';
import { ProjectUrgencyColumnTitle } from '../ProjectUrgencyHelpTooltip/ProjectUrgencyHelpTooltip';
import { ProjectMembersCell } from '../ProjectMembersCell/ProjectMembersCell';
import { ProjectClientNotesCell } from '../ProjectClientNotesCell/ProjectClientNotesCell';
import {
  PROJECT_DEPARTMENTS,
  PROJECT_STATUSES,
  PROJECT_URGENCY_COLORS,
  type EvaluationLevel,
  type Project,
} from '../../schemas/project.schema';
import { PROJECT_ROW_ACTIONS_WIDTH } from '../../utils/projectActionsWidth';
import { deleteProjectConfirmDescription } from '../../utils/projectConfirm';
import { resolveProjectUrgencyDisplay } from '../../utils/resolveProjectUrgencyDisplay';
import styles from './ProjectTable.module.scss';

const compareText = (a: string, b: string) => a.localeCompare(b, 'vi');

const compareNumber = (a: number, b: number) => a - b;

const compareEnumIndex = <T extends string>(values: readonly T[], a: T, b: T) =>
  values.indexOf(a) - values.indexOf(b);

const compareDate = (a: string, b: string) => dayjs(a).unix() - dayjs(b).unix();

const compareOptionalDate = (a?: string, b?: string) => {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return compareDate(a, b);
};

const compareMembers = (a: Project, b: Project) =>
  compareText(
    a.members.map((member) => member.name).join(', '),
    b.members.map((member) => member.name).join(', '),
  );

const archiveConfirmDescription = (project: Project): string => {
  if (project.status === 'finish' || project.status === 'cancel') {
    return 'The project will move to the archived list. You can restore it later.';
  }
  return 'This project is not completed or cancelled yet. You can still archive and restore it later.';
};

interface ProjectTableProps {
  projects: Project[];
  loading: boolean;
  total: number;
  /** When true, shows unarchive instead of archive and hides day-to-day edit actions. */
  archivedView?: boolean;
  onUpdateStatus?: (project: Project) => void;
  onEdit?: (project: Project) => void;
  onEvaluate?: (project: Project) => void;
  onArchive?: (project: Project) => void;
  onUnarchive?: (project: Project) => void;
  onDelete?: (project: Project) => void;
  deletingProjectId?: string | null;
  archivingProjectId?: string | null;
  unarchivingProjectId?: string | null;
}

const renderLevel = (level: EvaluationLevel) => <EvaluationLevelBadge level={level} />;

const renderText = (value: string) => {
  if (!value) return <span className={styles.empty}>—</span>;
  return (
    <Tooltip title={value}>
      <span className={styles.truncate}>{value}</span>
    </Tooltip>
  );
};

/** Figma "07/10 – 12/10/2026" when same year; otherwise full DATE_FORMAT range. */
const formatScheduleRange = (startDate: string, endDate: string): string => {
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  if (!start.isValid() || !end.isValid()) return '—';
  if (start.year() === end.year()) {
    return `${start.format('DD/MM')} – ${end.format('DD/MM/YYYY')}`;
  }
  return `${start.format(DATE_FORMAT)} – ${end.format(DATE_FORMAT)}`;
};

const formatScheduleDuration = (startDate: string, endDate: string): string | null => {
  const start = dayjs(startDate).startOf('day');
  const end = dayjs(endDate).startOf('day');
  if (!start.isValid() || !end.isValid()) return null;
  const days = end.diff(start, 'day') + 1;
  if (days < 1) return null;
  return `${days} days`;
};

export function ProjectTable({
  projects,
  loading,
  total,
  archivedView = false,
  onUpdateStatus,
  onEdit,
  onEvaluate,
  onArchive,
  onUnarchive,
  onDelete,
  deletingProjectId = null,
  archivingProjectId = null,
  unarchivingProjectId = null,
}: ProjectTableProps) {
  const { can, role } = usePermission();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const [pageSize, setPageSize] = usePersistedPageSize(
    PAGE_SIZE_STORAGE_KEYS.projects,
    PROJECTS_PAGE_SIZE_OPTIONS,
    PROJECTS_PAGE_SIZE,
  );
  const canEdit = (can('EDIT_PROJECT') || can('EDIT_TRACKER_PROJECT')) && !archivedView;
  const canShowEvaluate = can('EVALUATE_PROJECT') && !archivedView;
  const canArchive = can('ARCHIVE_PROJECT');
  const canDelete = can('DELETE_PROJECT');
  const canEditMeta = (project: Project) => canEdit && canEditProjectMeta(project, role, userId);
  /** Employee list: hide Level / Đánh giá / difficulty; show Client notes instead. */
  const isEmployeeList = role === ROLES.EMPLOYEE;
  const showOpsEvaluationColumns = !isEmployeeList;
  const showClientNotesColumn = isEmployeeList;
  const uniqueClientIdsForNotes = useMemo(() => {
    if (!showClientNotesColumn) return [] as string[];
    return [
      ...new Set(
        projects.map((project) => project.client?.id).filter((id): id is string => Boolean(id)),
      ),
    ];
  }, [projects, showClientNotesColumn]);
  // Warm react-query cache once per unique client (cells share the same keys).
  useQueries({
    queries: uniqueClientIdsForNotes.map((clientId) => ({
      queryKey: clientNotesQueryKey(clientId),
      queryFn: () => clientNoteApi.getList(clientId),
      staleTime: 30_000,
    })),
  });
  // Base width accounts for merged Dự án + Thời gian cells (drops separate client/endDate cols).
  const scrollX =
    (showOpsEvaluationColumns ? 3000 : 3000 - 110 - 120 - 110 - 110 - 110 - 200 + 200) +
    PROJECT_ROW_ACTIONS_WIDTH;
  const emptyTitle = archivedView ? 'No archived projects' : 'No projects found';
  const emptyDescription = archivedView
    ? 'Archived projects will appear here.'
    : 'Try adjusting search or filters.';

  const columns: ColumnsType<Project> = [
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.project,
      key: 'project',
      width: 220,
      sorter: (a, b) => compareText(a.name, b.name),
      render: (_, record) => (
        <div className={styles.projectCell}>
          <ProjectNameLink
            name={record.name}
            projectId={record.id}
            className={styles.projectName}
            emptyClassName={styles.empty}
          />
          {record.client?.name ? (
            <span className={styles.projectClient}>{record.client.name}</span>
          ) : null}
        </div>
      ),
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.schedule,
      key: 'schedule',
      width: 150,
      sorter: (a, b) => compareDate(a.startDate, b.startDate),
      render: (_, record) => {
        const duration = formatScheduleDuration(record.startDate, record.endDate);
        return (
          <div className={styles.scheduleCell}>
            <span className={styles.scheduleRange}>
              {formatScheduleRange(record.startDate, record.endDate)}
            </span>
            {duration ? <span className={styles.scheduleDuration}>{duration}</span> : null}
          </div>
        );
      },
    },
    {
      title: <ProjectUrgencyColumnTitle />,
      dataIndex: 'urgency',
      key: 'urgency',
      width: 135,
      sorter: (a, b) =>
        compareEnumIndex(
          PROJECT_URGENCY_COLORS,
          resolveProjectUrgencyDisplay(a),
          resolveProjectUrgencyDisplay(b),
        ),
      showSorterTooltip: false,
      render: (_: Project['urgency'], record) => (
        <ProjectUrgencyBadge urgency={resolveProjectUrgencyDisplay(record)} />
      ),
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.pmName,
      key: 'pmName',
      width: 170,
      sorter: (a, b) => compareText(a.pm.name, b.pm.name),
      render: (_, record) => (
        <UserNameLink name={record.pm.name} userId={record.pm.userId} showAvatar avatarRole="pm" />
      ),
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.members,
      key: 'members',
      width: 140,
      sorter: compareMembers,
      render: (_, record) => (
        <ProjectMembersCell members={record.members} emptyClassName={styles.empty} />
      ),
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.completion,
      dataIndex: 'completionPercent',
      key: 'completionPercent',
      width: 180,
      sorter: (a, b) => compareNumber(a.completionPercent, b.completionPercent),
      render: (percent: number, record) => (
        <CompletionProgressCell
          percent={percent}
          tone="neutral"
          detail={
            typeof record.totalSlides === 'number' ? `${record.totalSlides} slides` : undefined
          }
        />
      ),
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.status,
      dataIndex: 'status',
      key: 'status',
      width: 130,
      sorter: (a, b) => compareEnumIndex(PROJECT_STATUSES, a.status, b.status),
      render: (status: Project['status']) => <ProjectStatusBadge status={status} />,
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.department,
      dataIndex: 'department',
      key: 'department',
      width: 130,
      sorter: (a, b) => compareEnumIndex(PROJECT_DEPARTMENTS, a.department, b.department),
      render: (department: Project['department']) => <DepartmentBadge department={department} />,
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.tasks,
      dataIndex: 'taskCount',
      key: 'taskCount',
      width: 90,
      align: 'right',
      sorter: (a, b) => compareNumber(a.taskCount, b.taskCount),
    },
    ...(showOpsEvaluationColumns
      ? [
          {
            title: PROJECT_TABLE_COLUMN_HEADERS.level,
            dataIndex: 'projectLevel',
            key: 'projectLevel',
            width: 110,
            align: 'center' as const,
            sorter: (a: Project, b: Project) => compareNumber(a.projectLevel, b.projectLevel),
            render: (level: EvaluationLevel) => renderLevel(level),
          },
        ]
      : []),
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.headName,
      key: 'departmentHeadName',
      width: 150,
      sorter: (a, b) => compareText(a.departmentHead.name, b.departmentHead.name),
      render: (_, record) => (
        <UserNameLink name={record.departmentHead.name} userId={record.departmentHead.userId} />
      ),
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.brief,
      dataIndex: 'brief',
      key: 'brief',
      width: 200,
      ellipsis: true,
      sorter: (a, b) => compareText(a.brief, b.brief),
      render: renderText,
    },
    ...(showOpsEvaluationColumns
      ? [
          {
            title: PROJECT_EVALUATION_COLUMN_HEADERS.volume,
            dataIndex: 'volume',
            key: 'volume',
            width: 110,
            sorter: (a: Project, b: Project) => compareNumber(a.volume, b.volume),
            render: renderLevel,
          },
          {
            title: PROJECT_EVALUATION_COLUMN_HEADERS.nature,
            dataIndex: 'nature',
            key: 'nature',
            width: 110,
            sorter: (a: Project, b: Project) => compareNumber(a.nature, b.nature),
            render: renderLevel,
          },
          {
            title: PROJECT_EVALUATION_COLUMN_HEADERS.time,
            dataIndex: 'time',
            key: 'time',
            width: 110,
            sorter: (a: Project, b: Project) => compareNumber(a.time, b.time),
            render: renderLevel,
          },
          {
            title: PROJECT_EVALUATION_COLUMN_HEADERS.additionalFactors,
            dataIndex: 'additionalFactors',
            key: 'additionalFactors',
            width: 200,
            ellipsis: true,
            sorter: (a: Project, b: Project) =>
              compareText(a.additionalFactors, b.additionalFactors),
            render: renderText,
          },
        ]
      : []),
    ...(showClientNotesColumn
      ? [
          {
            title: PROJECT_TABLE_COLUMN_HEADERS.clientNotes,
            key: 'clientNotes',
            width: 200,
            ellipsis: true,
            render: (_: unknown, record: Project) => (
              <ProjectClientNotesCell clientId={record.client?.id} projectId={record.id} />
            ),
          },
        ]
      : []),
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.slides,
      dataIndex: 'totalSlides',
      key: 'totalSlides',
      width: 80,
      align: 'right',
      sorter: (a, b) => compareNumber(a.totalSlides, b.totalSlides),
    },
    ...(showOpsEvaluationColumns
      ? [
          {
            title: PROJECT_TABLE_COLUMN_HEADERS.evaluation,
            dataIndex: 'evaluation',
            key: 'evaluation',
            width: 120,
            sorter: (a: Project, b: Project) => compareText(a.evaluation, b.evaluation),
            render: renderText,
          },
        ]
      : []),
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.note,
      dataIndex: 'note',
      key: 'note',
      width: 160,
      ellipsis: true,
      sorter: (a, b) => compareText(a.note, b.note),
      render: renderText,
    },
    {
      title: PROJECT_TABLE_COLUMN_HEADERS.finishedDate,
      dataIndex: 'finishedDate',
      key: 'finishedDate',
      width: 140,
      sorter: (a, b) => compareOptionalDate(a.finishedDate, b.finishedDate),
      render: (date?: string) =>
        date ? dayjs(date).format(DATE_FORMAT) : <span className={styles.empty}>—</span>,
    },
    {
      title: '',
      key: 'actions',
      width: PROJECT_ROW_ACTIONS_WIDTH,
      render: (_, record) => {
        const busyId = deletingProjectId ?? archivingProjectId ?? unarchivingProjectId ?? null;
        const canMeta = canEditMeta(record);

        return (
          <div className={styles.actions}>
            <ProjectRowActions
              project={record}
              busyProjectId={busyId}
              showEdit={canMeta && Boolean(onEdit)}
              showEvaluate={canShowEvaluate && Boolean(onEvaluate)}
              showUpdateStatus={canMeta && Boolean(onUpdateStatus)}
              showArchive={canArchive && !archivedView && Boolean(onArchive)}
              showUnarchive={canArchive && archivedView && Boolean(onUnarchive)}
              showDelete={canDelete && Boolean(onDelete)}
              archiveConfirmDescription={archiveConfirmDescription(record)}
              deleteConfirmDescription={deleteProjectConfirmDescription(record)}
              onEdit={onEdit}
              onEvaluate={onEvaluate}
              onUpdateStatus={onUpdateStatus}
              onArchive={onArchive}
              onUnarchive={onUnarchive}
              onDelete={onDelete}
            />
          </div>
        );
      },
    },
  ];

  return (
    <TableWrapper
      className={styles.tableShell}
      loading={loading}
      isEmpty={!loading && projects.length === 0}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
    >
      <Table
        className={styles.table}
        rowKey="id"
        columns={columns}
        dataSource={projects}
        scroll={{ x: scrollX }}
        pagination={{
          pageSize,
          total,
          showSizeChanger: { showSearch: false },
          pageSizeOptions: [...PROJECTS_PAGE_SIZE_OPTIONS],
          showTotal: (count, range) => `Showing ${range[0]}-${range[1]} of ${count} projects`,
          onChange: (_page, size) => {
            if (size !== pageSize) setPageSize(size);
          },
        }}
      />
    </TableWrapper>
  );
}
