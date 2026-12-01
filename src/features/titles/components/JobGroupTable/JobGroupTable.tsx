import { Button, Table } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { PAGINATION } from '@/config/constants';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { useDeleteJobGroup } from '../../hooks/useDeleteJobGroup';
import type { JobGroup } from '../../schemas/title.schema';
import { getCatalogPagination } from '../../utils/catalogPagination';
import catalogStyles from '../../styles/catalogList.module.scss';

export type JobGroupTableRow = JobGroup & {
  titleCount?: number;
  departmentName?: string | null;
};

interface JobGroupTableProps {
  groups: JobGroupTableRow[];
  loading: boolean;
  catalogLayout?: boolean;
}

export function JobGroupTable({ groups, loading, catalogLayout = false }: JobGroupTableProps) {
  const { mutate: deleteGroup, isPending, variables: deletingId } = useDeleteJobGroup();

  const deleteColumn: ColumnsType<JobGroupTableRow>[number] = {
    title: '',
    key: 'actions',
    width: catalogLayout ? 56 : 72,
    align: 'right',
    render: (_, group) => (
      <div className={catalogLayout ? catalogStyles.rowActions : undefined}>
        <Button
          type="text"
          size="small"
          danger={!catalogLayout}
          icon={<DeleteOutlined />}
          aria-label={`Delete ${group.label}`}
          className={catalogLayout ? catalogStyles.iconAction : undefined}
          loading={isPending && deletingId === group.id}
          onClick={() =>
            openConfirmModal({
              title: `Delete "${group.label}"?`,
              content: 'Only groups with no job titles can be removed.',
              okText: 'Delete',
              cancelText: 'Cancel',
              tone: 'danger',
              onOk: () => deleteGroup(group.id),
            })
          }
        />
      </div>
    ),
  };

  const columns: ColumnsType<JobGroupTableRow> = catalogLayout
    ? [
        {
          title: 'Job title group',
          key: 'group',
          render: (_, record) => (
            <div className={catalogStyles.primaryCell}>
              <p className={catalogStyles.primaryLabel}>{record.label}</p>
              <p className={catalogStyles.primaryMeta}>{record.code}</p>
            </div>
          ),
        },
        {
          title: 'Department',
          key: 'department',
          width: 180,
          render: (_, record) =>
            record.departmentName || record.department ? (
              <span className={catalogStyles.tag}>
                {record.departmentName ?? record.department}
              </span>
            ) : (
              <span className={catalogStyles.primaryMeta}>—</span>
            ),
        },
        {
          title: 'Titles',
          key: 'titleCount',
          width: 120,
          align: 'right',
          render: (_, record) => (
            <span className={catalogStyles.countCell}>{record.titleCount ?? 0}</span>
          ),
        },
        deleteColumn,
      ]
    : [
        {
          title: 'Code',
          dataIndex: 'code',
          key: 'code',
          width: 160,
        },
        {
          title: 'Label',
          dataIndex: 'label',
          key: 'label',
        },
        {
          title: 'Department',
          key: 'department',
          width: 160,
          render: (_, record) => record.departmentName ?? record.department ?? '—',
        },
        deleteColumn,
      ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && groups.length === 0}
      emptyTitle="No job groups found"
      emptyDescription="Create a job group to classify employee titles."
    >
      <Table
        className={catalogLayout ? catalogStyles.table : undefined}
        rowKey="id"
        columns={columns}
        dataSource={groups}
        pagination={
          catalogLayout
            ? getCatalogPagination('job title groups', catalogStyles.pagination)
            : {
                defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
                showSizeChanger: {
                  getPopupContainer: () => document.body,
                },
                pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
                showTotal: (total) => `${total} job groups`,
              }
        }
      />
    </TableWrapper>
  );
}
