import { useState } from 'react';
import { Alert, Button, DatePicker, Select, Skeleton, message } from 'antd';
import { CalendarOutlined, DownOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import {
  OverallMetricGrid,
  type CapacityMixItem,
} from '@/features/home/components/OverallMetricGrid/OverallMetricGrid';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { useProductivityDashboard } from '../../hooks/useProductivityDashboard';
import { useProductivityRanking } from '../../hooks/useProductivityRanking';
import type { ProductivityMixMetric } from '../../schemas/productivityDashboard.schema';
import { exportProductivityRankingToCsv } from '../../utils/exportProductivityRanking';
import { ProductivityChartsSection } from '../ProductivityChartsSection/ProductivityChartsSection';
import { ProductivityExtraMetrics } from '../ProductivityExtraMetrics/ProductivityExtraMetrics';
import { ProductivityQualityCard } from '../ProductivityQualityCard/ProductivityQualityCard';
import {
  ProductivityRankingTable,
  type DepartmentFilter,
} from '../ProductivityRankingTable/ProductivityRankingTable';
import styles from './ProductivityDashboard.module.scss';

const formatCount = new Intl.NumberFormat('en-US');

const selectSuffix = <DownOutlined className={styles.chevron} />;

function mixItem(
  label: string,
  metric: ProductivityMixMetric,
  explanation: string,
  hintWhenAvailable: (metric: ProductivityMixMetric) => string,
  emptyHint?: string,
): CapacityMixItem {
  return {
    label,
    metric,
    explanation,
    hint:
      metric.available && metric.total > 0
        ? hintWhenAvailable(metric)
        : (emptyHint ?? metric.message ?? 'No data yet'),
  };
}

export function ProductivityDashboard() {
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const [departmentFilter, setDepartmentFilter] = useState<DepartmentFilter>('all');
  const [exporting, setExporting] = useState(false);
  const period = { year: selectedMonth.year(), month: selectedMonth.month() + 1 };
  const dashboardQuery = useProductivityDashboard(period);
  const rankingQuery = useProductivityRanking(period);
  const data = dashboardQuery.data;
  const rankingRows = rankingQuery.data?.ranking ?? [];

  const handleExport = () => {
    const rows =
      departmentFilter === 'all'
        ? rankingRows
        : rankingRows.filter((row) => row.displayDepartment === departmentFilter);

    if (rows.length === 0) {
      message.warning('No staff data to export.');
      return;
    }

    setExporting(true);
    try {
      exportProductivityRankingToCsv(rows, period);
      message.success('Export downloaded.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={styles.root}>
      <PageHeader
        title="Productivity report"
        subtitle={`Capacity, output, and quality by department for ${selectedMonth.format('MMM YYYY')}`}
      />

      <div className={styles.controlBar}>
        <FilterSection className={styles.filterSection}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="productivity-month-filter">
              Month
            </label>
            <DatePicker
              id="productivity-month-filter"
              picker="month"
              allowClear={false}
              value={selectedMonth}
              format="MMM YYYY"
              prefix={<CalendarOutlined className={styles.pickerIcon} aria-hidden />}
              suffixIcon={<DownOutlined className={styles.pickerIcon} />}
              onChange={(value) => {
                if (value) setSelectedMonth(value.startOf('month'));
              }}
              className={styles.monthChip}
              aria-label="Select report month"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="productivity-department-filter">
              Department
            </label>
            <Select<DepartmentFilter>
              id="productivity-department-filter"
              value={departmentFilter}
              onChange={setDepartmentFilter}
              options={[
                { value: 'all', label: 'All departments' },
                { value: 'Project', label: 'Project' },
                { value: 'Creative', label: 'Creative' },
              ]}
              suffixIcon={selectSuffix}
              className={styles.departmentSelect}
              popupMatchSelectWidth={false}
              aria-label="Filter by department"
            />
          </div>
        </FilterSection>

        <Button
          icon={<DownloadOutlined />}
          onClick={handleExport}
          loading={exporting}
          disabled={rankingQuery.isLoading || rankingQuery.isError}
          className={styles.export}
        >
          Export Excel
        </Button>
      </div>

      {dashboardQuery.isError && (
        <Alert
          type="error"
          showIcon
          className={styles.alert}
          message="Could not load productivity report"
          description="Data could not be synced. Please try again."
          action={
            <Button size="small" onClick={() => void dashboardQuery.refetch()}>
              Retry
            </Button>
          }
        />
      )}

      {dashboardQuery.isLoading ? (
        <div className={styles.loading}>
          <Skeleton active paragraph={{ rows: 4 }} />
          <Skeleton active paragraph={{ rows: 2 }} />
          <div className={styles.loadingCharts}>
            <Skeleton active paragraph={{ rows: 6 }} />
            <Skeleton active paragraph={{ rows: 6 }} />
          </div>
        </div>
      ) : data ? (
        <>
          <div className={styles.metricsSection}>
            <OverallMetricGrid
              data={data}
              showCompanyCapacity={false}
              hideStatGrid
              capacityLayout="report"
              projectCapacityLabel="Project department"
              creativeCapacityLabel="Creative department"
              afterCapacity={<ProductivityQualityCard data={data} />}
              projectMix={[
                mixItem(
                  '% Implement',
                  data.projectMix.implement,
                  'Share of Project department tasks with the Implementation group in the task-score catalog. Formula: Implementation tasks ÷ all Project tasks in the month × 100. Cancelled tasks are excluded.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} Implementation tasks`,
                ),
                mixItem(
                  '% Rework',
                  data.projectMix.rework,
                  'Share of Project department tasks with a quality review that includes at least one revision in the month. Uses the latest review per task. Same logic as Revision rate, scoped to Project.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} tasks with revision`,
                  'No quality reviews yet',
                ),
              ]}
              creativeMix={[
                mixItem(
                  '% Quality control',
                  data.creativeMix.qualityControl,
                  'Share of Creative department tasks with the Quality control group in the task-score catalog. Formula: Quality control tasks ÷ all Creative tasks in the month × 100. Cancelled tasks are excluded.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} Quality control tasks`,
                ),
                mixItem(
                  '% Rework',
                  data.creativeMix.rework,
                  'Share of Creative department tasks with a quality review that includes at least one revision in the month. Uses the latest review per task. Same logic as Revision rate, scoped to Creative.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} tasks with revision`,
                  'No quality reviews yet',
                ),
              ]}
            />
            <ProductivityExtraMetrics data={data} />
          </div>
          <ProductivityChartsSection data={data} />
          <ProductivityRankingTable
            rows={rankingRows}
            loading={rankingQuery.isLoading}
            error={rankingQuery.isError}
            onRetry={() => void rankingQuery.refetch()}
            period={period}
            showManagers
            departmentFilter={departmentFilter}
            onDepartmentFilterChange={setDepartmentFilter}
            hideExport
          />
        </>
      ) : null}
    </div>
  );
}
