import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PAGINATION } from '@/config/constants';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { getJobTitleFamilyKey, getJobTitleTrackLabel } from '../../constants';

import { useUpdateJobTitleCapacity } from '../../hooks/useUpdateJobTitleCapacity';
import { computeSpecialistTaskPoints } from '../../utils/capacityFormula';
import { getCatalogPagination } from '../../utils/catalogPagination';
import type { JobTitleListItem } from '../../schemas/title.schema';
import {
  ConversionRatioColumnTitle,
  DailyCapacityColumnTitle,
  SpecialistTaskPointsColumnTitle,
} from '@/features/capacity/components/CapacityHelpTooltip/CapacityHelpTooltip';
import type { CapacityDraftMap } from '../JobTitleList/JobTitleList';
import { CapacityEditableCell } from './CapacityEditableCell';
import catalogStyles from '../../styles/catalogList.module.scss';
import styles from './JobTitleTable.module.scss';

interface JobTitleTableProps {
  titles: JobTitleListItem[];
  loading: boolean;
  showCapacityColumns?: boolean;
  editableCapacity?: boolean;
  catalogLayout?: boolean;
  capacityFormulaLayout?: boolean;
  drafts?: CapacityDraftMap;
  onCapacityDraft?: (
    id: string,
    payload: Pick<JobTitleListItem, 'dailyCapacityPoints' | 'taskConversionRatio'>,
  ) => void;
}

const formatPoints = (value: number) => value.toLocaleString('vi-VN');

const getRowClassName = (record: JobTitleListItem, index: number, titles: JobTitleListItem[]) => {
  const family = getJobTitleFamilyKey(record.code);
  const previousFamily = index > 0 ? getJobTitleFamilyKey(titles[index - 1].code) : null;
  const isGroupStart = index > 0 && family !== previousFamily;

  return [styles.row, styles[`family-${family}`], isGroupStart ? styles.groupStart : '']
    .filter(Boolean)
    .join(' ');
};

function resolveCapacity(
  record: JobTitleListItem,
  drafts?: CapacityDraftMap,
): Pick<JobTitleListItem, 'dailyCapacityPoints' | 'taskConversionRatio'> {
  return (
    drafts?.[record.id] ?? {
      dailyCapacityPoints: record.dailyCapacityPoints,
      taskConversionRatio: record.taskConversionRatio,
    }
  );
}

