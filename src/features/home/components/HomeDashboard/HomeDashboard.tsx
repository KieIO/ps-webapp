import { useMemo, useState } from 'react';
import { Alert, Button, DatePicker, Skeleton } from 'antd';
import { CalendarOutlined, DownloadOutlined, DownOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { Link } from 'react-router-dom';
import { DATE_FORMAT, ROUTES } from '@/config/constants';
import { usePermission } from '@/shared/hooks/usePermission';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { useProjectList } from '@/features/projects/hooks/useProjectList';
import { useOverallDashboard } from '../../hooks/useOverallDashboard';
import { buildManagerRunningProjects } from '../../utils/managerHomeMetrics';
import { CapacityByDepartmentSection } from '../CapacityByDepartmentSection/CapacityByDepartmentSection';
import { ManagerRunningProjectsSection } from '../ManagerRunningProjectsSection/ManagerRunningProjectsSection';
import { OverallMetricGrid } from '../OverallMetricGrid/OverallMetricGrid';
import { OverallTrendSection } from '../OverallTrendSection/OverallTrendSection';
import { OtRequestsSection } from '../OtRequestsSection/OtRequestsSection';
import styles from './HomeDashboard.module.scss';

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function countWorkingDays(month: Dayjs): number {
  const end = month.endOf('month');
  let cursor = month.startOf('month');
  let count = 0;
  while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
    const day = cursor.day();
    if (day !== 0 && day !== 6) count += 1;
    cursor = cursor.add(1, 'day');
  }
  return count;
}

export function HomeDashboard() {
  const { can } = usePermission();
  const canApproveOt = can('APPROVE_OT');
  const canCreateTask = can('CREATE_TASK');
  const userName = useAppSelector((state) => state.auth.user?.name) ?? '';
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const period = { year: selectedMonth.year(), month: selectedMonth.month() + 1 };
  const dashboardQuery = useOverallDashboard(period);
  const data = dashboardQuery.data;
  const projectsQuery = useProjectList({ status: 'in_progress' });

  const runningProjects = useMemo(() => {
    const items = (projectsQuery.data?.items ?? []).filter((project) => !project.archivedAt);
    return buildManagerRunningProjects(items).slice(0, 5);
  }, [projectsQuery.data?.items]);

  const greeting = `${greetingForHour(dayjs().hour())}${userName ? `, ${userName}` : ''}`;
  const workingDays = useMemo(() => countWorkingDays(selectedMonth), [selectedMonth]);
  const periodRange = `${selectedMonth.startOf('month').format(DATE_FORMAT)} – ${selectedMonth
    .endOf('month')
    .format(DATE_FORMAT)} · ${workingDays} ngày làm việc`;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{greeting}</h1>
          <p className={styles.subtitle}>Capacity, output và hiệu suất toàn công ty</p>
        </div>
        <div className={styles.headerActions}>
          <Link to={ROUTES.PRODUCTIVITY}>
            <Button icon={<DownloadOutlined />} className={styles.secondaryButton}>
              Xuất báo cáo
            </Button>
          </Link>
          {canCreateTask ? (
            <Link to={ROUTES.TASK_NEW}>
              <Button type="primary" icon={<PlusOutlined />} className={styles.primaryButton}>
                Tạo task
              </Button>
            </Link>
          ) : null}
        </div>
      </header>

      <div className={styles.periodBar}>
        <DatePicker
          picker="month"
          allowClear={false}
          value={selectedMonth}
          format="[Tháng] M/YYYY"
          prefix={<CalendarOutlined className={styles.periodIcon} aria-hidden />}
          suffixIcon={<DownOutlined className={styles.periodIcon} />}
          onChange={(value) => {
            if (value) setSelectedMonth(value.startOf('month'));
          }}
          className={styles.monthPicker}
          aria-label="Chọn tháng báo cáo"
        />
        <p className={styles.periodMeta}>{periodRange}</p>
      </div>

      {dashboardQuery.isError && (
        <Alert
          type="error"
          showIcon
          className={styles.alert}
          message="Không tải được Overall Dashboard"
          description="Dữ liệu hiện chưa thể đồng bộ. Vui lòng thử lại."
          action={
            <Button size="small" onClick={() => void dashboardQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}

      {dashboardQuery.isLoading ? (
        <div className={styles.loading}>
          <Skeleton active paragraph={{ rows: 4 }} />
          <div className={styles.loadingCharts}>
            <Skeleton active paragraph={{ rows: 6 }} />
            <Skeleton active paragraph={{ rows: 6 }} />
          </div>
        </div>
      ) : data ? (
        <>
          <OverallMetricGrid data={data} homeHero />

          <div className={canApproveOt ? styles.mainGrid : styles.mainGridSolo}>
            <OverallTrendSection data={data} variant="home" />
            {canApproveOt ? <OtRequestsSection /> : null}
          </div>

          <div className={styles.bottomGrid}>
            <CapacityByDepartmentSection data={data} period={period} />
            <ManagerRunningProjectsSection items={runningProjects} variant="home" />
          </div>
        </>
      ) : null}
    </div>
  );
}
