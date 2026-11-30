import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarOutlined, DownOutlined, DownloadOutlined } from '@ant-design/icons';
import { Alert, Button, DatePicker, Select, Skeleton, Switch, message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { buildEmployeePerformancePath } from '@/config/constants';
import type { Role } from '@/config/permissions';
import { useProductivityRanking } from '@/features/productivity/hooks/useProductivityRanking';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { buildTeamComparisonInsights } from '../../utils/buildInsights';
import { exportTeamComparisonToCsv } from '../../utils/exportTeamComparison';
import {
  canSelectDepartment,
  defaultDepartmentScope,
  filterRankingByDepartment,
  rankingDepartmentParam,
  type DepartmentScope,
} from '../../utils/scope';
import {
  MAIN_METRIC_OPTIONS,
  anonymizeName,
  sortRankingByMetric,
  type MainMetricKey,
} from '../../utils/sortRanking';
import { TeamComparisonInsights } from '../TeamComparisonInsights/TeamComparisonInsights';
import { TeamComparisonRadar } from '../TeamComparisonRadar/TeamComparisonRadar';
import { TeamComparisonRankingTable } from '../TeamComparisonRankingTable/TeamComparisonRankingTable';
import styles from './TeamComparisonDashboard.module.scss';

interface TeamComparisonDashboardProps {
  role: Role;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

export function TeamComparisonDashboard({ role }: TeamComparisonDashboardProps) {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const [department, setDepartment] = useState<DepartmentScope>(() => defaultDepartmentScope(role));
  const [mainMetric, setMainMetric] = useState<MainMetricKey>('onTime');
  const [hideNames, setHideNames] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const period = { year: selectedMonth.year(), month: selectedMonth.month() + 1 };
  const rankingQuery = useProductivityRanking(period, {
    department: rankingDepartmentParam(department),
  });
  const monthLabel = selectedMonth.format('M/YYYY');
  const allowDepartmentFilter = canSelectDepartment(role);
  const year = period.year;
  const month = period.month;
  const handleOpenUser = useCallback(
    (userId: string) => {
      navigate(`${buildEmployeePerformancePath(userId)}?year=${year}&month=${month}`);
    },
    [navigate, year, month],
  );
  const scopeHint =
    department === 'all' ? 'toàn bộ phòng ban' : department === 'Project' ? 'Project' : 'Creative';

  const scopedRows = useMemo(() => {
    const ranking = rankingQuery.data?.ranking ?? [];
    return filterRankingByDepartment(ranking, department);
  }, [rankingQuery.data?.ranking, department]);

  const sortedRows = useMemo(
    () => sortRankingByMetric(scopedRows, mainMetric),
    [scopedRows, mainMetric],
  );

  const rankedRows = useMemo(
    () =>
      sortedRows.map((row, index) => {
        const rank = index + 1;
        return {
          ...row,
          rank,
          displayName: hideNames ? anonymizeName(rank) : row.name,
        };
      }),
    [sortedRows, hideNames],
  );

  useEffect(() => {
    if (rankedRows.length === 0) {
      setSelectedUserId(null);
      return;
    }
    if (!selectedUserId || !rankedRows.some((row) => row.userId === selectedUserId)) {
      setSelectedUserId(rankedRows[0].userId);
    }
  }, [rankedRows, selectedUserId]);

  const displayName = (row: { userId: string; name: string }) => {
    const ranked = rankedRows.find((r) => r.userId === row.userId);
    return ranked?.displayName ?? row.name;
  };

  const insights = useMemo(
    () => buildTeamComparisonInsights(sortedRows, monthLabel, hideNames),
    [sortedRows, monthLabel, hideNames],
  );

  const handleExport = () => {
    if (rankedRows.length === 0) {
      message.warning('Không có dữ liệu nhân sự để xuất.');
      return;
    }

    setExporting(true);
    try {
      exportTeamComparisonToCsv(rankedRows, { period, mainMetric });
      message.success('Đã tải file xuất.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={styles.root}>
      <PageHeader
        title="So sánh nhóm"
        subtitle="Capacity, tiến độ và chất lượng của từng người so với trung bình nhóm"
      />

      <div className={styles.controlBar}>
        <FilterSection className={styles.filterSection}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="team-comparison-month-filter">
              Tháng
            </label>
            <DatePicker
              id="team-comparison-month-filter"
              picker="month"
              allowClear={false}
              value={selectedMonth}
              format="[Tháng] M/YYYY"
              prefix={<CalendarOutlined className={styles.pickerIcon} aria-hidden />}
              suffixIcon={<DownOutlined className={styles.pickerIcon} />}
              onChange={(value) => {
                if (value) setSelectedMonth(value.startOf('month'));
              }}
              className={styles.monthChip}
              aria-label="Chọn tháng báo cáo"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="team-comparison-metric-filter">
              Chỉ số chính
            </label>
            <Select<MainMetricKey>
              id="team-comparison-metric-filter"
              className={styles.metricSelect}
              value={mainMetric}
              onChange={setMainMetric}
              options={MAIN_METRIC_OPTIONS}
              suffixIcon={selectSuffix}
              aria-label="Chỉ số chính để xếp hạng"
              popupMatchSelectWidth={false}
            />
          </div>

          {allowDepartmentFilter ? (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="team-comparison-department-filter">
                Phòng ban
              </label>
              <Select<DepartmentScope>
                id="team-comparison-department-filter"
                className={styles.departmentSelect}
                value={department}
                onChange={setDepartment}
                options={[
                  { value: 'all', label: 'Phòng ban' },
                  { value: 'Project', label: 'Project' },
                  { value: 'Creative', label: 'Creative' },
                ]}
                suffixIcon={selectSuffix}
                aria-label="Lọc phòng ban"
                popupMatchSelectWidth={false}
              />
            </div>
          ) : null}

          <label className={styles.hideNames}>
            <span>Ẩn tên</span>
            <Switch
              size="small"
              checked={hideNames}
              onChange={setHideNames}
              aria-label="Ẩn tên nhân viên"
            />
          </label>

          {!rankingQuery.isLoading && rankedRows.length > 0 ? (
            <span className={styles.resultCount}>
              {rankedRows.length} người · {scopeHint}
            </span>
          ) : null}
        </FilterSection>

        <Button
          icon={<DownloadOutlined />}
          onClick={handleExport}
          loading={exporting}
          disabled={rankingQuery.isLoading || rankingQuery.isError}
          className={styles.export}
        >
          Xuất Excel
        </Button>
      </div>

      {rankingQuery.isError && (
        <Alert
          type="error"
          showIcon
          className={styles.alert}
          message="Không tải được dữ liệu"
          description="Thử lại nhé."
          action={
            <Button size="small" onClick={() => void rankingQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}

      {rankingQuery.isLoading ? (
        <div className={styles.loading}>
          <Skeleton active paragraph={{ rows: 8 }} />
          <Skeleton active paragraph={{ rows: 6 }} />
        </div>
      ) : (
        <>
          <div className={styles.compareRow}>
            <TeamComparisonRadar
              rows={sortedRows}
              selectedUserId={selectedUserId}
              onSelectUser={setSelectedUserId}
              displayName={displayName}
            />
            <TeamComparisonInsights monthLabel={monthLabel} insights={insights} />
          </div>
          <TeamComparisonRankingTable
            rows={rankedRows}
            mainMetric={mainMetric}
            selectedUserId={selectedUserId}
            onSelectUser={setSelectedUserId}
            onOpenUser={handleOpenUser}
          />
        </>
      )}
    </div>
  );
}