export function JobTitleTable({
  titles,
  loading,
  showCapacityColumns = false,
  editableCapacity = false,
  catalogLayout = false,
  capacityFormulaLayout = false,
  drafts,
  onCapacityDraft,
}: JobTitleTableProps) {
  const { mutate, isPending, variables } = useUpdateJobTitleCapacity();

  const handleCapacitySave = (
    id: string,
    payload: Pick<JobTitleListItem, 'dailyCapacityPoints' | 'taskConversionRatio'>,
  ) => {
    if (capacityFormulaLayout && onCapacityDraft) {
      onCapacityDraft(id, payload);
      return;
    }
    mutate({ id, payload });
  };

  const capacityColumns: ColumnsType<JobTitleListItem> = showCapacityColumns
    ? [
        {
          title: capacityFormulaLayout ? 'Capacity / day' : <DailyCapacityColumnTitle />,
          key: 'dailyCapacityPoints',
          width: capacityFormulaLayout ? 148 : '12%',
          align: 'right',
          render: (_, record) => {
            const values = resolveCapacity(record, drafts);
            const viewRecord = { ...record, ...values };
            return editableCapacity ? (
              <CapacityEditableCell
                record={viewRecord}
                field="dailyCapacityPoints"
                saving={!capacityFormulaLayout && isPending && variables?.id === record.id}
                catalogStyle={capacityFormulaLayout}
                onSave={handleCapacitySave}
              />
            ) : (
              formatPoints(values.dailyCapacityPoints)
            );
          },
        },
        {
          title: capacityFormulaLayout ? 'CM/QL ratio (%)' : <ConversionRatioColumnTitle />,
          key: 'taskConversionRatio',
          width: capacityFormulaLayout ? 148 : '11%',
          align: 'right',
          render: (_, record) => {
            const values = resolveCapacity(record, drafts);
            const viewRecord = { ...record, ...values };
            return editableCapacity ? (
              <CapacityEditableCell
                record={viewRecord}
                field="taskConversionRatio"
                saving={!capacityFormulaLayout && isPending && variables?.id === record.id}
                catalogStyle={capacityFormulaLayout}
                onSave={handleCapacitySave}
              />
            ) : (
              `${values.taskConversionRatio}%`
            );
          },
        },
        {
          title: capacityFormulaLayout ? 'CM task points' : <SpecialistTaskPointsColumnTitle />,
          key: 'specialistTaskPoints',
          width: capacityFormulaLayout ? 140 : '12%',
          align: 'right',
          render: (_, record) => {
            const values = resolveCapacity(record, drafts);
            return (
              <span className={capacityFormulaLayout ? catalogStyles.countCell : undefined}>
                {formatPoints(
                  computeSpecialistTaskPoints(
                    values.dailyCapacityPoints,
                    values.taskConversionRatio,
                  ),
                )}
              </span>
            );
          },
        },
      ]
    : [];

  const columns: ColumnsType<JobTitleListItem> = capacityFormulaLayout
    ? [
        {
          title: 'Level',
          key: 'level',
          render: (_, record) => (
            <div className={catalogStyles.primaryCell}>
              <p className={catalogStyles.primaryLabel}>{record.code}</p>
              <p className={catalogStyles.primaryMeta}>{record.name}</p>
            </div>
          ),
        },
        {
          title: 'Job title group',
          key: 'jobGroup',
          width: 220,
          render: (_, record) => getJobTitleTrackLabel(record.name),
        },
        ...capacityColumns,
      ]
    : [
        {
          title: 'Code',
          dataIndex: 'code',
          key: 'code',
          width: showCapacityColumns ? '9%' : catalogLayout ? 96 : 120,
          render: catalogLayout
            ? (code: string) => <span className={catalogStyles.codeCell}>{code}</span>
            : undefined,
        },
        {
          title: catalogLayout ? 'Job title' : 'Title',
          dataIndex: 'name',
          key: 'name',
          width: showCapacityColumns ? '28%' : undefined,
          ellipsis: showCapacityColumns,
        },
        ...capacityColumns,
        {
          title: 'Job level',
          key: 'jobLevel',
          width: showCapacityColumns ? '14%' : catalogLayout ? 120 : 180,
          align: catalogLayout ? 'right' : undefined,
          ellipsis: true,
          render: (_, record) => record.jobLevelLabel,
        },
        {
          title: catalogLayout ? 'Job title group' : 'Job group',
          key: 'jobGroup',
          width: showCapacityColumns ? '14%' : catalogLayout ? 200 : 140,
          render: (_, record) => record.jobGroupLabel,
        },
      ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && titles.length === 0}
      emptyTitle="No job titles found"
      emptyDescription="Try adjusting your search or filters, or create a new job title."
    >
      <Table
        className={[
          showCapacityColumns && !catalogLayout ? styles.capacityTable : '',
          catalogLayout ? catalogStyles.table : '',
        ]
          .filter(Boolean)
          .join(' ')}
        rowKey="id"
        columns={columns}
        dataSource={titles}
        rowClassName={
          catalogLayout
            ? undefined
            : (record) => {
                const globalIndex = titles.findIndex((title) => title.id === record.id);
                return getRowClassName(record, globalIndex, titles);
              }
        }
        pagination={
          catalogLayout
            ? getCatalogPagination(
                capacityFormulaLayout ? 'levels' : 'job titles',
                catalogStyles.pagination,
              )
            : {
                defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
                showSizeChanger: {
                  getPopupContainer: () => document.body,
                },
                pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
                showTotal: (total) => `${total} job titles`,
              }
        }
      />
    </TableWrapper>
  );
}
