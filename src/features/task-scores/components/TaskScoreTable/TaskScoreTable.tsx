import { Button, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PAGINATION } from '@/config/constants';
import { getDepartmentLabel } from '@/features/departments/hooks/useDepartmentOptions';
import { CatalogEditIcon } from '@/features/titles/components/CatalogIcons';
import catalogStyles from '@/features/titles/styles/catalogList.module.scss';
import { getCatalogPagination } from '@/features/titles/utils/catalogPagination';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import type { TaskScoreGroupRecord } from '../../schemas/taskScoreGroup.schema';
import type { TaskScore } from '../../schemas/taskScore.schema';
import { resolveTaskType } from '../../utils/resolveTaskType';
import { TaskScoreGroupPill } from '../TaskScoreGroupPill/TaskScoreGroupPill';

interface TaskScoreTableProps {
  items: TaskScore[];
  groupByCode: Record<string, TaskScoreGroupRecord>;
  loading: boolean;
  onEdit: (item: TaskScore) => void;
  catalogLayout?: boolean;
  departmentLabelByCode?: Record<string, string>;
}

export function TaskScoreTable({
  items,
  groupByCode,
  loading,
  onEdit,
  catalogLayout = false,
  departmentLabelByCode,
}: TaskScoreTableProps) {
  const columns: ColumnsType<TaskScore> = catalogLayout
    ? [
        {
          title: 'Task type',
          key: 'taskType',
          ellipsis: true,
          render: (_, record) => record.name,
        },
        {
          title: 'Group',
          dataIndex: 'group',
          key: 'group',
          width: 180,
          render: (code: string) => groupByCode[code]?.label ?? code,
        },
        {
          title: 'Department',
          key: 'department',
          width: 160,
          render: (_, record) =>
            record.department ? (
              <span className={catalogStyles.tag}>
                {getDepartmentLabel(record.department, departmentLabelByCode)}
              </span>
            ) : (
              <span className={catalogStyles.primaryMeta}>—</span>
            ),
        },
        {
          title: 'Score',
          dataIndex: 'score',
          key: 'score',
          width: 100,
          align: 'right',
          render: (score: number) => (
            <span className={catalogStyles.countCell}>{score.toLocaleString('vi-VN')}</span>
          ),
        },
        {
          title: '',
          key: 'actions',
          width: 56,
          align: 'right',
          render: (_, record) => (
            <div className={catalogStyles.rowActions}>
              <Button
                type="text"
                size="small"
                icon={<CatalogEditIcon />}
                aria-label={`Edit ${record.name}`}
                className={catalogStyles.iconAction}
                onClick={() => onEdit(record)}
              />
            </div>
          ),
        },
      ]
    : [
        {
          title: 'Task type',
          key: 'taskType',
          width: 160,
          ellipsis: true,
          render: (_, record) => resolveTaskType(record.taskType, record.name),
        },
        {
          title: 'Task name',
          dataIndex: 'name',
          key: 'name',
          ellipsis: true,
        },
        {
          title: 'Score',
          dataIndex: 'score',
          key: 'score',
          width: 100,
          align: 'right',
          render: (score: number) => score.toLocaleString('vi-VN'),
        },
        {
          title: 'Group',
          dataIndex: 'group',
          key: 'group',
          width: 160,
          render: (code: string) => {
            const group = groupByCode[code];
            return group ? (
              <TaskScoreGroupPill label={group.label} colorKey={group.colorKey} />
            ) : (
              code
            );
          },
        },
        {
          title: 'Department',
          key: 'department',
          width: 130,
          render: (_, record) => {
            const department = record.department;
            return department ? getDepartmentLabel(department, departmentLabelByCode) : '—';
          },
        },
        {
          title: '',
          key: 'actions',
          width: 80,
          render: (_, record) => (
            <Button type="link" onClick={() => onEdit(record)}>
              Edit
            </Button>
          ),
        },
      ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && items.length === 0}
      emptyTitle="No tasks found"
      emptyDescription="Try adjusting your search or filters, or create a new task."
    >
      <Table
        className={catalogLayout ? catalogStyles.table : undefined}
        rowKey="id"
        columns={columns}
        dataSource={items}
        pagination={
          catalogLayout
            ? getCatalogPagination('task types', catalogStyles.pagination)
            : {
                defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
                showSizeChanger: {
                  getPopupContainer: () => document.body,
                },
                pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
                showTotal: (total) => `${total} tasks`,
              }
        }
      />
    </TableWrapper>
  );
}
