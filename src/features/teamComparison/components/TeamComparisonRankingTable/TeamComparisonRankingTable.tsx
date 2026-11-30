import { useMemo } from 'react';
import { Button, Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowDown, ArrowUp, ArrowUpRight, Minus } from 'lucide-react';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import type { ProductivityRankingRow } from '@/features/productivity/schemas/productivityDashboard.schema';
import { formatCapacityPercent } from '@/features/productivity/utils/formatCapacityPercent';
import type { MainMetricKey } from '../../utils/sortRanking';
import { mainMetricShortLabel } from '../../utils/sortRanking';
import styles from './TeamComparisonRankingTable.module.scss';

interface RankedRow extends ProductivityRankingRow {
  rank: number;
  displayName: string;
}

interface TeamComparisonRankingTableProps {
  rows: RankedRow[];
  mainMetric: MainMetricKey;
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  onOpenUser: (userId: string) => void;
}

const formatNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

function TrendCell({
  trend,
  delta,
}: {
  trend: ProductivityRankingRow['trend'];
  delta: number | null;
}) {
  const label = trend === 'up' ? 'Tăng' : trend === 'down' ? 'Giảm' : 'Giữ nguyên';
  const Icon = trend === 'up' ? ArrowUp : trend === 'down' ? ArrowDown : Minus;
  const tone =
    trend === 'up' ? styles.trendUp : trend === 'down' ? styles.trendDown : styles.trendFlat;
  const title =
    delta == null
      ? 'Chưa đủ dữ liệu tháng trước'
      : `Capacity ${delta > 0 ? '+' : ''}${delta.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% so với tháng trước`;

  return (
    <Tooltip title={title}>
      <span className={`${styles.trendPill} ${tone}`} aria-label={title}>
        <Icon size={14} strokeWidth={2.25} aria-hidden />
        {label}
      </span>
    </Tooltip>
  );
}

function RankCell({ rank }: { rank: number }) {
  const tone =
    rank === 1
      ? styles.rankGold
      : rank === 2
        ? styles.rankSilver
        : rank === 3
          ? styles.rankBronze
          : '';
  return (
    <span className={`${styles.rankCell} ${tone}`} aria-label={`Hạng ${rank}`}>
      #{rank}
    </span>
  );
}

