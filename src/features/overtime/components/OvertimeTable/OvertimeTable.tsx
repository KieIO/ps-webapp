import { Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import {
  RowOverflowMenu,
  type RowOverflowMenuItem,
} from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { OvertimeStatusBadge } from '../OvertimeStatusBadge/OvertimeStatusBadge';
import {
  canEditOvertimeRequest,
  formatOtReasonCategories,
  OT_REASON_CATEGORY_LABELS,
  OT_WEEKDAY_LABELS,
  overtimeEditDisabledReason,
  type OtReasonCategory,
} from '../../constants';
import { useApproveOvertime } from '../../hooks/useOvertime';
import type { OvertimeRecord } from '../../schemas/overtime.schema';
import styles from './OvertimeTable.module.scss';

interface OvertimeTableProps {
  records: OvertimeRecord[];
  loading?: boolean;
  onRowClick?: (record: OvertimeRecord) => void;
  onEdit?: (record: OvertimeRecord) => void;
}

const VISIBLE_REASON_TAGS = 2;

function reasonLabel(key: string): string {
  return key in OT_REASON_CATEGORY_LABELS
    ? OT_REASON_CATEGORY_LABELS[key as OtReasonCategory]
    : key;
}

function OtDateCell({ value }: { value: string }) {
  const date = dayjs(value);
  return (
    <div className={styles.dateCell}>
      <p className={styles.datePrimary}>{date.format(DATE_FORMAT)}</p>
      <p className={styles.dateSecondary}>{OT_WEEKDAY_LABELS[date.day()]}</p>
    </div>
  );
}

function OtPersonCell({ record }: { record: OvertimeRecord }) {
  const name = record.assignee.name || record.assignee.code || '—';
  const requestedBy = record.requestedBy.name;
  return (
    <div className={styles.personCell}>
      <RoleInitialsAvatar name={name === '—' ? '?' : name} role="member" size={32} />
      <div className={styles.personText}>
        <p className={styles.personName}>{name}</p>
        {requestedBy ? <p className={styles.personMeta}>Bởi {requestedBy}</p> : null}
      </div>
    </div>
  );
}

function OtReasonsCell({ record }: { record: OvertimeRecord }) {
  const categories = record.reasonCategories ?? [];
  if (categories.length === 0) {
    return <span className={styles.muted}>—</span>;
  }

  const visible = categories.slice(0, VISIBLE_REASON_TAGS);
  const hiddenCount = categories.length - visible.length;
  const tooltipTitle = (
    <div className={styles.reasonTooltip}>
      <p className={styles.reasonTooltipTitle}>{formatOtReasonCategories(categories)}</p>
      {record.reason ? <p className={styles.reasonTooltipDesc}>{record.reason}</p> : null}
    </div>
  );

  return (
    <Tooltip title={tooltipTitle} placement="topLeft">
      <div className={styles.reasons}>
        {visible.map((key) => (
          <Tag key={key} className={styles.reasonTag}>
            {reasonLabel(key)}
          </Tag>
        ))}
        {hiddenCount > 0 ? <Tag className={styles.reasonMore}>+{hiddenCount}</Tag> : null}
      </div>
    </Tooltip>
  );
}

export function OvertimeTable({ records, loading, onRowClick, onEdit }: OvertimeTableProps) {
  const { can } = usePermission();
  const canRequest = can('REQUEST_OT');
  const canApprove = can('APPROVE_OT');
  const actorUserId = useAppSelector((state) => state.auth.user?.id);
  const approveMutation = useApproveOvertime();

  const columns: ColumnsType<OvertimeRecord> = [
    {
      title: 'Ngày OT',
      dataIndex: 'otDate',
      key: 'otDate',
      width: 120,
      render: (value: string) => <OtDateCell value={value} />,
      sorter: (a, b) => dayjs(a.otDate).unix() - dayjs(b.otDate).unix(),
    },
    {
      title: 'Người OT',
      key: 'assignee',
      width: 200,
      render: (_, record) => <OtPersonCell record={record} />,
    },
    {
      title: 'Dự án',
      key: 'project',
      width: 120,
      ellipsis: true,
      render: (_, record) => record.project.name || record.project.code || 'Ngoài dự án',
    },
    {
      title: 'Lý do',
      key: 'reasonCategories',
      width: 200,
      render: (_, record) => <OtReasonsCell record={record} />,
    },
    {
      title: 'Khung giờ',
      key: 'time',
      width: 130,
      render: (_, record) => `${record.startTime} – ${record.endTime}`,
    },
    {
      title: 'Ước tính',
      dataIndex: 'estimatedHours',
      key: 'estimatedHours',
      width: 96,
      align: 'right',
      render: (value: number) => `${value}h`,
    },
    {
      title: 'Thực tế',
      dataIndex: 'actualHours',
      key: 'actualHours',
      width: 88,
      align: 'right',
      render: (value?: number | null) => (value != null ? `${value}h` : '—'),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 144,
      render: (status: OvertimeRecord['status']) => <OvertimeStatusBadge status={status} />,
    },
    {
      title: '',
      key: 'actions',
      width: 168,
      fixed: 'right',
      align: 'right',
      render: (_, record) => {
        const editAccess = {
          status: record.status,
          requestedByUserId: record.requestedBy.userId,
          actorUserId,
        };
        const editable = canRequest && onEdit ? canEditOvertimeRequest(editAccess) : false;
        const disabledReason = overtimeEditDisabledReason(editAccess);
        const showApproveReject = canApprove && record.status === 'pending';

        const menuItems: RowOverflowMenuItem[] = [
          {
            key: 'view',
            label: 'Xem chi tiết',
            onClick: () => onRowClick?.(record),
          },
        ];
        if (canRequest && onEdit) {
          menuItems.push({
            key: 'edit',
            label: 'Sửa',
            disabled: !editable,
            title: disabledReason ?? undefined,
            onClick: () => {
              if (!editable) return;
              onEdit(record);
            },
          });
        }

        return (
          <div
            className={styles.actions}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {showApproveReject ? (
              <>
                <Tooltip title="Duyệt">
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label="Duyệt OT"
                    disabled={approveMutation.isPending}
                    onClick={() => approveMutation.mutate(record.id)}
                  >
                    <CheckOutlined />
                  </button>
                </Tooltip>
                <Tooltip title="Từ chối">
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label="Từ chối OT"
                    onClick={() => onRowClick?.(record)}
                  >
                    <CloseOutlined />
                  </button>
                </Tooltip>
              </>
            ) : null}
            <RowOverflowMenu ariaLabel={`Thao tác OT ${record.id}`} items={menuItems} />
          </div>
        );
      },
    },
  ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && records.length === 0}
      emptyTitle="Chưa có OT request nào"
      emptyDescription="Tạo request mới hoặc điều chỉnh bộ lọc."
      className={styles.tableShell}
    >
      <Table
        className={styles.table}
        rowKey="id"
        columns={columns}
        dataSource={records}
        pagination={{ pageSize: 20, showSizeChanger: { showSearch: false } }}
        scroll={{ x: 1280 }}
        onRow={(record) => ({
          onClick: () => onRowClick?.(record),
          className: onRowClick ? styles.clickable : undefined,
        })}
      />
    </TableWrapper>
  );
}
