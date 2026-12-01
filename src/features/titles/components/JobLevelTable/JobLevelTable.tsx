import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PAGINATION } from '@/config/constants';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import type { JobLevel } from '../../schemas/title.schema';
import { getCatalogPagination } from '../../utils/catalogPagination';
import catalogStyles from '../../styles/catalogList.module.scss';

export type JobLevelTableRow = JobLevel & {
  titleCount?: number;
};

interface JobLevelTableProps {
  levels: JobLevelTableRow[];
  loading: boolean;
  catalogLayout?: boolean;
}

export function JobLevelTable({ levels, loading, catalogLayout = false }: JobLevelTableProps) {
  const columns: ColumnsType<JobLevelTableRow> = catalogLayout
    ? [
        {
          title: 'Job level',
          key: 'level',
          render: (_, record) => (
            <div className={catalogStyles.primaryCell}>
              <p className={catalogStyles.primaryLabel}>{record.label}</p>
              <p className={catalogStyles.primaryMeta}>{record.code}</p>
            </div>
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
      ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && levels.length === 0}
      emptyTitle="No job levels found"
      emptyDescription="Create a job level to classify employee titles."
    >
      <Table
        className={catalogLayout ? catalogStyles.table : undefined}
        rowKey="id"
        columns={columns}
        dataSource={levels}
        pagination={
          catalogLayout
            ? getCatalogPagination('job levels', catalogStyles.pagination)
            : {
                defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
                showSizeChanger: {
                  getPopupContainer: () => document.body,
                },
                pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
                showTotal: (total) => `${total} job levels`,
              }
        }
      />
    </TableWrapper>
  );
}
