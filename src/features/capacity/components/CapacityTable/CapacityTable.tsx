import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { PAGINATION, buildUserDetailPath } from '@/config/constants';
import { CompletionProgressCell } from '@/shared/ui/CompletionProgressCell/CompletionProgressCell';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { RowOverflowMenu } from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import { StatusPill } from '@/shared/ui/StatusPill/StatusPill';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { JOB_LEVEL_LABELS } from '../../constants';
import type { EmployeeCapacity } from '../../schemas/capacity.schema';
import { getCapacityProgressVariant } from '../../utils/capacityProgress';
import { isCapacityOverloaded } from '../../utils/capacityPersonStats';
import {
  compareAchievedTaskPoints,
  compareCapacityPercent,
  compareDepartment,
  compareEmployeeName,
  compareJobLevel,
  comparePositionCode,
  compareSpecialistTaskPoints,
  compareWorkStatus,
} from '../../utils/capacityTableSort';
import {
  CapacityColumnTitle,
  SpecialistTaskPointsColumnTitle,
} from '../CapacityHelpTooltip/CapacityHelpTooltip';
import styles from './CapacityTable.module.scss';

interface CapacityTableProps {
  items: EmployeeCapacity[];
  loading: boolean;
  periodLabel: string;
  isPeriodView?: boolean;
  workStatusTitle: string;
}

const formatPoints = (value: number) => value.toLocaleString('en-US');

const DEPARTMENT_DISPLAY: Record<EmployeeCapacity['department'], string> = {
  creative_hcm: 'Creative HCM',
  project: 'Project',
  creative_ag: 'Creative AG',
};

function formatDepartmentLabel(department: EmployeeCapacity['department']): string {
  return DEPARTMENT_DISPLAY[department];
}

function formatLevelLabel(record: EmployeeCapacity): string {
  const level = JOB_LEVEL_LABELS[record.jobLevel];
  return record.positionCode ? `${level} ${record.positionCode}` : level;
}

function EmployeeCell({ record }: { record: EmployeeCapacity }) {
  return (
    <div className={styles.personCell}>
      <RoleInitialsAvatar name={record.name} role="member" size={32} />
      <div className={styles.personText}>
        <UserNameLink name={record.name} userId={record.id} />
        <p className={styles.personMeta}>{record.jobTitleName || '—'}</p>
      </div>
    </div>
  );
}

function TodayStatusCell({ record }: { record: EmployeeCapacity }) {
  if (record.workStatus === 'off') {
    return <StatusPill label="Off" variant="on-leave" />;
  }

  if (isCapacityOverloaded(record)) {
    return <StatusPill label="Overloaded" variant="overdue" />;
  }

  return <StatusPill label="Working" variant="completed" />;
}

export function CapacityTable({
  items,
  loading,
  periodLabel,
  isPeriodView = false,
  workStatusTitle,
}: CapacityTableProps) {
  const navigate = useNavigate();

  const columns: ColumnsType<EmployeeCapacity> = [
    {
      title: 'Employee',
      dataIndex: 'name',
      key: 'name',
      sorter: compareEmployeeName,
      sortDirections: ['ascend', 'descend'],
      render: (_name: string, record) => <EmployeeCell record={record} />,
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      sorter: compareDepartment,
      sortDirections: ['ascend', 'descend'],
      render: (department: EmployeeCapacity['department']) => formatDepartmentLabel(department),
    },
    {
      title: 'Job level',
      key: 'jobLevel',
      sorter: (a, b) => {
        const byLevel = compareJobLevel(a, b);
        return byLevel !== 0 ? byLevel : comparePositionCode(a, b);
      },
      sortDirections: ['ascend', 'descend'],
      render: (_value, record) => formatLevelLabel(record),
    },
    {
      title: <SpecialistTaskPointsColumnTitle label="CM points" />,
      dataIndex: 'specialistTaskPoints',
      key: 'specialistTaskPoints',
      width: 110,
      align: 'right',
      sorter: compareSpecialistTaskPoints,
      sortDirections: ['ascend', 'descend'],
      render: (specialistTaskPoints: EmployeeCapacity['specialistTaskPoints']) =>
        formatPoints(specialistTaskPoints),
    },
    {
      title: 'Achieved',
      dataIndex: 'achievedTaskPoints',
      key: 'achievedTaskPoints',
      width: 100,
      align: 'right',
      sorter: compareAchievedTaskPoints,
      sortDirections: ['ascend', 'descend'],
      render: (achievedTaskPoints: EmployeeCapacity['achievedTaskPoints']) =>
        formatPoints(achievedTaskPoints),
    },
    {
      title: <CapacityColumnTitle periodLabel={periodLabel} isPeriodView={isPeriodView} />,
      dataIndex: 'capacityPercent',
      key: 'capacityPercent',
      width: 180,
      sorter: compareCapacityPercent,
      sortDirections: ['ascend', 'descend'],
      render: (capacityPercent: number | null, record) => {
        if (record.workStatus === 'off' || capacityPercent === null) {
          return <span className={styles.emptyCapacity}>—</span>;
        }

        return (
          <CompletionProgressCell
            percent={capacityPercent}
            variant={getCapacityProgressVariant(capacityPercent)}
          />
        );
      },
    },
    {
      title: workStatusTitle,
      dataIndex: 'workStatus',
      key: 'workStatus',
      width: 128,
      sorter: compareWorkStatus,
      sortDirections: ['ascend', 'descend'],
      render: (_workStatus, record) => <TodayStatusCell record={record} />,
    },
    {
      title: '',
      key: 'actions',
      width: 56,
      align: 'right',
      render: (_value, record) => (
        <div
          className={styles.actions}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <RowOverflowMenu
            ariaLabel={`Actions for ${record.name}`}
            items={[
              {
                key: 'profile',
                label: 'View profile',
                onClick: () => navigate(buildUserDetailPath(record.id)),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && items.length === 0}
      emptyTitle="No staff found"
      emptyDescription="Try adjusting the filters or search keywords."
      className={styles.tableShell}
    >
      <Table
        rowKey="id"
        columns={columns}
        dataSource={items}
        className={styles.table}
        pagination={{
          defaultPageSize: PAGINATION.DEFAULT_PAGE_SIZE,
          showSizeChanger: { showSearch: false },
          pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
          showTotal: (total) => `${total} people`,
        }}
      />
    </TableWrapper>
  );
}