export function TeamComparisonRankingTable({
  rows,
  mainMetric,
  selectedUserId,
  onSelectUser,
  onOpenUser,
}: TeamComparisonRankingTableProps) {
  const columns = useMemo<ColumnsType<RankedRow>>(
    () => [
      {
        title: 'Hạng',
        dataIndex: 'rank',
        key: 'rank',
        width: 64,
        fixed: 'left',
        render: (rank: number) => <RankCell rank={rank} />,
      },
      {
        title: 'Nhân viên',
        dataIndex: 'displayName',
        key: 'displayName',
        fixed: 'left',
        width: 200,
        render: (name: string, row) => (
          <div className={styles.personCell}>
            <RoleInitialsAvatar name={row.name} role="member" size={32} />
            <span className={styles.personMeta}>
              <span className={styles.nameCell}>{name}</span>
              {row.displayDepartment ? (
                <span className={styles.departmentCell}>{row.displayDepartment}</span>
              ) : null}
            </span>
          </div>
        ),
      },
      {
        title: 'Capacity',
        dataIndex: 'capacityPercent',
        key: 'capacityPercent',
        width: 100,
        render: (value: number | null) =>
          value == null ? (
            <span className={styles.muted}>—</span>
          ) : (
            <span className={styles.metricValue}>{formatCapacityPercent(value)}</span>
          ),
      },
      {
        title: 'Output',
        key: 'output',
        width: 110,
        render: (_, row) => (
          <span className={styles.metricValue}>
            {formatNumber.format(row.outputValue)} {row.outputUnit}
          </span>
        ),
      },
      {
        title: 'So mục tiêu',
        key: 'vsTarget',
        width: 110,
        render: (_, row) => {
          if (!row.vsTarget.available || row.vsTarget.percent == null) {
            return (
              <Tooltip title={row.vsTarget.message}>
                <span className={styles.muted}>{row.vsTarget.label}</span>
              </Tooltip>
            );
          }
          return (
            <Tooltip title={row.vsTarget.message}>
              <span className={styles.metricValue}>{row.vsTarget.label}</span>
            </Tooltip>
          );
        },
      },
      {
        title: 'Đúng hạn',
        dataIndex: 'onTimePercent',
        key: 'onTimePercent',
        width: 100,
        render: (value: number | null, row) =>
          value == null ? (
            <span className={styles.muted}>—</span>
          ) : (
            <Tooltip title={`${row.onTimeOnTime}/${row.onTimeFinished} task đúng hạn`}>
              <span className={styles.metricValue}>{Math.round(value)}%</span>
            </Tooltip>
          ),
      },
      {
        title: 'Revision',
        dataIndex: 'revisionPercent',
        key: 'revisionPercent',
        width: 90,
        render: (value: number | null, row) =>
          row.revisionReviewed === 0 ? (
            <span className={styles.muted}>—</span>
          ) : (
            <Tooltip title={`${row.revisionRevised}/${row.revisionReviewed} task có revision`}>
              <span className={styles.metricValue}>
                {value == null ? '—' : `${Math.round(value)}%`}
              </span>
            </Tooltip>
          ),
      },
      {
        title: 'Chất lượng',
        dataIndex: 'qualityScore',
        key: 'qualityScore',
        width: 110,
        render: (value: number | null, row) =>
          value == null ? (
            <span className={styles.muted}>—</span>
          ) : (
            <Tooltip title={`Trung bình từ ${row.qualityReviewed} review`}>
              <span className={styles.metricValue}>{formatNumber.format(value)}</span>
            </Tooltip>
          ),
      },
      {
        title: 'OT',
        dataIndex: 'overtimeHours',
        key: 'overtimeHours',
        width: 90,
        render: (value: number) =>
          value > 0 ? (
            <span className={styles.metricValue}>{formatNumber.format(value)}h</span>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
      {
        title: 'Xu hướng',
        dataIndex: 'trend',
        key: 'trend',
        width: 140,
        align: 'left',
        render: (trend: ProductivityRankingRow['trend'], row) => (
          <TrendCell trend={trend} delta={row.capacityDelta} />
        ),
      },
      {
        title: '',
        key: 'detail',
        width: 44,
        fixed: 'right',
        align: 'center',
        render: (_, row) => (
          <Tooltip title={`Xem chi tiết — ${row.displayName}`}>
            <Button
              type="text"
              size="small"
              className={styles.detailButton}
              icon={<ArrowUpRight size={14} aria-hidden />}
              aria-label={`Xem chi tiết của ${row.displayName}`}
              onClick={(event) => {
                event.stopPropagation();
                onOpenUser(row.userId);
              }}
            />
          </Tooltip>
        ),
      },
    ],
    [onOpenUser],
  );

  return (
    <article className={styles.panel}>
      <header className={styles.panelHeader}>
        <div className={styles.panelTitleBlock}>
          <h2 className={styles.panelTitle}>Xếp hạng theo {mainMetricShortLabel(mainMetric)}</h2>
        </div>
        <p className={styles.panelHint}>Chọn một dòng để so sánh</p>
      </header>

      <Table
        className={styles.table}
        rowKey="userId"
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
        scroll={{ x: 'max-content' }}
        size="middle"
        locale={{ emptyText: 'Chưa có dữ liệu nhân sự trong kỳ này' }}
        rowClassName={(record) =>
          record.userId === selectedUserId
            ? `${styles.rowClickable} ${styles.rowSelected}`
            : styles.rowClickable
        }
        onRow={(record) => ({
          onClick: () => onSelectUser(record.userId),
          onKeyDown: (event) => {
            if (event.key === 'Enter') onSelectUser(record.userId);
          },
          tabIndex: 0,
          'aria-label': `Chọn ${record.displayName} để so sánh trên biểu đồ`,
          'aria-selected': record.userId === selectedUserId,
        })}
      />
    </article>
  );
}
