import { Alert, Button, DatePicker, Empty, Skeleton, Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CalendarOutlined, DownOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { CircleHelp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DATE_FORMAT } from '@/config/constants';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { OT_STATUS_LABELS } from '../../constants';
import { useOvertimeDashboard, useOvertimeList } from '../../hooks/useOvertime';
import type {
  OvertimeDashboardAlert,
  OvertimeDashboardPerson,
  OvertimeDashboardProject,
} from '../../schemas/overtime.schema';
import {
  aggregateHoursByReason,
  aggregateTopPeople,
  aggregateWeeklyHours,
  formatHours,
  formatWeeklyChartSubtitle,
} from '../../utils/dashboardInsights';
import styles from './OvertimeDashboardTab.module.scss';

const thresholdAlertsHelp = (
  <div className={styles.tooltipContent}>
    <p className={styles.tooltipLead}>
      Liệt kê nhân sự có tổng OT ước tính trong 1 tuần vượt ngưỡng (mặc định 20h/tuần, chỉnh ở
      Settings).
    </p>
    <p className={styles.tooltipLead}>Cách tính:</p>
    <ul className={styles.tooltipList}>
      <li>Lấy OT request trong tháng đang lọc.</li>
      <li>
        Chỉ tính trạng thái {OT_STATUS_LABELS.approved}, {OT_STATUS_LABELS.in_progress},{' '}
        {OT_STATUS_LABELS.awaiting_review}, {OT_STATUS_LABELS.completed}. Không tính{' '}
        {OT_STATUS_LABELS.pending} và {OT_STATUS_LABELS.rejected}.
      </li>
      <li>Gom theo nhân sự và tuần (Thứ 2 đến Chủ nhật), cộng giờ ước tính.</li>
      <li>Tuần nào vượt ngưỡng thì hiện một dòng.</li>
    </ul>
    <p className={styles.tooltipNote}>
      Chỉ mang tính cảnh báo trên dashboard, không chặn tạo hoặc duyệt OT.
    </p>
  </div>
);

function exportByPersonCsv(year: number, month: number, rows: OvertimeDashboardPerson[]) {
  const header = ['Assignee', 'Estimated hours', 'Actual hours', 'Request count'];
  const lines = rows.map((row) =>
    [
      row.assignee.name || row.assignee.code || row.assignee.userId,
      row.estimatedHours,
      row.actualHours,
      row.requestCount,
    ].join(','),
  );
  const blob = new Blob([[header.join(','), ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ot-by-person-${year}-${String(month).padStart(2, '0')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

const hourTick = (value: number) => `${value}h`;

/** Temporarily hidden on Thống kê; flip to true to restore the alerts card. */
const SHOW_THRESHOLD_ALERTS = false;

export function OvertimeDashboardTab() {
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const year = selectedMonth.year();
  const month = selectedMonth.month() + 1;
  const { data, isLoading, isError, refetch } = useOvertimeDashboard(year, month);

  const monthRange = useMemo(() => {
    const start = selectedMonth.startOf('month');
    const end = selectedMonth.endOf('month');
    return {
      fromDate: start.format('YYYY-MM-DD'),
      toDate: end.format('YYYY-MM-DD'),
    };
  }, [selectedMonth]);

  const listQuery = useOvertimeList(monthRange, true);
  const monthRecords = listQuery.data ?? [];

  const weeklyBuckets = useMemo(
    () => aggregateWeeklyHours(monthRecords, year, month),
    [monthRecords, year, month],
  );

  const weeklyTotals = useMemo(() => {
    return weeklyBuckets.reduce(
      (acc, bucket) => ({
        approved: acc.approved + bucket.approvedHours,
        pending: acc.pending + bucket.pendingHours,
      }),
      { approved: 0, pending: 0 },
    );
  }, [weeklyBuckets]);

  const reasonBreakdown = useMemo(() => aggregateHoursByReason(monthRecords), [monthRecords]);

  const topPeople = useMemo(() => aggregateTopPeople(monthRecords, 8), [monthRecords]);

  const personColumns: ColumnsType<OvertimeDashboardPerson> = useMemo(
    () => [
      {
        title: 'Nhân sự',
        key: 'assignee',
        render: (_, row) => row.assignee.name || row.assignee.code || '—',
      },
      {
        title: 'Ước tính',
        dataIndex: 'estimatedHours',
        align: 'right',
        render: (v: number) => `${v}h`,
      },
      {
        title: 'Thực tế',
        dataIndex: 'actualHours',
        align: 'right',
        render: (v: number) => `${v}h`,
      },
      {
        title: 'Số request',
        dataIndex: 'requestCount',
        align: 'right',
      },
    ],
    [],
  );

  const projectColumns: ColumnsType<OvertimeDashboardProject> = useMemo(
    () => [
      {
        title: 'Dự án',
        key: 'project',
        render: (_, row) => row.project.name || row.project.code || '—',
      },
      {
        title: 'Ước tính',
        dataIndex: 'estimatedHours',
        align: 'right',
        render: (v: number) => `${v}h`,
      },
      {
        title: 'Thực tế',
        dataIndex: 'actualHours',
        align: 'right',
        render: (v: number) => `${v}h`,
      },
      {
        title: 'Số request',
        dataIndex: 'requestCount',
        align: 'right',
      },
    ],
    [],
  );

  const alertColumns: ColumnsType<OvertimeDashboardAlert> = useMemo(
    () => [
      {
        title: 'Nhân sự',
        key: 'assignee',
        render: (_, row) => row.assignee.name || row.assignee.code || '—',
      },
      {
        title: 'Tuần',
        key: 'week',
        render: (_, row) =>
          `${dayjs(row.weekStart).format(DATE_FORMAT)} – ${dayjs(row.weekEnd).format(DATE_FORMAT)}`,
      },
      {
        title: 'OT ước tính',
        dataIndex: 'estimatedHours',
        align: 'right',
        render: (v: number) => `${v}h`,
      },
      {
        title: 'Ngưỡng',
        dataIndex: 'threshold',
        align: 'right',
        render: (v: number) => `${v}h/tuần`,
      },
    ],
    [],
  );

  const totalEstimated = data?.byPerson.reduce((sum, row) => sum + row.estimatedHours, 0) ?? 0;
  const totalActual = data?.byPerson.reduce((sum, row) => sum + row.actualHours, 0) ?? 0;
  const totalRequests = data?.byPerson.reduce((sum, row) => sum + row.requestCount, 0) ?? 0;

  const chartSubtitle = formatWeeklyChartSubtitle(
    year,
    month,
    weeklyTotals.approved,
    weeklyTotals.pending,
  );

  // Wait for both dashboard aggregates and month list (insights charts).
  const showPageSkeleton = isLoading || listQuery.isLoading;

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <DatePicker
          picker="month"
          allowClear={false}
          value={selectedMonth}
          format="[Tháng] M/YYYY"
          prefix={<CalendarOutlined className={styles.monthIcon} aria-hidden />}
          suffixIcon={<DownOutlined className={styles.monthChevron} />}
          onChange={(value) => {
            if (value) setSelectedMonth(value.startOf('month'));
          }}
          className={styles.monthPicker}
        />
        <Button
          icon={<DownloadOutlined />}
          disabled={!data?.byPerson.length}
          className={styles.exportButton}
          onClick={() => {
            if (data) exportByPersonCsv(year, month, data.byPerson);
          }}
        >
          Xuất Excel (theo người)
        </Button>
      </div>

      {isError ? (
        <Alert
          type="error"
          showIcon
          message="Không tải được dashboard OT"
          action={
            <Button size="small" onClick={() => void refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : null}

      {showPageSkeleton ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : data ? (
        <>
          <div className={styles.metrics}>
            <CardWrapper title="Tổng ước tính">
              <p className={styles.metricValue}>{totalEstimated}h</p>
            </CardWrapper>
            <CardWrapper title="Tổng thực tế">
              <p className={styles.metricValue}>{totalActual}h</p>
            </CardWrapper>
            <CardWrapper title="Số request">
              <p className={styles.metricValue}>{totalRequests}</p>
            </CardWrapper>
            <CardWrapper title="Ngưỡng cảnh báo">
              <p className={styles.metricValue}>{data.threshold}h/tuần</p>
            </CardWrapper>
          </div>

          <CardWrapper
            title="Giờ OT theo tuần"
            subtitle={chartSubtitle}
            className={styles.figmaCard}
          >
            {weeklyBuckets.every((b) => b.approvedHours === 0 && b.pendingHours === 0) ? (
              <p className={styles.emptyHint}>Chưa có OT trong tháng này.</p>
            ) : (
              <div className={styles.chart} aria-label="Biểu đồ giờ OT theo tuần">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={weeklyBuckets}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    barGap={4}
                  >
                    <CartesianGrid stroke="rgba(2, 2, 2, 0.07)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(0,0,0,0.49)', fontSize: 11 }}
                    />
                    <YAxis
                      width={36}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={hourTick}
                      tick={{ fill: 'rgba(0,0,0,0.49)', fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <RechartsTooltip
                      formatter={(value, name) => [
                        `${formatHours(Number(value))}h`,
                        name === 'approvedHours' ? 'Đã duyệt' : 'Chờ duyệt',
                      ]}
                    />
                    <Bar
                      dataKey="approvedHours"
                      name="approvedHours"
                      stackId="ot"
                      fill="#121212"
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="pendingHours"
                      name="pendingHours"
                      stackId="ot"
                      fill="#ff5d47"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
                <div className={styles.legend}>
                  <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendApproved}`} />
                    Đã duyệt
                  </span>
                  <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendPending}`} />
                    Chờ duyệt
                  </span>
                </div>
              </div>
            )}
          </CardWrapper>

          <div className={styles.insightsGrid}>
            <CardWrapper
              title="Theo lý do"
              subtitle={`${formatHours(reasonBreakdown.totalHours)}h trong tháng ${month}`}
              className={styles.figmaCard}
            >
              {reasonBreakdown.rows.length === 0 ? (
                <p className={styles.emptyHint}>Chưa có dữ liệu lý do OT.</p>
              ) : (
                <div className={styles.reasonList}>
                  {reasonBreakdown.rows.map((row) => (
                    <div key={row.key} className={styles.reasonRow}>
                      <div className={styles.reasonHead}>
                        <p className={styles.reasonLabel}>{row.label}</p>
                        <p className={styles.reasonMeta}>
                          {formatHours(row.hours)}h · {row.percent}%
                        </p>
                      </div>
                      <div className={styles.reasonTrack} aria-hidden>
                        <div
                          className={styles.reasonFill}
                          style={{ width: `${Math.max(row.percent, row.hours > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardWrapper>

            <CardWrapper title="Nhiều giờ OT nhất" className={styles.figmaCard}>
              {topPeople.length === 0 ? (
                <p className={styles.emptyHint}>Chưa có dữ liệu nhân sự.</p>
              ) : (
                <ul className={styles.topList}>
                  {topPeople.map((row) => (
                    <li key={row.userId} className={styles.topItem}>
                      <RoleInitialsAvatar
                        name={row.name === '—' ? '?' : row.name}
                        role="member"
                        size={40}
                      />
                      <div className={styles.topText}>
                        <p className={styles.topName}>{row.name}</p>
                        <p className={styles.topMeta}>{row.requestCount} yêu cầu</p>
                      </div>
                      <p className={styles.topHours}>{formatHours(row.hours)}h</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardWrapper>
          </div>

          <div className={styles.grid}>
            <CardWrapper title="Theo nhân sự">
              <Table
                rowKey={(row) => row.assignee.userId}
                columns={personColumns}
                dataSource={data.byPerson}
                pagination={false}
                size="small"
                locale={{ emptyText: <Empty description="Không có dữ liệu" /> }}
              />
            </CardWrapper>

            <CardWrapper title="Theo dự án">
              <Table
                rowKey={(row) => row.project.id}
                columns={projectColumns}
                dataSource={data.byProject}
                pagination={false}
                size="small"
                locale={{ emptyText: <Empty description="Không có dữ liệu" /> }}
              />
            </CardWrapper>
          </div>

          {SHOW_THRESHOLD_ALERTS ? (
            <CardWrapper
              title="Cảnh báo vượt ngưỡng"
              actions={
                <Tooltip title={thresholdAlertsHelp} placement="topLeft" mouseEnterDelay={0.15}>
                  <button
                    type="button"
                    className={styles.helpButton}
                    aria-label="Giải thích cảnh báo vượt ngưỡng"
                  >
                    <CircleHelp size={16} aria-hidden />
                  </button>
                </Tooltip>
              }
            >
              <Table
                rowKey={(row) => `${row.assignee.userId}-${row.weekStart}`}
                columns={alertColumns}
                dataSource={data.alerts}
                pagination={false}
                size="small"
                locale={{ emptyText: <Empty description="Không có cảnh báo" /> }}
              />
            </CardWrapper>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
