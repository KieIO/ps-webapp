import { Button, Table } from 'antd';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { PAGINATION } from '@/config/constants';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { useDeleteJobGroup } from '../../hooks/useDeleteJobGroup';
import type { JobGroup } from '../../schemas/title.schema';

interface JobGroupTableProps {
  groups: JobGroup[];
  loading: boolean;
}

export function JobGroupTable({ groups, loading }: JobGroupTableProps) {
  const { mutate: deleteGroup, isPending, variables: deletingId } = useDeleteJobGroup();

  const columns: ColumnsType<JobGroup> = [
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
      title: '',
      key: 'actions',
      width: 72,
      align: 'center',
      render: (_, group) => (
        <Button
          type="text"
          size="small"
          danger
          icon={<DeleteOutlined />}
          aria-label={`Delete ${group.label}`}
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
      ),
    },
  ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && groups.length === 0}
      emptyTitle="No job groups found"
      emptyDescription="Create a job group to classify employee titles."
    >
      <Table
        rowKey="id"
        columns={columns}
        dataSource={groups}
        pagination={{
          defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
          showSizeChanger: {
            getPopupContainer: () => document.body,
          },
          pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
          showTotal: (total) => `${total} job groups`,
        }}
      />
    </TableWrapper>
  );
}
