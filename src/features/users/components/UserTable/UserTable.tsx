import { Avatar, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarOutlined, EyeOutlined } from '@ant-design/icons';
import { buildUserDetailPath, DATE_FORMAT, PAGINATION } from '@/config/constants';
import { ROLE_ORDER } from '@/config/permissions';
import { LeaveScheduleModal } from '@/features/leave/components/LeaveScheduleModal/LeaveScheduleModal';
import { PAGE_SIZE_STORAGE_KEYS, usePersistedPageSize } from '@/shared/hooks/usePersistedPageSize';
import { usePermission } from '@/shared/hooks/usePermission';
import {
  RowOverflowMenu,
  type RowOverflowMenuItem,
} from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import { StatusPill, type StatusPillVariant } from '@/shared/ui/StatusPill/StatusPill';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { getAvatarTone } from '@/shared/utils/avatarTone';
import { resolveMediaUrl } from '@/shared/utils/mediaUrl';
import { getInitials } from '@/shared/utils/person';
import { JOB_LEVEL_LABELS } from '@/features/capacity/constants';
import { DEPARTMENT_LABELS, ROLE_LABELS, STATUS_LABELS, USER_DEPARTMENTS } from '../../constants';
import type { User, UserStatus } from '../../schemas/user.schema';
import { USER_STATUSES } from '../../schemas/user.schema';
import { mapJobLevelCode } from '../../utils/jobLevel';
import styles from './UserTable.module.scss';

function jobTitleMeta(user: User): string | null {
  const level = mapJobLevelCode(user.jobLevelCode);
  const levelLabel = level ? JOB_LEVEL_LABELS[level] : null;
  const code = user.jobTitleCode ?? user.positionCode ?? null;
  if (levelLabel && code) return `${levelLabel} - ${code}`;
  if (levelLabel) return levelLabel;
  if (code) return code;
  return null;
}

const compareText = (a: string, b: string) => a.localeCompare(b, 'vi');

const compareDate = (a: string, b: string) => dayjs(a).unix() - dayjs(b).unix();

const compareEnumIndex = <T extends string>(values: readonly T[], a: T, b: T) =>
  values.indexOf(a) - values.indexOf(b);

const STATUS_VARIANT: Record<UserStatus, StatusPillVariant> = {
  active: 'completed',
  on_leave: 'on-leave',
  inactive: 'cancelled',
  invited: 'pending',
};

interface UserTableProps {
  users: User[];
  loading: boolean;
  total?: number;
}

export function UserTable({ users, loading, total }: UserTableProps) {
  const navigate = useNavigate();
  const { can } = usePermission();
  const canManageLeave = can('MANAGE_LEAVE');
  const [leaveTarget, setLeaveTarget] = useState<User | null>(null);
  const [pageSize, setPageSize] = usePersistedPageSize(
    PAGE_SIZE_STORAGE_KEYS.users,
    PAGINATION.PAGE_SIZE_OPTIONS,
    PAGINATION.DEFAULT_PAGE_SIZE,
  );

  const columns: ColumnsType<User> = useMemo(
    () => [
      {
        title: 'User',
        key: 'user',
        width: 340,
        sorter: (a, b) => compareText(a.name, b.name),
        render: (_: unknown, record) => (
          <div className={styles.userCell}>
            <Avatar
              size={36}
              className={styles.avatar}
              src={resolveMediaUrl(record.avatarUrl)}
              style={
                record.avatarUrl
                  ? undefined
                  : { backgroundColor: getAvatarTone(record.name || record.email) }
              }
            >
              {getInitials(record.name)}
            </Avatar>
            <div className={styles.userText}>
              <button
                type="button"
                className={styles.userName}
                onClick={() => navigate(buildUserDetailPath(record.id))}
              >
                {record.name}
              </button>
              <span className={styles.userEmail}>{record.email}</span>
            </div>
          </div>
        ),
      },
      {
        title: 'Department',
        dataIndex: 'department',
        key: 'department',
        width: 124,
        sorter: (a, b) => compareEnumIndex(USER_DEPARTMENTS, a.department, b.department),
        render: (department: User['department']) => DEPARTMENT_LABELS[department],
      },
      {
        title: 'Role',
        dataIndex: 'role',
        key: 'role',
        width: 152,
        sorter: (a, b) => compareEnumIndex(ROLE_ORDER, a.role, b.role),
        render: (role: User['role']) => ROLE_LABELS[role],
      },
      {
        title: 'Job title',
        key: 'jobTitle',
        width: 240,
        sorter: (a, b) => compareText(a.jobTitleName ?? '', b.jobTitleName ?? ''),
        render: (_: unknown, record: User) => {
          if (!record.jobTitleName) {
            return <span className={styles.muted}>—</span>;
          }
          const meta = jobTitleMeta(record);
          return (
            <div className={styles.jobTitleCell}>
              <span className={styles.jobTitleName}>{record.jobTitleName}</span>
              {meta ? <span className={styles.jobTitleMeta}>{meta}</span> : null}
            </div>
          );
        },
      },
      {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 180,
        sorter: (a, b) => compareEnumIndex(USER_STATUSES, a.status, b.status),
        render: (status: UserStatus) => (
          <StatusPill label={STATUS_LABELS[status]} variant={STATUS_VARIANT[status]} />
        ),
      },
      {
        title: 'Joined',
        dataIndex: 'joinedAt',
        key: 'joinedAt',
        width: 116,
        sorter: (a, b) => compareDate(a.joinedAt, b.joinedAt),
        render: (joinedAt: string) => dayjs(joinedAt).format(DATE_FORMAT),
      },
      {
        title: '',
        key: 'actions',
        width: 72,
        align: 'right',
        render: (_, record) => {
          const canScheduleLeave =
            canManageLeave && record.status !== 'inactive' && record.status !== 'invited';
          const items: RowOverflowMenuItem[] = [
            {
              key: 'view',
              label: 'View',
              icon: <EyeOutlined />,
              onClick: () => navigate(buildUserDetailPath(record.id)),
            },
          ];
          if (canScheduleLeave) {
            items.push({
              key: 'leave',
              label: 'Leave',
              icon: <CalendarOutlined />,
              onClick: () => setLeaveTarget(record),
            });
          }

          return (
            <div className={styles.actions}>
              <RowOverflowMenu ariaLabel={`Actions for ${record.name}`} items={items} />
            </div>
          );
        },
      },
    ],
    [canManageLeave, navigate],
  );

  return (
    <>
      <TableWrapper
        className={styles.tableShell}
        loading={loading}
        isEmpty={!loading && users.length === 0}
        emptyTitle="No users found"
        emptyDescription="Try adjusting your search or filters."
      >
        <Table
          className={styles.table}
          rowKey="id"
          columns={columns}
          dataSource={users}
          pagination={{
            pageSize,
            showSizeChanger: { showSearch: false },
            pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
            showTotal: (pageTotal) => `${total ?? pageTotal} users`,
            onChange: (_page, size) => {
              if (size !== pageSize) setPageSize(size);
            },
          }}
        />
      </TableWrapper>

      {leaveTarget ? (
        <LeaveScheduleModal
          open
          userId={leaveTarget.id}
          userName={leaveTarget.name}
          onClose={() => setLeaveTarget(null)}
        />
      ) : null}
    </>
  );
}
