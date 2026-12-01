import { Button, Table } from 'antd';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { PAGINATION } from '@/config/constants';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { CatalogEditIcon } from '@/features/titles/components/CatalogIcons';
import catalogStyles from '@/features/titles/styles/catalogList.module.scss';
import { getCatalogPagination } from '@/features/titles/utils/catalogPagination';
import { useDeleteDepartment } from '../../hooks/useDeleteDepartment';
import type { Department } from '../../schemas/department.schema';

interface DepartmentTableProps {
  departments: Department[];
  loading: boolean;
  onEdit: (department: Department) => void;
  catalogLayout?: boolean;
}

export function DepartmentTable({
  departments,
  loading,
  onEdit,
  catalogLayout = false,
}: DepartmentTableProps) {
  const { mutate: deleteDepartment, isPending, variables: deletingId } = useDeleteDepartment();

  const actionsColumn: ColumnsType<Department>[number] = {
    title: '',
    key: 'actions',
    width: 96,
    align: catalogLayout ? 'right' : 'center',
    render: (_, department) => (
      <div
        className={catalogLayout ? catalogStyles.rowActions : undefined}
        style={catalogLayout ? undefined : { display: 'flex', justifyContent: 'center', gap: 4 }}
      >
        <Button
          type="text"
          size="small"
          icon={catalogLayout ? <CatalogEditIcon /> : <EditOutlined />}
          aria-label={`Edit ${department.name}`}
          className={catalogLayout ? catalogStyles.iconAction : undefined}
          onClick={() => onEdit(department)}
        />
        <Button
          type="text"
          size="small"
          danger={!catalogLayout}
          icon={<DeleteOutlined />}
          aria-label={`Delete ${department.name}`}
          className={catalogLayout ? catalogStyles.iconAction : undefined}
          loading={isPending && deletingId === department.id}
          onClick={() =>
            openConfirmModal({
              title: `Delete "${department.name}"?`,
              content: 'Only unused departments can be removed.',
              okText: 'Delete',
              cancelText: 'Cancel',
              tone: 'danger',
              onOk: () => deleteDepartment(department.id),
            })
          }
        />
      </div>
    ),
  };

  const columns: ColumnsType<Department> = catalogLayout
    ? [
        {
          title: 'Department',
          key: 'department',
          render: (_, record) => (
            <div className={catalogStyles.primaryCell}>
              <p className={catalogStyles.primaryLabel}>{record.name}</p>
              <p className={catalogStyles.primaryMeta}>{record.code}</p>
            </div>
          ),
        },
        {
          title: 'Description',
          dataIndex: 'description',
          key: 'description',
          ellipsis: true,
          render: (value: string) => value || '—',
        },
        {
          title: 'Staff',
          key: 'staffCount',
          width: 100,
          align: 'right',
          render: (_, record) => (
            <span className={catalogStyles.countCell}>{record.staffCount ?? 0}</span>
          ),
        },
        actionsColumn,
      ]
    : [
        {
          title: 'Code',
          dataIndex: 'code',
          key: 'code',
          width: 140,
        },
        {
          title: 'Name',
          dataIndex: 'name',
          key: 'name',
          width: 180,
        },
        {
          title: 'Description',
          dataIndex: 'description',
          key: 'description',
          ellipsis: true,
          render: (value: string) => value || '—',
        },
        actionsColumn,
      ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && departments.length === 0}
      emptyTitle="No departments found"
      emptyDescription="Create a department to use on tasks and task groups."
    >
      <Table
        className={catalogLayout ? catalogStyles.table : undefined}
        rowKey="id"
        columns={columns}
        dataSource={departments}
        pagination={
          catalogLayout
            ? getCatalogPagination('departments', catalogStyles.pagination)
            : {
                defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
                showSizeChanger: {
                  getPopupContainer: () => document.body,
                },
                pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
                showTotal: (total) => `${total} departments`,
              }
        }
      />
    </TableWrapper>
  );
}
